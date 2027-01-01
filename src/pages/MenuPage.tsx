import React, { useEffect, useMemo, useState } from 'react';
import { Heart, Plus, Check, Search, Star, SlidersHorizontal, ArrowRight, ArrowLeft, Home } from 'lucide-react';
import { CategoryId, Product, WeightOption } from '../types';
import { useStore } from '../context/StoreContext';
import { SmartImage } from '../components/SmartImage';
import { formatOptionServing, formatPrice, isPieceOption, parseDrinkVolumeMl } from '../utils/format';
import { GROCERY_BRAND_SIZE_SUB_CATEGORIES, toSubCategorySlug } from '../data/grocerySubMenus';

interface MenuPageProps {
  initialCategory?: CategoryId | 'all';
  initialSubCategory?: string;
}

const MenuDishTile: React.FC<{ product: Product }> = ({ product }) => {
  const { navigate, addToCart, toggleWishlist, isWishlisted } = useStore();
  const [added, setAdded] = useState(false);
  const [selectedWeight, setSelectedWeight] = useState<WeightOption | undefined>(
    product.weightOptions?.[0]
  );

  useEffect(() => {
    const options = product.weightOptions;
    if (!options || options.length === 0) {
      setSelectedWeight(undefined);
      return;
    }
    setSelectedWeight((prev) => {
      if (!prev) return options[0];
      const updated = options.find((opt) => opt.id === prev.id);
      return updated || options[0];
    });
  }, [product.weightOptions]);

  const saved = isWishlisted(product.id);
  const outOfStock = !product.inStock;
  const activePrice = selectedWeight ? selectedWeight.price : product.price;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    addToCart(product.id, { quantity: 1, weight: selectedWeight });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1100);
  };

  return (
    <article
      onClick={() => navigate(`/product/${product.slug}`)}
      className="group flex flex-col justify-between rounded-2xl bg-white border border-[#EFE7DC] hover:border-[#EA580C]/45 hover:shadow-[0_14px_30px_-14px_rgba(15,23,42,0.16)] overflow-hidden transition-all cursor-pointer h-full"
    >
      <div>
        {/* Product Image Box */}
        <div className="relative aspect-[16/10] w-full bg-[#FFF6EC] overflow-hidden">
          <SmartImage
            src={product.image}
            alt={product.name}
            className={`w-full h-full object-cover transition-transform duration-500 ${
              outOfStock ? 'grayscale opacity-50' : 'group-hover:scale-105'
            }`}
          />
          {outOfStock ? (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#DC2626] text-white text-[10px] font-extrabold tracking-wide shadow-xs">
              Out of Stock
            </span>
          ) : (
            product.badge && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm text-[#EA580C] text-[10px] font-extrabold tracking-wide shadow-xs">
                {product.badge}
              </span>
            )
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 backdrop-blur-sm shadow-xs transition-colors cursor-pointer ${
              saved
                ? 'bg-white text-[#DC2626]'
                : 'bg-white/90 text-[#475569] hover:bg-white hover:text-[#DC2626]'
            }`}
          >
            <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="p-4 pb-3">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#64748B] mb-1">
            {product.subCategory && <span>{product.subCategory}</span>}
            {product.subCategory && product.menuGroup && <span aria-hidden="true">·</span>}
            {product.menuGroup && <span className="text-[#EA580C] font-semibold">{product.menuGroup}</span>}
            {(product.subCategory || product.menuGroup) && <span aria-hidden="true">·</span>}
            <span>{selectedWeight ? formatOptionServing(selectedWeight) : product.sizeLabel || product.serving}</span>
          </div>
          <h3 className="font-sans text-base font-bold text-[#0F172A] group-hover:text-[#EA580C] transition-colors leading-snug mb-1.5">
            {product.name}
          </h3>
          <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed line-clamp-2">
            {product.description}
          </p>
          {product.weightOptions && product.weightOptions.length > 0 && (
            <div
              className="flex flex-wrap gap-1.5 mt-3"
              role="radiogroup"
              aria-label={`Select ${isPieceOption(product.weightOptions[0]) ? 'pack' : 'weight'} for ${product.name}`}
              onClick={(e) => e.stopPropagation()}
            >
              {product.weightOptions.map((option) => {
                const isSelected = selectedWeight?.id === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedWeight(option);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-[#FFF6EC] text-[#334155] border-[#EFE7DC] hover:border-[#EA580C]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-3 border-t border-[#F3EFE8] flex items-center justify-between gap-3">
        {activePrice > 0 ? (
          <>
            <div className="flex flex-col">
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-base font-extrabold text-[#0F172A]">{formatPrice(activePrice)}</span>
                {product.compareAtPrice && !selectedWeight && (
                  <span className="text-xs text-[#94A3B8] line-through">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B] tabular-nums mt-0.5">
                <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                {product.rating.toFixed(1)} ({product.reviewCount}) · {product.prepTime}
              </span>
            </div>

            {outOfStock ? (
              <button
                type="button"
                disabled
                onClick={(e) => e.stopPropagation()}
                aria-label={`${product.name} is out of stock`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 bg-[#E2E8F0] text-[#64748B] cursor-not-allowed"
              >
                Out of Stock
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAdd}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  added
                    ? 'bg-[#16A34A] text-white'
                    : 'bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:from-[#EA580C] hover:to-[#DC2626] text-white'
                }`}
              >
                {added ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Added
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </>
                )}
              </button>
            )}
          </>
        ) : (
          <>
            <span className="text-xs font-semibold text-[#64748B]">
              {product.sizeLabel ? 'Price coming soon' : 'Brands & sizes coming soon'}
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF6EC] text-[#EA580C] text-xs font-bold whitespace-nowrap shrink-0 group-hover:bg-[#EA580C] group-hover:text-white transition-colors">
              View
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </>
        )}
      </div>
    </article>
  );
};

const GroceryMenuSummaryTile: React.FC<{
  subCategory: string;
  items: Product[];
  onOpen: () => void;
}> = ({ subCategory, items, onOpen }) => {
  const lead = items[0];
  const brands = Array.from(new Set(items.map((p) => p.menuGroup).filter(Boolean) as string[]));
  const sizesCount = items.length;

  return (
    <article
      onClick={onOpen}
      className="group flex flex-col justify-between rounded-2xl bg-white border border-[#EA580C]/30 hover:border-[#EA580C] hover:shadow-[0_14px_30px_-14px_rgba(234,88,12,0.22)] overflow-hidden transition-all cursor-pointer h-full"
    >
      <div>
        <div className="relative aspect-[16/10] w-full bg-[#FFF6EC] overflow-hidden">
          <SmartImage
            src={lead.image}
            alt={subCategory}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#EA580C] text-white text-[10px] font-extrabold tracking-wide shadow-xs tabular-nums">
            {brands.length > 0 ? `${brands.length} Brands · ${sizesCount} Sizes` : `${sizesCount} Sub-Menus`}
          </span>
        </div>

        <div className="p-4 pb-3">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#EA580C] mb-1">
            <span>Grocery Menu</span>
            <span aria-hidden="true">·</span>
            <span>Brand &amp; Size Sub-Menus</span>
          </div>
          <h3 className="font-sans text-base font-bold text-[#0F172A] group-hover:text-[#EA580C] transition-colors leading-snug mb-1.5">
            {subCategory}
          </h3>
          <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed line-clamp-2">
            {brands.length > 0 ? brands.join(', ') : lead.description}
          </p>
        </div>
      </div>

      <div className="px-4 py-3 border-t border-[#F3EFE8] flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-[#64748B]">
          Browse brands &amp; sizes
        </span>
        <span className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] text-white text-xs font-bold whitespace-nowrap shrink-0 group-hover:from-[#EA580C] group-hover:to-[#DC2626] transition-colors">
          Open Brands
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </article>
  );
};

export const MenuPage: React.FC<MenuPageProps> = ({
  initialCategory = 'all',
  initialSubCategory = 'All',
}) => {
  const { navigate, products, categories } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [subCategory, setSubCategory] = useState(initialSubCategory);
  const [menuGroupFilter, setMenuGroupFilter] = useState('All');
  const [sizeFilter, setSizeFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'menu' | 'popular' | 'price-asc' | 'price-desc' | 'rating'>('menu');

  useEffect(() => {
    setSubCategory(initialSubCategory);
    setMenuGroupFilter('All');
    setSizeFilter('All');
  }, [initialCategory, initialSubCategory]);

  const handleSubCategorySelect = (next: string) => {
    if (initialCategory === 'grocery' && GROCERY_BRAND_SIZE_SUB_CATEGORIES.has(next)) {
      navigate(`/grocery/${toSubCategorySlug(next)}`);
      return;
    }
    if (initialCategory === 'grocery' && next === 'All' && initialSubCategory !== 'All') {
      navigate('/grocery');
      return;
    }
    setSubCategory(next);
    setMenuGroupFilter('All');
    setSizeFilter('All');
  };

  const handleMenuGroupSelect = (nextGroup: string) => {
    setMenuGroupFilter(nextGroup);
    setSizeFilter('All');
  };

  const activeCategoryInfo =
    initialCategory !== 'all' ? categories.find((c) => c.slug === initialCategory) : undefined;

  const availableSubCategories = activeCategoryInfo?.subCategories || [];

  const subCategoryProducts = useMemo(() => {
    if (initialCategory === 'all' || subCategory === 'All') return [];
    return products.filter((p) => p.category === initialCategory && p.subCategory === subCategory);
  }, [products, initialCategory, subCategory]);

  const availableMenuGroups = useMemo(() => {
    if (subCategoryProducts.length === 0) return [];
    const seen = new Set<string>();
    const groups: string[] = [];
    subCategoryProducts.forEach((p) => {
      if (p.menuGroup && !seen.has(p.menuGroup)) {
        seen.add(p.menuGroup);
        groups.push(p.menuGroup);
      }
    });
    return groups.length > 1 ? groups : [];
  }, [subCategoryProducts]);

  const hasBrandSizeSubMenus = useMemo(
    () => subCategoryProducts.some((p) => Boolean(p.sizeLabel)),
    [subCategoryProducts]
  );

  const isDrinkSubCategory =
    initialCategory === 'cold-drinks-juices' &&
    (subCategory === 'Juices' || subCategory === 'Cold Drinks');

  const availableSizes = useMemo(() => {
    if (subCategoryProducts.length === 0) return [];
    const seen = new Set<string>();
    const sizes: string[] = [];
    subCategoryProducts.forEach((p) => {
      if (menuGroupFilter !== 'All' && p.menuGroup !== menuGroupFilter) return;
      const label = isDrinkSubCategory ? p.sizeLabel || p.serving : p.sizeLabel;
      if (label && !seen.has(label)) {
        seen.add(label);
        sizes.push(label);
      }
    });
    if (isDrinkSubCategory && sizes.length > 1) {
      sizes.sort((a, b) => parseDrinkVolumeMl(b) - parseDrinkVolumeMl(a));
    }
    return sizes.length > 1 ? sizes : [];
  }, [subCategoryProducts, menuGroupFilter, isDrinkSubCategory]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (initialCategory !== 'all' && p.category !== initialCategory) return false;
      if (subCategory !== 'All' && p.subCategory !== subCategory) return false;
      if (menuGroupFilter !== 'All' && p.menuGroup !== menuGroupFilter) return false;
      if (sizeFilter !== 'All') {
        const itemSize = isDrinkSubCategory ? p.sizeLabel || p.serving : p.sizeLabel;
        if (itemSize !== sizeFilter) return false;
      }
      if (
        q &&
        !(
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          (p.subCategory || '').toLowerCase().includes(q) ||
          (p.menuGroup || '').toLowerCase().includes(q) ||
          (p.sizeLabel || '').toLowerCase().includes(q) ||
          p.ingredients.some((i) => i.toLowerCase().includes(q))
        )
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    else if (sortBy === 'popular') sorted.sort((a, b) => Number(b.isFlagship) - Number(a.isFlagship) || b.reviewCount - a.reviewCount);

    return sorted;
  }, [products, initialCategory, subCategory, menuGroupFilter, sizeFilter, isDrinkSubCategory, searchQuery, sortBy]);

  const activeCategories = useMemo(() => categories.filter((c) => !c.comingSoon), [categories]);

  const categoriesToRender =
    initialCategory === 'all'
      ? activeCategories
      : activeCategories.filter((c) => c.slug === initialCategory);

  const isFiltered =
    searchQuery.trim() !== '' ||
    subCategory !== 'All' ||
    menuGroupFilter !== 'All' ||
    sizeFilter !== 'All' ||
    sortBy !== 'menu';

  const activeSubCategoryLead = subCategoryProducts[0];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8 md:pt-5 md:pb-12">
      {/* Category Actions & Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-2.5">
          {activeCategoryInfo && (
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFF6EC] hover:bg-[#FFEDD5] text-[#334155] text-xs font-semibold transition-colors cursor-pointer"
            >
              All Categories
            </button>
          )}
        </div>

        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs text-[#64748B]">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="hover:text-[#EA580C] font-medium transition-colors cursor-pointer"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          {activeCategoryInfo ? (
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="hover:text-[#EA580C] cursor-pointer font-medium transition-colors"
            >
              Menu
            </button>
          ) : (
            <span className="text-[#0F172A] font-semibold">Menu</span>
          )}
          {activeCategoryInfo && (
            <>
              <span aria-hidden="true">/</span>
              {subCategory !== 'All' ? (
                <button
                  type="button"
                  onClick={() => handleSubCategorySelect('All')}
                  className="hover:text-[#EA580C] cursor-pointer font-medium transition-colors"
                >
                  {activeCategoryInfo.name}
                </button>
              ) : (
                <span className="text-[#0F172A] font-semibold">{activeCategoryInfo.name}</span>
              )}
            </>
          )}
          {subCategory !== 'All' && (
            <>
              <span aria-hidden="true">/</span>
              {menuGroupFilter !== 'All' ? (
                <button
                  type="button"
                  onClick={() => setMenuGroupFilter('All')}
                  className="hover:text-[#EA580C] cursor-pointer font-medium transition-colors"
                >
                  {subCategory}
                </button>
              ) : (
                <span className="text-[#0F172A] font-semibold">{subCategory}</span>
              )}
            </>
          )}
          {menuGroupFilter !== 'All' && (
            <>
              <span aria-hidden="true">/</span>
              {sizeFilter !== 'All' ? (
                <button
                  type="button"
                  onClick={() => setSizeFilter('All')}
                  className="hover:text-[#EA580C] cursor-pointer font-medium transition-colors"
                >
                  {menuGroupFilter}
                </button>
              ) : (
                <span className="text-[#0F172A] font-semibold">{menuGroupFilter}</span>
              )}
            </>
          )}
          {sizeFilter !== 'All' && (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-[#0F172A] font-semibold">{sizeFilter}</span>
            </>
          )}
        </nav>
      </div>

      {/* Category Hero / Header */}
      {activeCategoryInfo ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 lg:gap-8 items-center rounded-3xl bg-white border border-[#EFE7DC] overflow-hidden mb-8 shadow-2xs">
          <div className="lg:col-span-7 px-6 pt-5 pb-4 sm:px-8 sm:pt-6 sm:pb-4 lg:p-12">
            {hasBrandSizeSubMenus && subCategory !== 'All' ? (
              <>
                <p className="text-xs font-bold text-[#EA580C] mb-1.5">
                  {activeCategoryInfo.name} · Brand &amp; Size Sub-Menus
                </p>
                <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#0F172A] mb-1.5">
                  {subCategory}
                </h1>
                <p className="text-xs font-semibold text-[#64748B] tabular-nums">
                  {availableMenuGroups.length} brands · {subCategoryProducts.length} sizes available
                </p>
              </>
            ) : (
              <>
                <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#0F172A] mb-1.5">
                  {activeCategoryInfo.name}
                </h1>
                <p className="text-xs font-semibold text-[#64748B] tabular-nums">
                  {initialCategory === 'grocery'
                    ? `${availableSubCategories.length} grocery menus available`
                    : `${activeCategoryInfo.itemCount} items available`}
                </p>
              </>
            )}
          </div>
          <div className="lg:col-span-5 h-64 lg:h-full min-h-[260px] bg-[#FFF6EC]">
            <SmartImage
              src={hasBrandSizeSubMenus && activeSubCategoryLead ? activeSubCategoryLead.image : activeCategoryInfo.image}
              alt={hasBrandSizeSubMenus && subCategory !== 'All' ? subCategory : activeCategoryInfo.name}
              loading="eager"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      ) : (
        <div className="mb-8">
          <p className="text-xs font-bold text-[#EA580C] mb-2">All Departments</p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#0F172A] mb-3">
            Full Chaska Bites Catalog
          </h1>
          <p className="text-base text-[#52525B] max-w-2xl">
            Browse all {products.length} items across Ready to Eat hot meals, frozen Ready to Cook packs, fresh Bakery items, and daily Grocery essentials.
          </p>
        </div>
      )}

      {/* Primary Category Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-5 border-b border-[#EFE7DC]">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              initialCategory === 'all'
                ? 'bg-[#0F172A] text-white'
                : 'bg-white border border-[#EFE7DC] text-[#334155] hover:border-[#0F172A]'
            }`}
          >
            All ({products.length})
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => navigate(`/${cat.slug}`)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                initialCategory === cat.slug
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-white border border-[#EFE7DC] text-[#334155] hover:border-[#0F172A]'
              }`}
            >
              {cat.name} ({cat.itemCount})
            </button>
          ))}
        </div>

        {/* Search & Sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items..."
              className="w-full pl-9 pr-3 py-2 rounded-full bg-white border border-[#EFE7DC] text-sm focus:outline-none focus:border-[#0F172A]"
            />
          </div>

          <div className="relative flex-1 sm:flex-none">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Sort items"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full pl-8 pr-7 py-2 rounded-full bg-white border border-[#EFE7DC] text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#0F172A]"
            >
              <option value="menu">Menu Order</option>
              <option value="popular">Most Popular</option>
              <option value="rating">Highest Rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sub-Category Filter Row (when viewing a specific main category) */}
      {availableSubCategories.length > 0 && (
        <div className="mb-8 space-y-3">
          <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
            <span className="text-xs font-semibold text-[#64748B] shrink-0 mr-0.5">Menu:</span>
            <button
              type="button"
              onClick={() => handleSubCategorySelect('All')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-2 ${
                subCategory === 'All'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'bg-[#FFF6EC] text-[#334155] hover:bg-[#FFEDD5]'
              }`}
            >
              {activeCategoryInfo && (
                <SmartImage
                  src={activeCategoryInfo.image}
                  alt={activeCategoryInfo.name}
                  className="w-5 h-5 rounded-full object-cover shrink-0 ring-1 ring-white/70"
                />
              )}
              All {activeCategoryInfo?.shortName}
            </button>
            {availableSubCategories.map((sub) => {
              const subSample = products.find(
                (p) => p.category === initialCategory && p.subCategory === sub
              );
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => handleSubCategorySelect(sub)}
                  className={`pl-1.5 pr-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-2 ${
                    subCategory === sub
                      ? 'bg-[#EA580C] text-white shadow-xs'
                      : 'bg-[#FFF6EC] text-[#334155] hover:bg-[#FFEDD5]'
                  }`}
                >
                  {subSample && (
                    <SmartImage
                      src={subSample.image}
                      alt={sub}
                      className="w-6 h-6 rounded-full object-cover shrink-0 ring-1 ring-white/70"
                    />
                  )}
                  {sub}
                </button>
              );
            })}
          </div>

          {/* Row 2: Brand / Sub-Menu Filter Row */}
          {availableMenuGroups.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-2 pl-1 border-l-2 border-[#EA580C]/40">
              <span className="text-xs font-semibold text-[#64748B] shrink-0 pl-2 mr-0.5">
                {hasBrandSizeSubMenus ? 'Brand:' : 'Sub-Menu:'}
              </span>
              <button
                type="button"
                onClick={() => handleMenuGroupSelect('All')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  menuGroupFilter === 'All'
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-[#334155] border-[#EFE7DC] hover:border-[#EA580C] hover:text-[#EA580C]'
                }`}
              >
                {hasBrandSizeSubMenus ? 'All Brands' : `All ${subCategory}`}
              </button>
              {availableMenuGroups.map((group) => {
                const brandSample = subCategoryProducts.find((p) => p.menuGroup === group);
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => handleMenuGroupSelect(group)}
                    className={`${
                      hasBrandSizeSubMenus && brandSample ? 'pl-1.5 pr-3' : 'px-3'
                    } py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer flex items-center gap-1.5 ${
                      menuGroupFilter === group
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#334155] border-[#EFE7DC] hover:border-[#EA580C] hover:text-[#EA580C]'
                    }`}
                  >
                    {hasBrandSizeSubMenus && brandSample && (
                      <SmartImage
                        src={brandSample.image}
                        alt={group}
                        className="w-5 h-5 rounded-full object-cover shrink-0 ring-1 ring-white/70"
                      />
                    )}
                    {group}
                  </button>
                );
              })}
            </div>
          )}

          {/* Row 3: Size Filter Row (for brand-wise & size-wise Grocery sub-menus) */}
          {availableSizes.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-2 pl-1 border-l-2 border-[#0F172A]/25">
              <span className="text-xs font-semibold text-[#64748B] shrink-0 pl-2 mr-0.5">Size:</span>
              <button
                type="button"
                onClick={() => setSizeFilter('All')}
                className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  sizeFilter === 'All'
                    ? 'bg-[#EA580C] text-white border-[#EA580C]'
                    : 'bg-white text-[#334155] border-[#EFE7DC] hover:border-[#EA580C] hover:text-[#EA580C]'
                }`}
              >
                All Sizes
              </button>
              {availableSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSizeFilter(size)}
                  className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    sizeFilter === size
                      ? 'bg-[#EA580C] text-white border-[#EA580C]'
                      : 'bg-white text-[#334155] border-[#EFE7DC] hover:border-[#EA580C] hover:text-[#EA580C]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Results */}
      {filteredProducts.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-[#EFE7DC]">
          {!isFiltered && activeCategoryInfo ? (
            <>
              <p className="font-display text-xl font-bold text-[#0F172A] mb-2">
                No products in {activeCategoryInfo.name} yet
              </p>
              <p className="text-sm text-[#52525B] mb-5">
                All products in this menu have been removed. New items will appear here once added.
              </p>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="px-5 py-2.5 rounded-full bg-[#0F172A] text-white text-xs font-semibold cursor-pointer"
              >
                Browse All Categories
              </button>
            </>
          ) : (
            <>
              <p className="font-display text-xl font-bold text-[#0F172A] mb-2">No matching items found</p>
              <p className="text-sm text-[#52525B] mb-5">Try clearing your search term or sub-category filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSubCategory('All');
                  setMenuGroupFilter('All');
                  setSizeFilter('All');
                  setSortBy('menu');
                }}
                className="px-5 py-2.5 rounded-full bg-[#0F172A] text-white text-xs font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            </>
          )}
        </div>
      ) : initialCategory === 'all' && !isFiltered ? (
        <div className="space-y-16">
          {categoriesToRender.map((cat) => {
            const catProducts = filteredProducts.filter((p) => p.category === cat.slug);
            return (
              <section key={cat.slug} id={cat.slug} className="scroll-mt-24">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                      {cat.name}
                    </h2>
                    <p className="text-sm text-[#64748B] mt-0.5">{cat.tagline}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/${cat.slug}`)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EA580C] hover:text-[#DC2626] cursor-pointer whitespace-nowrap self-start sm:self-auto"
                  >
                    Open {cat.name} ({cat.itemCount})
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  <button
                    type="button"
                    onClick={() => navigate(`/${cat.slug}`)}
                    className="lg:col-span-4 relative rounded-2xl overflow-hidden min-h-[260px] lg:min-h-full bg-[#FFF6EC] border border-[#EFE7DC] group text-left cursor-pointer"
                  >
                    <SmartImage
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/20 to-transparent" />
                    <div className="absolute bottom-5 left-5 right-5 text-white">
                      <p className="text-[11px] font-bold text-[#FACC15] mb-1">Explore Category</p>
                      <p className="font-display text-xl font-bold">{cat.name}</p>
                      <p className="text-xs text-slate-200 mt-0.5 tabular-nums">
                        {cat.itemCount} items
                      </p>
                    </div>
                  </button>

                  <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {catProducts.slice(0, 4).map((product) => (
                      <MenuDishTile key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      ) : initialCategory === 'grocery' &&
        availableSubCategories.length > 0 &&
        subCategory === 'All' &&
        sortBy === 'menu' &&
        searchQuery.trim() === '' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {availableSubCategories.map((sub) => {
            const subItems = filteredProducts.filter((p) => p.subCategory === sub);
            if (subItems.length === 0) return null;
            if (subItems.length > 1) {
              return (
                <GroceryMenuSummaryTile
                  key={sub}
                  subCategory={sub}
                  items={subItems}
                  onOpen={() => handleSubCategorySelect(sub)}
                />
              );
            }
            return <MenuDishTile key={subItems[0].id} product={subItems[0]} />;
          })}
        </div>
      ) : initialCategory !== 'all' &&
        availableSubCategories.length > 0 &&
        subCategory === 'All' &&
        filteredProducts.length > 12 &&
        availableSubCategories.some(
          (sub) => filteredProducts.filter((p) => p.subCategory === sub).length > 1
        ) &&
        sortBy === 'menu' &&
        searchQuery.trim() === '' ? (
        <div className="space-y-14">
          {availableSubCategories.map((sub) => {
            const subItems = filteredProducts.filter((p) => p.subCategory === sub);
            if (subItems.length === 0) return null;
            return (
              <section key={sub}>
                <div className="flex items-baseline justify-between gap-3 pb-3 mb-5 border-b border-[#EFE7DC]">
                  <div className="flex items-baseline gap-3">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                      {sub}
                    </h2>
                    <span className="text-xs font-semibold text-[#64748B] tabular-nums">
                      {subItems.length} {subItems.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSubCategorySelect(sub)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] hover:text-[#DC2626] cursor-pointer whitespace-nowrap"
                  >
                    {subItems.some((p) => Boolean(p.menuGroup)) ? 'View Sub-Menus' : `View All ${sub}`}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                  {subItems.map((product) => (
                    <MenuDishTile key={product.id} product={product} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : availableMenuGroups.length > 0 &&
        menuGroupFilter === 'All' &&
        sortBy === 'menu' &&
        searchQuery.trim() === '' ? (
        <div className="space-y-12">
          {availableMenuGroups.map((group) => {
            const groupItems = filteredProducts.filter((p) => p.menuGroup === group);
            if (groupItems.length === 0) return null;
            const brandLead = groupItems[0];
            return (
              <section key={group}>
                <div className="flex items-center justify-between gap-3 pb-3 mb-5 border-b border-[#EFE7DC]">
                  <div className="flex items-center gap-3">
                    {hasBrandSizeSubMenus && (
                      <SmartImage
                        src={brandLead.image}
                        alt={group}
                        className="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-[#FFF6EC] border border-[#EFE7DC]"
                      />
                    )}
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                      {group}
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-[#64748B] tabular-nums">
                    {groupItems.length}{' '}
                    {hasBrandSizeSubMenus
                      ? groupItems.length === 1
                        ? 'size'
                        : 'sizes'
                      : groupItems.length === 1
                        ? 'item'
                        : 'items'}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                  {groupItems.map((product) => (
                    <MenuDishTile key={product.id} product={product} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {filteredProducts.map((product) => (
            <MenuDishTile key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Bottom Back to Home CTA */}
      <div className="mt-12 pt-8 border-t border-[#EFE7DC] flex justify-center">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-[#EFE7DC] hover:border-[#EA580C] text-[#0F172A] hover:text-[#EA580C] text-sm font-bold shadow-xs transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <Home className="w-4 h-4" />
          Back to Home Page
        </button>
      </div>
    </div>
  );
};
