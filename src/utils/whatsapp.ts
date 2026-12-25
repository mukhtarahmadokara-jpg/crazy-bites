import { STORE_CONFIG } from '../data/storeConfig';
import { getProductById } from '../data/menuData';
import { CartItem, CustomerProfile, OrderRecord, Product, SpiceLevel, AddOn, WeightOption } from '../types';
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
  selectedAddOns: AddOn[],
  notes?: string,
  selectedWeight?: WeightOption
): string {
  const basePrice = selectedWeight ? selectedWeight.price : product.price;
  const addOnCost = selectedAddOns.reduce((s, a) => s + a.price, 0);
  const unitPrice = basePrice + addOnCost;
  const lineTotal = unitPrice * quantity;
  const freeRaita = product.subCategory === 'Chicken Karahi';
  const displayName = formatCartItemName(product.name, selectedWeight);

  const lines = [
    `*New Order — ${STORE_CONFIG.brandName}*`,
    '-------------------------',
    selectedWeight
      ? `• *${quantity}x ${displayName}* - ${formatPrice(lineTotal)}`
      : `• *${quantity}x ${displayName}*`,
    selectedWeight
      ? `  ${formatOptionPrefix(selectedWeight)}: ${selectedWeight.label} | Spice: ${spiceLevel}`
      : `  Spice: ${spiceLevel}`,
  ];

  if (selectedAddOns.length > 0) {
    lines.push(`  Add-ons: ${selectedAddOns.map((a) => `${a.name} (+${formatPrice(a.price)})`).join(', ')}`);
  }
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
    lineTotal >= STORE_CONFIG.delivery.freeThreshold
      ? 'Delivery: FREE'
      : `Est. Delivery: ${formatPrice(STORE_CONFIG.delivery.standardFee)} (Free above ${formatPrice(STORE_CONFIG.delivery.freeThreshold)})`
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
    const displayName = formatCartItemName(product.name, item.selectedWeight);
    const separator = item.selectedWeight ? '-' : '—';
    lines.push(`${idx + 1}. *${item.quantity}x ${displayName}* ${separator} ${formatPrice(unitPrice * item.quantity)}`);
    lines.push(
      item.selectedWeight
        ? `   Unit: ${formatPrice(unitPrice)} | ${formatOptionPrefix(item.selectedWeight)}: ${item.selectedWeight.label} | Spice: ${item.spiceLevel}`
        : `   Unit: ${formatPrice(unitPrice)} | Spice: ${item.spiceLevel}`
    );
    if (item.selectedAddOns.length > 0) {
      lines.push(`   Add-ons: ${item.selectedAddOns.map((a) => a.name).join(', ')}`);
    }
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
