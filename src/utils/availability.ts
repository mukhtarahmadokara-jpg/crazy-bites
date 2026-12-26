import { CategorySlug, Product } from '../types';
import { STORE_CONFIG } from '../data/storeConfig';

export function isCategoryComingSoon(
  slug: CategorySlug,
  flags: Record<CategorySlug, boolean> = STORE_CONFIG.comingSoonCategories
): boolean {
  return Boolean(flags[slug]);
}

export function filterActiveProducts<T extends Pick<Product, 'category'>>(
  items: T[],
  flags: Record<CategorySlug, boolean> = STORE_CONFIG.comingSoonCategories
): T[] {
  return items.filter((item) => !isCategoryComingSoon(item.category, flags));
}
