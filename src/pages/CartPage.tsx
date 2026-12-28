import React, { useState } from 'react';
import {
  ArrowRight,
  Copy,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getProductById } from '../data/menuData';
import { STORE_CONFIG } from '../data/storeConfig';
import { calculateItemUnitPrice, formatCartItemName, formatOptionPrefix, formatPrice } from '../utils/format';
import { buildWhatsAppUrl, createCartWhatsAppMessage } from '../utils/whatsapp';
import { SmartImage } from '../components/SmartImage';

export const CartPage: React.FC = () => {
  const {
    cart,
    cartSummary,
    promoCode,
    setPromoCode,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    navigate,
    showToast,
  } = useStore();

  const [promoInput, setPromoInput] = useState(promoCode);

  const waMessage = createCartWhatsAppMessage(cart, promoCode);
  const waHref = buildWhatsAppUrl(waMessage);
  const freePct = Math.min(100, Math.round((cartSummary.subtotal / STORE_CONFIG.delivery.freeThreshold) * 100));

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    setPromoCode(cleaned);
    if (!cleaned) return;
    if (cleaned === 'SPICE10' || cleaned === 'KARAHIFREE' || cleaned === 'WELCOME200') {
      showToast(`Applied promo code ${cleaned}`);
    } else {
      showToast('Promo code not recognized', 'error');
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
      showToast('Order summary copied to clipboard');
    } catch {
      showToast('Could not copy automatically', 'info');
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <div className="w-20 h-20 rounded-full bg-[#F3EFE8] flex items-center justify-center mx-auto mb-5">
          <ShoppingBag className="w-9 h-9 text-[#52525B]" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#0F172A] mb-2">Your cart is empty</h1>
        <p className="text-sm sm:text-base text-[#52525B] mb-8">
          Add freshly made burgers, charcoal seekh kebabs, iron-wok karahi, or saffron biryani to get started.
        </p>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="px-6 py-3.5 rounded-xl bg-[#C2271D] hover:bg-[#9F1F17] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          Explore Menu
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold text-[#C2271D] mb-1">Review Your Order</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A]">Shopping Cart</h1>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-semibold text-[#52525B] hover:text-[#C2271D] transition-colors self-start sm:self-auto cursor-pointer"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-4">
          {/* Free Delivery Bar */}
          <div className="p-4 rounded-2xl bg-[#F3EFE8] border border-[#E6DFD3]">
            <div className="flex items-center justify-between text-xs font-medium mb-2">
              {cartSummary.amountToFreeDelivery > 0 ? (
                <span>
                  Add <strong className="tabular-nums">{formatPrice(cartSummary.amountToFreeDelivery)}</strong> more for <span className="font-bold text-[#0F172A]">FREE delivery</span>
                </span>
              ) : (
                <span className="text-[#15803D] font-bold">You got FREE delivery!</span>
              )}
              <span className="tabular-nums text-[#52525B]">{freePct}%</span>
            </div>
            <div className="h-2 rounded-full bg-white overflow-hidden">
              <div className="h-full bg-[#15803D] transition-all duration-300" style={{ width: `${freePct}%` }} />
            </div>
          </div>

          {cartSummary.freeRaitaIncluded && (
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#15803D]/10 text-[#166534] text-sm font-medium">
              <Gift className="w-5 h-5 shrink-0" />
              <span>Complimentary Fresh Mint Raita included automatically with your Chicken Karahi order.</span>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-[#E6DFD3] divide-y divide-[#E6DFD3]">
            {cart.map((item) => {
              const product = getProductById(item.productId);
              if (!product) return null;
              const unitPrice = calculateItemUnitPrice(item);

              return (
                <div key={item.cartKey} className="p-5 flex flex-col sm:flex-row gap-4 sm:items-center">
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${product.slug}`)}
                    className="w-28 h-20 rounded-xl overflow-hidden bg-[#F3EFE8] shrink-0 cursor-pointer"
                  >
                    <SmartImage src={product.image} alt={product.name} className="w-full h-full object-cover" />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${product.slug}`)}
                        className="font-display text-lg font-bold text-[#0F172A] hover:text-[#C2271D] text-left cursor-pointer"
                      >
                        {formatCartItemName(product.name, item.selectedWeight, product.cartDisplayName)}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.cartKey)}
                        aria-label={`Remove ${formatCartItemName(product.name, item.selectedWeight, product.cartDisplayName)}`}
                        className="p-1.5 text-[#71717A] hover:text-[#C2271D] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#52525B] mt-0.5">
                      {item.selectedWeight && `${formatOptionPrefix(item.selectedWeight)}: ${item.selectedWeight.label} · `}
                      Spice: {item.spiceLevel}
                    </p>
                    {item.specialInstructions && (
                      <p className="text-xs text-[#71717A] italic mt-1">Note: {item.specialInstructions}</p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center border border-[#E6DFD3] rounded-lg bg-[#FBF9F5]">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.cartKey, -1)}
                          aria-label="Decrease quantity"
                          className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE8] rounded-l-lg cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-sm font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.cartKey, 1)}
                          aria-label="Increase quantity"
                          className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE8] rounded-r-lg cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right tabular-nums">
                        <p className="text-xs text-[#52525B]">{formatPrice(unitPrice)} each</p>
                        <p className="text-base font-bold text-[#0F172A]">{formatPrice(unitPrice * item.quantity)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Summary Column */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E6DFD3] p-6 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">Order Summary</h2>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="inline-flex items-center gap-1 py-1.5 px-3 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#FFF6EC] hover:border-[#EA580C] text-[#0F172A] hover:text-[#EA580C] text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap shadow-2xs"
            >
              <span>Add More Items</span>
              <Plus className="w-3.5 h-3.5 text-[#EA580C]" />
            </button>
          </div>

          {/* Promo Code */}
          <form onSubmit={handleApplyPromo} className="space-y-2">
            <label htmlFor="promo-code" className="text-xs font-semibold text-[#52525B] flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              Promo Code
            </label>
            <div className="flex gap-2">
              <input
                id="promo-code"
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="SPICE10 or KARAHIFREE"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#FBF9F5] border border-[#E6DFD3] text-sm uppercase focus:outline-none focus:border-[#0F172A]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#C2271D] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                Apply
              </button>
            </div>
            {cartSummary.appliedPromoLabel && (
              <p className="text-xs text-[#15803D] font-medium">{cartSummary.appliedPromoLabel}</p>
            )}
            {cartSummary.promoError && (
              <p className="text-xs text-[#C2271D]">{cartSummary.promoError}</p>
            )}
          </form>

          <div className="space-y-2.5 text-sm pt-3 border-t border-[#F3EFE8]">
            <div className="flex justify-between text-[#52525B]">
              <span>Subtotal</span>
              <span className="font-medium text-[#111827] tabular-nums">{formatPrice(cartSummary.subtotal)}</span>
            </div>
            {cartSummary.discount > 0 && (
              <div className="flex justify-between text-[#15803D]">
                <span>Discount</span>
                <span className="font-medium tabular-nums">-{formatPrice(cartSummary.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#52525B]">
              <span>Delivery Fee</span>
              <span className="font-medium text-[#111827] tabular-nums">
                {cartSummary.deliveryFee === 0 ? 'FREE' : formatPrice(cartSummary.deliveryFee)}
              </span>
            </div>
            {cartSummary.freeRaitaIncluded && (
              <div className="flex justify-between text-[#15803D] text-xs">
                <span>Mint Raita (Promo)</span>
                <span className="font-semibold">FREE</span>
              </div>
            )}
            <div className="pt-3 border-t border-[#E6DFD3] flex justify-between text-lg font-bold text-[#0F172A]">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(cartSummary.total)}</span>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-3.5 px-4 rounded-xl bg-[#C2271D] hover:bg-[#9F1F17] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Order on WhatsApp
            </a>

            <button
              type="button"
              onClick={handleCopyMessage}
              className="w-full py-2.5 px-4 rounded-xl border border-[#E6DFD3] bg-[#FBF9F5] hover:bg-[#F3EFE8] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Formatted Order Message
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
