import { STORE_CONFIG } from '../data/storeConfig';
import { AddOn, CartItem, WeightOption } from '../types';
import { getProductById } from '../data/menuData';

export function formatPrice(amount: number): string {
  return `${STORE_CONFIG.currencySymbol} ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function formatCartItemName(productName: string, selectedWeight?: WeightOption): string {
  return selectedWeight ? `${productName} (${selectedWeight.label})` : productName;
}

export function isPieceOption(option?: WeightOption): boolean {
  return Boolean(option && /\bpieces?\b/i.test(option.label));
}

export function formatOptionServing(option: WeightOption): string {
  return isPieceOption(option) ? option.label : `${option.label} Pack`;
}

export function formatOptionPrefix(option: WeightOption): string {
  return isPieceOption(option) ? 'Pack' : 'Weight';
}

export function calculateItemUnitPrice(item: CartItem): number {
  const product = getProductById(item.productId);
  if (!product) return 0;
  const basePrice = item.selectedWeight ? item.selectedWeight.price : product.price;
  const addOnsSum = item.selectedAddOns.reduce((sum, a) => sum + a.price, 0);
  return basePrice + addOnsSum;
}

export function calculateCartSummary(items: CartItem[], promoCodeInput?: string) {
  let subtotal = 0;
  let hasKarahi = false;

  for (const item of items) {
    const product = getProductById(item.productId);
    if (!product) continue;
    if (product.subCategory === 'Chicken Karahi') {
      hasKarahi = true;
    }
    subtotal += calculateItemUnitPrice(item) * item.quantity;
  }

  const normalizedCode = (promoCodeInput || '').trim().toUpperCase();
  let discount = 0;
  let freeRaitaIncluded = false;
  let appliedPromoLabel: string | undefined;
  let promoError: string | undefined;

  if (normalizedCode) {
    if (normalizedCode === 'SPICE10') {
      discount = Math.round(subtotal * 0.1);
      appliedPromoLabel = STORE_CONFIG.promoCodes.SPICE10.label;
    } else if (normalizedCode === 'KARAHIFREE') {
      if (hasKarahi) {
        freeRaitaIncluded = true;
        appliedPromoLabel = STORE_CONFIG.promoCodes.KARAHIFREE.label;
      } else {
        promoError = 'Add any Chicken Karahi to unlock complimentary Mint Raita.';
      }
    } else if (normalizedCode === 'WELCOME200') {
      if (subtotal >= STORE_CONFIG.promoCodes.WELCOME200.minSubtotal) {
        discount = STORE_CONFIG.promoCodes.WELCOME200.value;
        appliedPromoLabel = STORE_CONFIG.promoCodes.WELCOME200.label;
      } else {
        promoError = `Spend ${formatPrice(STORE_CONFIG.promoCodes.WELCOME200.minSubtotal)} or more to use WELCOME200.`;
      }
    } else {
      promoError = 'Promo code not recognized. Try SPICE10 or KARAHIFREE.';
    }
  } else if (hasKarahi) {
    // Automatically honor the headline Buy 1 Karahi, Get Raita FREE offer!
    freeRaitaIncluded = true;
  }

  const deliveryFee =
    subtotal === 0 || subtotal >= STORE_CONFIG.delivery.freeThreshold
      ? 0
      : STORE_CONFIG.delivery.standardFee;

  const total = Math.max(0, subtotal - discount + deliveryFee);

  return {
    subtotal,
    discount,
    deliveryFee,
    freeRaitaIncluded,
    hasKarahi,
    total,
    appliedPromoLabel,
    promoError,
    amountToFreeDelivery: Math.max(0, STORE_CONFIG.delivery.freeThreshold - subtotal),
  };
}

export function buildCartKey(
  productId: string,
  spiceLevel: string,
  addOns: AddOn[],
  instructions?: string,
  weightId?: string
): string {
  const sortedIds = [...addOns].map((a) => a.id).sort().join(',');
  return `${productId}__${weightId || ''}__${spiceLevel}__${sortedIds}__${(instructions || '').trim()}`;
}

export function generateOrderId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `SA-${num}`;
}
