import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Flame,
  Gift,
  Heart,
  Home,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Users,
} from 'lucide-react';
import { AddOn, ProductReview, SpiceLevel, WeightOption } from '../types';
import { useStore } from '../context/StoreContext';
import { formatOptionServing, formatPrice, isPieceOption } from '../utils/format';
import { buildWhatsAppUrl, createSingleProductWhatsAppMessage } from '../utils/whatsapp';
import { SmartImage } from '../components/SmartImage';
import { ProductCard } from '../components/ProductCard';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { GROCERY_BRAND_SIZE_SUB_CATEGORIES, toSubCategorySlug } from '../data/grocerySubMenus';

interface ProductDetailPageProps {
  slug: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug }) => {
  const { navigate, addToCart, toggleWishlist, isWishlisted, showToast, products, getProductBySlug } = useStore();
  const product = getProductBySlug(slug);

  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>(product?.defaultSpice || 'Medium');
  const [selectedAddOns, setSelectedAddOns] = useState<AddOn[]>([]);
  const [selectedWeight, setSelectedWeight] = useState<WeightOption | undefined>(
    product?.weightOptions?.[0]
  );
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [justAdded, setJustAdded] = useState(false);

  // Locally saved user reviews keyed by product id
  const [customReviews, setCustomReviews] = useLocalStorage<Record<string, ProductReview[]>>(
    'spice_avenue_reviews_v1',
    {}
  );
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    if (product) {
      setSpiceLevel(product.defaultSpice);
      setSelectedAddOns([]);
      setSelectedWeight(product.weightOptions?.[0]);
      setQuantity(1);
      setNotes('');
    }
  }, [product?.id]);

  const relatedDishes = useMemo(() => {
    if (!product) return [];
    // Show flagship dishes from the other 3 categories so every related card has a unique photo
    return products.filter((p) => p.isFlagship && p.category !== product.category);
  }, [product, products]);

  if (!product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#0F172A] mb-3">Dish not found</h1>
        <p className="text-sm text-[#52525B] mb-6">
          That menu item may have moved. Browse our full menu to find your next meal.
        </p>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="px-6 py-3 rounded-lg bg-[#0F172A] text-white text-sm font-semibold cursor-pointer"
        >
          Back to Menu
        </button>
      </div>
    );
  }

  const saved = isWishlisted(product.id);
  const activePrice = selectedWeight ? selectedWeight.price : product.price;
  const addOnTotal = selectedAddOns.reduce((sum, a) => sum + a.price, 0);
  const unitPrice = activePrice + addOnTotal;
  const lineTotal = unitPrice * quantity;

  const allReviews = [...(customReviews[product.id] || []), ...product.reviews];

  const toggleAddOn = (addon: AddOn) => {
    setSelectedAddOns((prev) =>
      prev.some((a) => a.id === addon.id) ? prev.filter((a) => a.id !== addon.id) : [...prev, addon]
    );
  };

  const handleAddToCart = () => {
    addToCart(product.id, {
      quantity,
      spiceLevel,
      addOns: selectedAddOns,
      weight: selectedWeight,
      notes,
      openDrawer: true,
    });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewAuthor.trim() || !reviewComment.trim()) {
      showToast('Please enter your name and review comment', 'error');
      return;
    }
    const newReview: ProductReview = {
      id: `rev-${Date.now()}`,
      author: reviewAuthor.trim(),
      rating: reviewRating,
      date: 'Just now',
      comment: reviewComment.trim(),
      verifiedDish: product.name,
    };
    setCustomReviews((prev) => ({
      ...prev,
      [product.id]: [newReview, ...(prev[product.id] || [])],
    }));
    setReviewAuthor('');
    setReviewComment('');
    setReviewRating(5);
    showToast('Thank you for sharing your review!');
  };

  const waHref = buildWhatsAppUrl(
    createSingleProductWhatsAppMessage(product, quantity, spiceLevel, selectedAddOns, notes, selectedWeight)
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#52525B] mb-6 flex-wrap">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#EFE7DC] hover:border-[#EA580C] font-bold text-[#0F172A] hover:text-[#EA580C] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <Home className="w-3.5 h-3.5" />
          Home
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate(`/${product.category}`)}
          className="font-semibold text-[#334155] hover:text-[#EA580C] cursor-pointer"
        >
          {product.categoryLabel}
        </button>
        {product.category === 'grocery' &&
          product.subCategory &&
          GROCERY_BRAND_SIZE_SUB_CATEGORIES.has(product.subCategory) && (
            <>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => navigate(`/grocery/${toSubCategorySlug(product.subCategory!)}`)}
                className="font-semibold text-[#334155] hover:text-[#EA580C] cursor-pointer"
              >
                {product.subCategory}
              </button>
            </>
          )}
        <span aria-hidden="true">/</span>
        <span className="truncate text-[#64748B]">{product.name}</span>
      </nav>

      {/* Main 2-Column Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-16">
        {/* Left: Product Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-5">
          <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-[#F3EFE8] border border-[#E6DFD3]">
            <SmartImage
              src={product.image}
              alt={product.name}
              loading="eager"
              className="w-full h-full object-cover"
            />
            {product.badge && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-md bg-[#0F172A]/85 text-white text-xs font-semibold">
                {product.badge}
              </span>
            )}
          </div>

          {/* Ingredients & Highlights */}
          <div className="p-6 rounded-2xl bg-white border border-[#E6DFD3]">
            <h2 className="font-display text-lg font-bold text-[#0F172A] mb-3">
              {product.category === 'grocery' ? 'Product Highlights' : 'Inside This Dish'}
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#3F3F46]">
              {product.ingredients.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Configuration & Purchase */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-4 mb-2">
              <span className="text-xs font-semibold text-[#C2271D]">{product.categoryLabel}</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] tabular-nums">
                <Star className="w-4 h-4 fill-[#D95F18] text-[#D95F18]" />
                {product.rating.toFixed(1)}
                <span className="text-[#52525B] font-normal">({product.reviewCount} reviews)</span>
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] mb-3">
              {product.name}
            </h1>

            {activePrice > 0 ? (
              <div className="flex items-baseline gap-3 tabular-nums mb-4">
                <span className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
                  {formatPrice(activePrice)}
                </span>
                {product.compareAtPrice && !selectedWeight && (
                  <span className="text-base text-[#71717A] line-through">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                )}
              </div>
            ) : (
              <div className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#FFF6EC] border border-[#FED7AA] text-[#EA580C] text-xs font-bold mb-4">
                {product.sizeLabel
                  ? `${product.menuGroup ? `${product.menuGroup} · ` : ''}${product.sizeLabel} — Price coming soon`
                  : 'Sub-menus, brands & sizes coming soon'}
              </div>
            )}

            <p className="text-sm sm:text-base text-[#52525B] leading-relaxed mb-5">
              {product.longDescription}
            </p>

            {/* Quick Facts */}
            <div className="flex flex-wrap items-center gap-5 py-3.5 border-y border-[#E6DFD3] text-xs font-medium text-[#111827]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#D95F18]" />
                {product.prepTime} prep
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#D95F18]" />
                {selectedWeight ? formatOptionServing(selectedWeight) : product.serving}
              </span>
              {product.calories && (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Flame className="w-4 h-4 text-[#C2271D]" />
                  {product.calories}
                </span>
              )}
            </div>
          </div>

          {product.subCategory === 'Chicken Karahi' && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#15803D]/10 text-[#166534] text-sm font-medium">
              <Gift className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Included Offer: Buy 1 Karahi and receive a chilled Fresh Mint Raita FREE.</span>
            </div>
          )}

          {/* Weight / Pack Selector (when product has options) */}
          {product.weightOptions && product.weightOptions.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-[#0F172A] mb-2.5">
                Select {isPieceOption(product.weightOptions[0]) ? 'Pack' : 'Weight'}:{' '}
                {selectedWeight && (
                  <span className="text-[#C2271D]">
                    {selectedWeight.label} — {formatPrice(selectedWeight.price)}
                  </span>
                )}
              </p>
              <div
                className={`grid gap-2.5 ${
                  product.weightOptions.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                }`}
                role="radiogroup"
                aria-label={`Select ${isPieceOption(product.weightOptions[0]) ? 'pack' : 'weight'} for ${product.name}`}
              >
                {product.weightOptions.map((option) => {
                  const isSelected = selectedWeight?.id === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedWeight(option)}
                      className={`px-3 py-3 rounded-xl border text-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-white border-[#E6DFD3] text-[#111827] hover:border-[#0F172A]'
                      }`}
                    >
                      <span className="block text-sm font-bold">{option.label}</span>
                      <span
                        className={`block text-xs font-semibold tabular-nums mt-0.5 ${
                          isSelected ? 'text-[#FDE68A]' : 'text-[#52525B]'
                        }`}
                      >
                        {formatPrice(option.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Spice Selector (only when item has spice choices) */}
          {product.availableSpiceLevels.length > 1 && (
            <div>
              <p className="text-sm font-semibold text-[#0F172A] mb-2.5">
                Spice Level: <span className="text-[#C2271D]">{spiceLevel}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.availableSpiceLevels.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSpiceLevel(lvl)}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      spiceLevel === lvl
                        ? 'bg-[#0F172A] text-white'
                        : 'bg-white border border-[#E6DFD3] text-[#111827] hover:border-[#0F172A]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Add-ons */}
          {product.addOns.length > 0 && (
            <div>
              <p className="text-sm font-semibold text-[#0F172A] mb-2.5">Optional Add-Ons</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {product.addOns.map((addon) => {
                  const checked = selectedAddOns.some((a) => a.id === addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddOn(addon)}
                      className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                        checked
                          ? 'bg-[#0F172A]/5 border-[#0F172A] text-[#0F172A]'
                          : 'bg-white border-[#E6DFD3] text-[#3F3F46] hover:border-[#0F172A]/50'
                      }`}
                    >
                      <span className="font-medium truncate">{addon.name}</span>
                      <span className="font-bold tabular-nums shrink-0">+{formatPrice(addon.price)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Special Notes */}
          {product.price > 0 && (
            <div>
              <label htmlFor="dish-notes" className="block text-sm font-semibold text-[#0F172A] mb-2">
                Special Instructions (optional)
              </label>
              <input
                id="dish-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Extra ginger, no onions, less oil..."
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
              />
            </div>
          )}

          {/* Quantity + CTAs */}
          {product.price > 0 ? (
            <div className="pt-2 space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="inline-flex items-center justify-between border border-[#E6DFD3] rounded-xl bg-white px-1 h-12 sm:w-36 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-10 flex items-center justify-center text-[#111827] hover:bg-[#F3EFE8] rounded-lg cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-bold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="w-10 h-10 flex items-center justify-center text-[#111827] hover:bg-[#F3EFE8] rounded-lg cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className={`flex-1 h-12 px-6 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    justAdded
                      ? 'bg-[#15803D] text-white'
                      : 'bg-[#C2271D] hover:bg-[#9F1F17] text-white'
                  }`}
                >
                  {justAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      Added to Cart
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      Add to Cart — <span className="tabular-nums">{formatPrice(lineTotal)}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={saved ? 'Remove from favorites' : 'Save to favorites'}
                  className={`h-12 w-full sm:w-12 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    saved
                      ? 'bg-[#C2271D]/10 border-[#C2271D] text-[#C2271D]'
                      : 'bg-white border-[#E6DFD3] text-[#111827] hover:border-[#0F172A]'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
                </button>
              </div>

              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-12 px-6 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Order Directly on WhatsApp ({formatPrice(lineTotal)})
              </a>
            </div>
          ) : (
            <div className="pt-2 space-y-3">
              <div className="p-4 rounded-xl bg-[#FFF6EC] border border-[#FED7AA] text-sm text-[#475569]">
                {product.sizeLabel ? (
                  <>
                    This <strong className="text-[#0F172A]">{product.menuGroup || product.subCategory} ({product.sizeLabel})</strong> pack is ready for pricing. Ask on WhatsApp for today’s rate and availability.
                  </>
                ) : (
                  <>
                    This grocery menu is ready for its <strong className="text-[#0F172A]">brands, sizes, and prices</strong>. Ask on WhatsApp to check available brands and today’s rates.
                  </>
                )}
              </div>
              <a
                href={buildWhatsAppUrl(
                  `Hello *Chaska Bites*! Please share the price and availability for *${product.name}*.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-12 px-6 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                {product.sizeLabel ? 'Ask on WhatsApp for Price' : 'Ask on WhatsApp for Brands & Prices'}
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Reviews Section */}
      <section className="py-12 border-t border-[#E6DFD3] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          <h2 className="font-display text-2xl font-bold text-[#0F172A] mb-6">
            Customer Reviews ({allReviews.length})
          </h2>
          {allReviews.length === 0 ? (
            <p className="text-sm text-[#52525B] p-6 rounded-2xl bg-white border border-[#E6DFD3]">
              Be the first diner to share feedback on {product.name}.
            </p>
          ) : (
            <ul className="space-y-4">
              {allReviews.map((r) => (
                <li key={r.id} className="p-5 rounded-2xl bg-white border border-[#E6DFD3]">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#0F172A]">{r.author}</span>
                      <span className="inline-flex items-center gap-0.5">
                        {Array.from({ length: r.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-[#D95F18] text-[#D95F18]" />
                        ))}
                      </span>
                    </div>
                    <span className="text-xs text-[#71717A]">{r.date}</span>
                  </div>
                  <p className="text-sm text-[#3F3F46] leading-relaxed">{r.comment}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-5">
          <form onSubmit={handleSubmitReview} className="p-6 rounded-2xl bg-white border border-[#E6DFD3] space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0F172A]">Leave a Review</h3>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Your Name</label>
              <input
                type="text"
                value={reviewAuthor}
                onChange={(e) => setReviewAuthor(e.target.value)}
                placeholder="e.g., Usman K."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
              />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#111827] mb-1.5">Rating</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating ? 'fill-[#D95F18] text-[#D95F18]' : 'text-[#D4D4D8]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">Comment</label>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="How was the flavor, spice, and delivery?"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A] resize-none"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#0F172A] hover:bg-[#C2271D] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Submit Review
            </button>
          </form>
        </div>
      </section>

      {/* Related Dishes */}
      {relatedDishes.length > 0 && (
        <section className="pt-12 border-t border-[#E6DFD3]">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] mb-6">
            Pair It With These Favorites
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedDishes.map((dish) => (
              <ProductCard key={dish.id} product={dish} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
