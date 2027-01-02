import { STORE_CONFIG } from '../data/storeConfig';
import { getProductById } from '../data/menuData';
import { CartItem, CustomerProfile, OrderRecord, PaymentMethod, Product, SpiceLevel, WeightOption } from '../types';
import { calculateCartSummary, calculateItemUnitPrice, formatCartItemName, formatOptionPrefix, formatPrice } from './format';
import { ADVANCE_BOOKING_WA_TEXT, ESTIMATED_DELIVERY_TEXT, isShopOpenNow } from './shopHours';

export function buildWhatsAppUrl(message: string): string {
  const rawDigits = STORE_CONFIG.whatsappNumber.replace(/\D/g, '');
  const cleanPhone = rawDigits.startsWith('0')
    ? `92${rawDigits.slice(1)}`
    : rawDigits;
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encoded}`;
}

export function createGeneralWhatsAppMessage(): string {
  return [
    `Hello *${STORE_CONFIG.brandName}*!`,
    '',
    'I would like to place a food delivery order. Could you confirm current availability and delivery time?',
  ].join('\n');
}

export function createSingleProductWhatsAppMessage(
  product: Product,
  quantity: number,
  spiceLevel: SpiceLevel,
  notes?: string,
  selectedWeight?: WeightOption
): string {
  const unitPrice = selectedWeight ? selectedWeight.price : product.price;
  const lineTotal = unitPrice * quantity;
  const freeRaita = product.subCategory === 'Chicken Karahi';
  const displayName = formatCartItemName(product.name, selectedWeight, product.cartDisplayName);

  const lines = [
    `*New Order — ${STORE_CONFIG.brandName}*`,
    '-------------------------',
    selectedWeight || product.cartDisplayName
      ? `• *${quantity}x ${displayName}* - ${formatPrice(lineTotal)}`
      : `• *${quantity}x ${displayName}*`,
    selectedWeight
      ? `  ${formatOptionPrefix(selectedWeight)}: ${selectedWeight.label} | Spice: ${spiceLevel}`
      : `  Spice: ${spiceLevel}`,
  ];

  if (notes && notes.trim()) {
    lines.push(`  Note: ${notes.trim()}`);
  }
  lines.push(`  Price: ${formatPrice(unitPrice)} each — *${formatPrice(lineTotal)}*`);

  if (freeRaita) {
    lines.push('');
    lines.push('*Offer Included:* FREE Fresh Mint Raita (Buy 1 Karahi offer)');
  }

  lines.push('');
  lines.push(`Subtotal: *${formatPrice(lineTotal)}*`);
  lines.push(
    lineTotal === 0 || lineTotal >= STORE_CONFIG.delivery.freeThreshold
      ? 'Delivery: FREE (Rs. 0)'
      : `Delivery: ${formatPrice(STORE_CONFIG.delivery.standardFee)} (Free on orders of ${formatPrice(STORE_CONFIG.delivery.freeThreshold)} or more)`
  );
  lines.push('');
  lines.push('Please share your confirmation & delivery estimate. Thank you!');

  return lines.join('\n');
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'Cash on Delivery',
  easypaisa: 'EasyPaisa',
  jazzcash: 'JazzCash',
  bank: 'Bank Transfer',
};

export function createCartWhatsAppMessage(
  items: CartItem[],
  promoCode?: string,
  customer?: Partial<CustomerProfile>,
  notes?: string,
  paymentMethod?: PaymentMethod,
  orderId?: string,
  advanceBooking?: boolean,
  fulfillmentType?: 'pickup' | 'delivery'
): string {
  if (items.length === 0) {
    return createGeneralWhatsAppMessage();
  }

  const summary = calculateCartSummary(items, promoCode, fulfillmentType);
  const isPickup = fulfillmentType === 'pickup';
  const effectiveDeliveryFee = summary.deliveryFee;
  const effectiveTotal = summary.total;

  const divider = '-------------------------';
  const lines = ['🛒 New Order - Chaska Bites'];
  if (orderId) {
    lines.push(`🧾 Order No: ${orderId}`);
  }
  if (isPickup) {
    lines.push('🛍️ Order Type: Self Pickup');
  } else if (fulfillmentType === 'delivery') {
    lines.push('🚚 Order Type: Home Delivery');
  }
  lines.push(divider);

  if (customer && (customer.fullName || customer.phone || customer.address || customer.area)) {
    lines.push(`👤 Name: ${customer.fullName || ''}`);
    lines.push(`📞 Phone: ${customer.phone || ''}`);
    if (!isPickup) {
      lines.push(`🏠 Address: ${customer.address || ''}`);
      lines.push(`📍 Area: ${customer.area || ''}`);
    }
    lines.push(divider);
  }

  lines.push('📦 Order Items:');
  items.forEach((item) => {
    const product = getProductById(item.productId);
    if (!product) return;
    const unitPrice = calculateItemUnitPrice(item);
    const displayName = formatCartItemName(product.name, item.selectedWeight, product.cartDisplayName);
    lines.push(`• ${displayName} x ${item.quantity} = ${formatPrice(unitPrice * item.quantity)}`);
    if (item.specialInstructions) {
      lines.push(`  Note: ${item.specialInstructions}`);
    }
  });

  if (summary.freeRaitaIncluded) {
    lines.push('• Fresh Mint Raita (FREE with Karahi)');
  }

  lines.push(divider);
  lines.push(`Subtotal: ${formatPrice(summary.subtotal)}`);
  if (summary.promoDiscount > 0) {
    lines.push(`Discount${promoCode ? ` (${promoCode.toUpperCase()})` : ''}: -${formatPrice(summary.promoDiscount)}`);
  }
  if (isPickup) {
    lines.push(
      summary.takeAwayDiscount > 0
        ? `Take Away Discount (Ready To Eat -5%): -${formatPrice(summary.takeAwayDiscount)}`
        : 'Take Away Discount (Ready To Eat -5%): Rs. 0'
    );
  }
  lines.push(
    isPickup
      ? 'Delivery Charges: Rs. 0 (Self Pickup)'
      : `Delivery: ${effectiveDeliveryFee === 0 ? 'FREE (Rs. 0)' : formatPrice(effectiveDeliveryFee)}`
  );
  lines.push(`💰 Grand Total: ${formatPrice(effectiveTotal)}`);

  const resolvedMethod =
    paymentMethod ||
    (customer as (Partial<CustomerProfile> & { paymentMethod?: PaymentMethod }) | undefined)?.paymentMethod ||
    'cod';
  lines.push(`💳 Payment Method: ${PAYMENT_LABELS[resolvedMethod]}`);
  if (!isPickup) {
    lines.push(ESTIMATED_DELIVERY_TEXT);
  }

  const shouldMarkAdvanceBooking =
    advanceBooking !== undefined ? advanceBooking : !isShopOpenNow();
  if (shouldMarkAdvanceBooking) {
    lines.push(ADVANCE_BOOKING_WA_TEXT);
  }

  if (notes && notes.trim()) {
    lines.push(`Note: ${notes.trim()}`);
  }

  return lines.join('\n');
}

export function createOrderRecordWhatsAppMessage(order: OrderRecord): string {
  const isPickup = order.customer.area === 'Self Pickup';
  const divider = '-------------------------';
  const lines = [
    `🛒 New Order - ${STORE_CONFIG.brandName}`,
    `🧾 Order No: ${order.id}`,
    isPickup ? '🛍️ Order Type: Self Pickup' : '🚚 Order Type: Home Delivery',
    divider,
    `👤 Name: ${order.customer.fullName || ''}`,
    `📞 Phone: ${order.customer.phone || ''}`,
  ];

  if (!isPickup) {
    lines.push(`🏠 Address: ${order.customer.address || ''}`);
    if (order.customer.area) {
      lines.push(`📍 Area: ${order.customer.area}`);
    }
  }

  lines.push(divider);
  lines.push('📦 Order Items:');
  order.items.forEach((item) => {
    const product = getProductById(item.productId);
    const unitPrice = item.selectedWeight
      ? item.selectedWeight.price
      : product
        ? calculateItemUnitPrice(item)
        : 0;
    const displayName = product
      ? formatCartItemName(product.name, item.selectedWeight, product.cartDisplayName)
      : formatCartItemName(item.productId, item.selectedWeight);
    const lineAmount = unitPrice > 0 ? ` = ${formatPrice(unitPrice * item.quantity)}` : '';
    lines.push(`• ${displayName} x ${item.quantity}${lineAmount}`);
    if (item.specialInstructions) {
      lines.push(`  Note: ${item.specialInstructions}`);
    }
  });

  if (order.freeRaitaIncluded) {
    lines.push('• Fresh Mint Raita (FREE with Karahi)');
  }

  lines.push(divider);
  lines.push(`Subtotal: ${formatPrice(order.subtotal)}`);
  if (order.discount > 0) {
    lines.push(
      `Discount${order.promoCode ? ` (${order.promoCode.toUpperCase()})` : ''}: -${formatPrice(order.discount)}`
    );
  }
  lines.push(
    isPickup
      ? 'Delivery Charges: Rs. 0 (Self Pickup)'
      : `Delivery Charges: ${order.deliveryFee === 0 ? 'FREE (Rs. 0)' : formatPrice(order.deliveryFee)}`
  );
  lines.push(`💰 Grand Total: ${formatPrice(order.total)}`);
  lines.push(`💳 Payment Method: ${PAYMENT_LABELS[order.paymentMethod]}`);

  if (!isPickup) {
    lines.push(ESTIMATED_DELIVERY_TEXT);
  }
  if (order.notes && order.notes.trim()) {
    lines.push(`Note: ${order.notes.trim()}`);
  }

  return lines.join('\n');
}
