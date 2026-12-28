import { STORE_CONFIG } from '../data/storeConfig';
import { getProductById } from '../data/menuData';
import { CartItem, CustomerProfile, OrderRecord, PaymentMethod, Product, SpiceLevel, WeightOption } from '../types';
import { calculateCartSummary, calculateItemUnitPrice, formatCartItemName, formatOptionPrefix, formatPrice } from './format';

export function buildWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encoded}`;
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
      ? 'Delivery: FREE'
      : `Delivery: ${formatPrice(STORE_CONFIG.delivery.standardFee)} (Free above ${formatPrice(STORE_CONFIG.delivery.freeThreshold)})`
  );
  lines.push('');
  lines.push('Please share your confirmation & delivery estimate. Thank you!');

  return lines.join('\n');
}

export function createCartWhatsAppMessage(
  items: CartItem[],
  promoCode?: string,
  customer?: Partial<CustomerProfile>,
  notes?: string
): string {
  if (items.length === 0) {
    return createGeneralWhatsAppMessage();
  }

  const summary = calculateCartSummary(items, promoCode);
  const lines = [`*New Order — ${STORE_CONFIG.brandName}*`, '-------------------------'];

  items.forEach((item, idx) => {
    const product = getProductById(item.productId);
    if (!product) return;
    const unitPrice = calculateItemUnitPrice(item);
    const displayName = formatCartItemName(product.name, item.selectedWeight, product.cartDisplayName);
    const separator = item.selectedWeight || product.cartDisplayName ? '-' : '—';
    lines.push(`${idx + 1}. *${item.quantity}x ${displayName}* ${separator} ${formatPrice(unitPrice * item.quantity)}`);
    lines.push(
      item.selectedWeight
        ? `   Unit: ${formatPrice(unitPrice)} | ${formatOptionPrefix(item.selectedWeight)}: ${item.selectedWeight.label} | Spice: ${item.spiceLevel}`
        : `   Unit: ${formatPrice(unitPrice)} | Spice: ${item.spiceLevel}`
    );
    if (item.specialInstructions) {
      lines.push(`   Note: ${item.specialInstructions}`);
    }
  });

  if (summary.freeRaitaIncluded) {
    lines.push('');
    lines.push('• *FREE Fresh Mint Raita* (Buy 1 Karahi offer)');
  }

  lines.push('-------------------------');
  lines.push(`Subtotal: ${formatPrice(summary.subtotal)}`);
  if (summary.discount > 0) {
    lines.push(`Discount${promoCode ? ` (${promoCode.toUpperCase()})` : ''}: -${formatPrice(summary.discount)}`);
  }
  lines.push(`Delivery: ${summary.deliveryFee === 0 ? 'FREE' : formatPrice(summary.deliveryFee)}`);
  lines.push(`*Order Total: ${formatPrice(summary.total)}*`);
  
  const paymentLabels: Record<PaymentMethod, string> = {
    cod: 'Cash on Delivery',
    easypaisa: 'Easypaisa',
    jazzcash: 'JazzCash',
    bank: 'Bank Transfer',
  };
  const activePaymentLabel = customer && (customer as any).paymentMethod ? paymentLabels[(customer as any).paymentMethod as PaymentMethod] : 'Cash on Delivery';
  lines.push(`Payment: ${activePaymentLabel}`);

  if (customer && (customer.fullName || customer.phone || customer.address)) {
    lines.push('');
    lines.push('*Delivery Details:*');
    if (customer.fullName) lines.push(`Name: ${customer.fullName}`);
    if (customer.phone) lines.push(`Phone: ${customer.phone}`);
    if (customer.area) lines.push(`Area: ${customer.area}`);
    if (customer.address) lines.push(`Address: ${customer.address}`);
  }

  if (notes && notes.trim()) {
    lines.push(`Order Note: ${notes.trim()}`);
  }

  lines.push('');
  lines.push('Please confirm my order and estimated delivery time.');

  return lines.join('\n');
}

export function createOrderRecordWhatsAppMessage(order: OrderRecord): string {
  const paymentLabels = {
    cod: 'Cash on Delivery',
    easypaisa: 'Easypaisa',
    jazzcash: 'JazzCash',
    bank: 'Bank Transfer',
  };

  const base = createCartWhatsAppMessage(order.items, order.promoCode, order.customer, order.notes);
  return `*Order Ref: ${order.id}*\nPayment: ${paymentLabels[order.paymentMethod]}\n\n${base}`;
}
