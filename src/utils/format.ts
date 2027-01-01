import { STORE_CONFIG } from '../data/storeConfig';
import { CartItem, WeightOption } from '../types';
import { getProductById } from '../data/menuData';

export function formatPrice(amount: number): string {
  return `${STORE_CONFIG.currencySymbol} ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function formatCartItemName(
  productName: string,
  selectedWeight?: WeightOption,
  cartDisplayName?: string
): string {
  if (selectedWeight) return `${productName} (${selectedWeight.label})`;
  return cartDisplayName || productName;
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
  return item.selectedWeight ? item.selectedWeight.price : product.price;
}

export function calculateCartSummary(
  items: CartItem[],
  promoCodeInput?: string,
  fulfillmentType: 'delivery' | 'pickup' = 'delivery'
) {
  let subtotal = 0;
  let readyToEatSubtotal = 0;
  let hasKarahi = false;

  for (const item of items) {
    const product = getProductById(item.productId);
    if (!product) continue;
    if (product.subCategory === 'Chicken Karahi') {
      hasKarahi = true;
    }
    const lineTotal = calculateItemUnitPrice(item) * item.quantity;
    subtotal += lineTotal;
    if (product.category === 'ready-to-eat') {
      readyToEatSubtotal += lineTotal;
    }
  }

  const normalizedCode = (promoCodeInput || '').trim().toUpperCase();
  let promoDiscount = 0;
  let freeRaitaIncluded = false;
  let appliedPromoLabel: string | undefined;
  let promoError: string | undefined;

  if (normalizedCode) {
    if (normalizedCode === 'SPICE10') {
      promoDiscount = Math.round(subtotal * 0.1);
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
        promoDiscount = STORE_CONFIG.promoCodes.WELCOME200.value;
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

  const takeAwayDiscount =
    fulfillmentType === 'pickup' ? Math.round(readyToEatSubtotal * 0.05) : 0;
  const discount = Math.min(subtotal, promoDiscount + takeAwayDiscount);

  const deliveryFee =
    fulfillmentType === 'pickup' ||
    subtotal === 0 ||
    subtotal >= STORE_CONFIG.delivery.freeThreshold
      ? 0
      : STORE_CONFIG.delivery.standardFee;

  const total = Math.max(0, subtotal - discount + deliveryFee);

  return {
    subtotal,
    readyToEatSubtotal,
    promoDiscount,
    takeAwayDiscount,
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
  instructions?: string,
  weightId?: string
): string {
  return `${productId}__${weightId || ''}__${spiceLevel}__${(instructions || '').trim()}`;
}

export function generateOrderId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `CB-${num}`;
}

export function parseDrinkVolumeMl(text: string): number {
  const value = (text || '').toLowerCase();
  const litreMatch = value.match(/(\d+(?:\.\d+)?)\s*(?:litres?|liters?|l)\b/);
  if (litreMatch) {
    return Math.round(parseFloat(litreMatch[1]) * 1000);
  }
  const mlMatch = value.match(/(\d+(?:\.\d+)?)\s*ml\b/);
  if (mlMatch) {
    return Math.round(parseFloat(mlMatch[1]));
  }
  return 0;
}

function sortSubCategoryByVolume<
  T extends { category: string; subCategory?: string; serving: string; name: string },
>(items: T[], targetSubCategory: 'Cold Drinks' | 'Juices'): T[] {
  const targetIndices: number[] = [];
  const entries: { item: T; originalIndex: number; volume: number }[] = [];

  items.forEach((item, idx) => {
    if (item.category === 'cold-drinks-juices' && item.subCategory === targetSubCategory) {
      targetIndices.push(idx);
      const vol = parseDrinkVolumeMl(item.serving) || parseDrinkVolumeMl(item.name);
      entries.push({ item, originalIndex: idx, volume: vol });
    }
  });

  if (entries.length <= 1) return items;

  entries.sort((a, b) => {
    if (b.volume !== a.volume) return b.volume - a.volume;
    return a.originalIndex - b.originalIndex;
  });

  const result = [...items];
  targetIndices.forEach((targetIdx, i) => {
    result[targetIdx] = entries[i].item;
  });
  return result;
}

export function sortDrinksBySize<
  T extends { category: string; subCategory?: string; serving: string; name: string },
>(items: T[]): T[] {
  return sortSubCategoryByVolume(sortSubCategoryByVolume(items, 'Cold Drinks'), 'Juices');
}

export function sortJuicesBySize<
  T extends { category: string; subCategory?: string; serving: string; name: string },
>(items: T[]): T[] {
  return sortSubCategoryByVolume(items, 'Juices');
}

