import React, { useEffect, useState } from 'react';
import { Heart, Plus, Check, Star, ArrowRight } from 'lucide-react';
import { Product, WeightOption } from '../types';
import { formatPrice } from '../utils/format';
import { useStore } from '../context/StoreContext';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  showImage?: boolean;
}

function getBadgeStyle(badge: string): string {
  switch (badge) {
    case 'Bestseller':
      return 'bg-gradient-to-r from-[#DC2626] to-[#EA580C] text-white';
    case 'Popular':
      return 'bg-gradient-to-r from-[#F97316] to-[#FB923C] text-white';
    case 'Chef Special':
      return 'bg-[#FACC15] text-[#0F172A]';
    case 'Family Pack':
      return 'bg-[#38BDF8] text-[#0F172A]';
    case 'Fresh Daily':
      return 'bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white';
    case 'Daily Essential':
      return 'bg-[#16A34A] text-white';
    default:
      return 'bg-[#0F172A] text-white';
  }
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, showImage = true }) => {
  const { navigate, addToCart, toggleWishlist, isWishlisted } = useStore();
  const [justAdded, setJustAdded] = useState(false);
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
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  return (
    <article
      onClick={() => navigate(`/product/${product.slug}`)}
      className="group flex flex-col h-full bg-white rounded-2xl overflow-hidden border border-[#F0E8DD] shadow-[0_8px_24px_-16px_rgba(15,23,42,0.14)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_rgba(15,23,42,0.2)] cursor-pointer"
    >
      {showImage && (
        <div className="relative aspect-[16/11] w-full overflow-hidden bg-[#FFF6EC]">
          <SmartImage
            src={product.image}
            alt={product.name}
            className={`w-full h-full object-cover transition-transform duration-300 ${
              outOfStock ? 'grayscale opacity-50' : 'group-hover:scale-105'
            }`}
          />
          {outOfStock ? (
            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-tight shadow-xs bg-[#DC2626] text-white">
              Out of Stock
            </span>
          ) : (
            product.badge && (
              <span
                className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-tight shadow-xs ${getBadgeStyle(
                  product.badge
                )}`}
              >
                {product.badge}
              </span>
            )
          )}
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
              saved
                ? 'bg-[#DC2626] text-white'
                : 'bg-white/95 text-[#0F172A] hover:bg-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>
      )}

      <div className="flex flex-col flex-1 p-4">
        <h3 className="font-sans text-[15px] font-bold text-[#0F172A] leading-snug mb-1 group-hover:text-[#EA580C] transition-colors truncate">
          {product.name}
        </h3>

        <div className="flex items-center gap-1.5 text-xs mb-1.5 tabular-nums">
          <span className="inline-flex items-center gap-0.5">
            {[0, 1, 2, 3, 4].map((idx) => (
              <Star
                key={idx}
                className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]"
              />
            ))}
          </span>
          <span className="font-bold text-[#0F172A]">{product.rating.toFixed(1)}</span>
          <span className="text-[#71717A]">({product.reviewCount})</span>
        </div>

        <p className="text-xs text-[#64748B] leading-relaxed line-clamp-2 mb-3">
          {product.description}
        </p>

        {product.weightOptions && product.weightOptions.length > 0 && (
          <div
            className="flex flex-wrap gap-1.5 mb-3"
            role="radiogroup"
            aria-label={`Select weight for ${product.name}`}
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
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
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

        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
          {activePrice > 0 ? (
            <>
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-base font-extrabold text-[#0F172A]">{formatPrice(activePrice)}</span>
                {product.compareAtPrice && !selectedWeight && (
                  <span className="text-[11px] text-[#94A3B8] line-through">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                )}
              </div>

              {outOfStock ? (
                <button
                  type="button"
                  disabled
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`${product.name} is out of stock`}
                  className="px-3 h-9 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold whitespace-nowrap bg-[#E2E8F0] text-[#64748B] cursor-not-allowed"
                >
                  Out of Stock
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleAdd}
                  aria-label={
                    selectedWeight
                      ? `Add ${product.name} (${selectedWeight.label}) to cart`
                      : `Add ${product.name} to cart`
                  }
                  title={
                    selectedWeight
                      ? `Add ${product.name} (${selectedWeight.label}) to cart`
                      : `Add ${product.name} to cart`
                  }
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#EA580C] ${
                    justAdded
                      ? 'bg-[#16A34A] text-white scale-105'
                      : 'bg-gradient-to-br from-[#F97316] to-[#EA580C] hover:from-[#EA580C] hover:to-[#DC2626] text-white'
                  }`}
                >
                  {justAdded ? <Check className="w-4 h-4 stroke-[2.6]" /> : <Plus className="w-4 h-4 stroke-[2.6]" />}
                </button>
              )}
            </>
          ) : (
            <>
              <span className="text-xs font-semibold text-[#64748B]">
                Brands &amp; sizes soon
              </span>
              <span className="w-9 h-9 rounded-full bg-[#FFF6EC] text-[#EA580C] group-hover:bg-[#EA580C] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                <ArrowRight className="w-4 h-4" />
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
};
