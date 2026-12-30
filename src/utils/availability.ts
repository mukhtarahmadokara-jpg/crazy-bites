import { CategoryId, CategorySlug, Product } from '../types';
import { STORE_CONFIG } from '../data/storeConfig';

export function isCategoryComingSoon(
  slug: CategoryId,
  flags: Record<CategorySlug, boolean> = STORE_CONFIG.comingSoonCategories
): boolean {
  return Boolean((flags as Record<string, boolean>)[slug]);
}

export function filterActiveProducts<T extends Pick<Product, 'category'>>(
  items: T[],
  flags: Record<CategorySlug, boolean> = STORE_CONFIG.comingSoonCategories
): T[] {
  return items.filter((item) => !isCategoryComingSoon(item.category, flags));
}
