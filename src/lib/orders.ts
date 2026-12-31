import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  CartItem,
  CustomerProfile,
  ORDER_STATUSES,
  OrderStatus,
  PaymentMethod,
  Product,
  SavedOrder,
  SavedOrderItem,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  calculateItemUnitPrice,
  formatCartItemName,
  generateOrderId,
} from '../utils/format';

export interface SaveOrderInput {
  id: string;
  customer: CustomerProfile;
  items: CartItem[];
  products: Product[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  deliveryFee: number;
  freeRaitaIncluded: boolean;
  total: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  estimatedMinutes: string;
  advanceBooking: boolean;
}

const VALID_PAYMENT_METHODS: PaymentMethod[] = ['cod', 'easypaisa', 'jazzcash', 'bank'];

function clampText(value: string | undefined, max: number): string {
  return (value || '').trim().slice(0, max);
}

function buildSavedItems(items: CartItem[], products: Product[]): SavedOrderItem[] {
  const productMap = new Map(products.map((p) => [p.id, p]));
  return items.slice(0, 50).map((item) => {
    const product = productMap.get(item.productId);
    const displayName = product
      ? formatCartItemName(product.name, item.selectedWeight, product.cartDisplayName)
      : item.productId;
    const unitPrice = Math.max(0, Math.min(500000, Math.round(calculateItemUnitPrice(item))));
    const quantity = Math.max(1, Math.min(200, Math.round(item.quantity)));
    const lineTotal = Math.max(0, Math.min(5000000, unitPrice * quantity));

    const entry: SavedOrderItem = {
      cartKey: clampText(item.cartKey || item.productId, 200),
      productId: clampText(item.productId, 128),
      name: clampText(displayName, 160),
      quantity,
      unitPrice,
      lineTotal,
      spiceLevel: clampText(item.spiceLevel || 'Standard', 40),
    };

    if (item.selectedWeight?.label) {
      entry.weightLabel = clampText(item.selectedWeight.label, 60);
    }
    if (item.specialInstructions?.trim()) {
      entry.specialInstructions = clampText(item.specialInstructions, 300);
    }
    return entry;
  });
}

function sanitizeMoney(value: number, max: number): number {
  const rounded = Math.round(Number(value));
  if (!Number.isFinite(rounded) || rounded < 0) return 0;
  return Math.min(rounded, max);
}

function buildFirestoreOrderPayload(input: SaveOrderInput, orderId: string): Record<string, unknown> {
  const customer: CustomerProfile = {
    fullName: clampText(input.customer.fullName, 120),
    phone: clampText(input.customer.phone, 40),
    email: clampText(input.customer.email, 120),
    area: clampText(input.customer.area, 100),
    address: clampText(input.customer.address, 400),
  };

  const payload: Record<string, unknown> = {
    id: orderId,
    customer,
    items: buildSavedItems(input.items, input.products),
    subtotal: sanitizeMoney(input.subtotal, 5000000),
    discount: sanitizeMoney(input.discount, 5000000),
    deliveryFee: sanitizeMoney(input.deliveryFee, 10000),
    freeRaitaIncluded: Boolean(input.freeRaitaIncluded),
    total: sanitizeMoney(input.total, 5000000),
    paymentMethod: VALID_PAYMENT_METHODS.includes(input.paymentMethod)
      ? input.paymentMethod
      : 'cod',
    estimatedMinutes: clampText(input.estimatedMinutes || '30-50 minutes', 60),
    advanceBooking: Boolean(input.advanceBooking),
    status: 'Pending',
    createdAtIso: new Date().toISOString().slice(0, 40),
    createdAt: serverTimestamp(),
  };

  const promo = clampText(input.promoCode?.toUpperCase(), 40);
  if (promo) {
    payload.promoCode = promo;
  }
  const notes = clampText(input.notes, 300);
  if (notes) {
    payload.notes = notes;
  }

  return payload;
}

/**
 * Saves a complete customer order into Firestore `/orders/{orderId}`.
 * Returns the persisted order ID (retrying once with a fresh CB-XXXX ID on rare collision).
 */
export async function saveOrderToFirestore(input: SaveOrderInput): Promise<string> {
  const candidates = [input.id.trim() || generateOrderId(), generateOrderId()];
  let lastError: unknown;

  for (let i = 0; i < candidates.length; i += 1) {
    const orderId = candidates[i];
    const docPath = `orders/${orderId}`;
    try {
      const payload = buildFirestoreOrderPayload(input, orderId);
      await setDoc(doc(db, 'orders', orderId), payload);
      return orderId;
    } catch (error) {
      lastError = error;
      const isPermissionDenied =
        error instanceof Error &&
        (error.message.includes('permission-denied') ||
          error.message.includes('PERMISSION_DENIED'));
      if (isPermissionDenied && i === 0) {
        continue;
      }
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }

  handleFirestoreError(lastError, OperationType.CREATE, `orders/${input.id}`);
}

export function normalizeOrderStatus(status: unknown): OrderStatus {
  if (typeof status === 'string' && ORDER_STATUSES.includes(status as OrderStatus)) {
    return status as OrderStatus;
  }
  return 'Pending';
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const safeOrderId = orderId.trim();
  const docPath = `orders/${safeOrderId}`;
  if (!safeOrderId) {
    throw new Error('Order ID is missing.');
  }
  if (!ORDER_STATUSES.includes(status)) {
    throw new Error(`Invalid order status: ${status}`);
  }
  try {
    await updateDoc(doc(db, 'orders', safeOrderId), {
      status,
      statusUpdatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  const safeOrderId = orderId.trim();
  const docPath = `orders/${safeOrderId}`;
  if (!safeOrderId) {
    throw new Error('Order ID is missing.');
  }
  try {
    await deleteDoc(doc(db, 'orders', safeOrderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export function subscribeToOrders(
  onOrders: (orders: SavedOrder[]) => void,
  onError: (error: Error) => void
): () => void {
  const colPath = 'orders';
  const ordersQuery = query(
    collection(db, colPath),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const list: SavedOrder[] = [];
      snapshot.forEach((snap) => {
        const data = snap.data() as SavedOrder;
        list.push({
          ...data,
          id: data.id || snap.id,
          status: normalizeOrderStatus(data.status),
        });
      });
      onOrders(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, colPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
