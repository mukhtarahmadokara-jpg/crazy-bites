import React from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, MessageCircle, ArrowRight, Gift } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getProductById } from '../data/menuData';
import { calculateItemUnitPrice, formatCartItemName, formatOptionPrefix, formatPrice } from '../utils/format';
import { buildWhatsAppUrl, createCartWhatsAppMessage } from '../utils/whatsapp';
import { STORE_CONFIG } from '../data/storeConfig';
import { SmartImage } from './SmartImage';

export const CartDrawer: React.FC = () => {
  const {
    isCartDrawerOpen,
    setCartDrawerOpen,
    cart,
    cartCount,
    cartSummary,
    promoCode,
    updateCartQuantity,
    removeFromCart,
    navigate,
  } = useStore();

  if (!isCartDrawerOpen) return null;

  const waHref = buildWhatsAppUrl(createCartWhatsAppMessage(cart, promoCode));
  const freePct = Math.min(100, Math.round((cartSummary.subtotal / STORE_CONFIG.delivery.freeThreshold) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/50 backdrop-blur-xs"
      onClick={() => setCartDrawerOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <aside
        className="w-full max-w-md bg-[#FBF9F5] h-full shadow-2xl flex flex-col border-l border-[#E6DFD3] animate-fade-rise"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#E6DFD3] flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">Your Order</h2>
            <p className="text-xs text-[#52525B] tabular-nums">
              {cartCount} {cartCount === 1 ? 'item' : 'items'} selected
            </p>
          </div>
          <div className="flex items-center gap-2">
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/menu');
                }}
                className="inline-flex items-center gap-1 py-1.5 px-3 rounded-full border border-[#CBD5E1] bg-white hover:bg-[#FFF6EC] hover:border-[#EA580C] text-[#0F172A] hover:text-[#EA580C] text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap shadow-2xs"
              >
                <span>Add More Items</span>
                <Plus className="w-3.5 h-3.5 text-[#EA580C]" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setCartDrawerOpen(false)}
              aria-label="Close cart"
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F3EFE8] text-[#111827] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Free Delivery Progress */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F3EFE8] border-b border-[#E6DFD3]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              {cartSummary.amountToFreeDelivery > 0 ? (
                <span className="text-[#111827]">
                  Add <strong className="tabular-nums">{formatPrice(cartSummary.amountToFreeDelivery)}</strong> more for free delivery
                </span>
              ) : (
                <span className="text-[#15803D] font-semibold">You unlocked free delivery!</span>
              )}
              <span className="text-[#52525B] tabular-nums">{freePct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E6DFD3] overflow-hidden">
              <div
                className="h-full bg-[#15803D] transition-all duration-300"
                style={{ width: `${freePct}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-[#F3EFE8] flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7 text-[#52525B]" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#0F172A] mb-1">Your cart is empty</h3>
              <p className="text-sm text-[#52525B] max-w-xs mb-6">
                Explore our crispy zingers, smoky seekh kebabs, sizzling karahi, and fragrant biryani.
              </p>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-[#C2271D] transition-colors cursor-pointer"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {cartSummary.freeRaitaIncluded && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#15803D]/10 text-[#166534] text-xs font-medium">
                  <Gift className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Buy 1 Karahi offer active: 1x Chilled Mint Raita is included FREE.</span>
                </div>
              )}

              <ul className="divide-y divide-[#E6DFD3]">
                {cart.map((item) => {
                  const product = getProductById(item.productId);
                  if (!product) return null;
                  const unitPrice = calculateItemUnitPrice(item);

                  return (
                    <li key={item.cartKey} className="py-4 flex gap-3.5">
                      <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#F3EFE8] shrink-0">
                        <SmartImage
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/product/${product.slug}`)}
                            className="text-sm font-semibold text-[#0F172A] hover:text-[#C2271D] text-left truncate cursor-pointer"
                          >
                            {formatCartItemName(product.name, item.selectedWeight, product.cartDisplayName)}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.cartKey)}
                            aria-label={`Remove ${formatCartItemName(product.name, item.selectedWeight, product.cartDisplayName)}`}
                            className="text-[#71717A] hover:text-[#C2271D] p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#52525B] mt-0.5">
                          {item.selectedWeight && `${formatOptionPrefix(item.selectedWeight)}: ${item.selectedWeight.label} · `}
                          Spice: {item.spiceLevel}
                        </p>
                        {item.specialInstructions && (
                          <p className="text-[11px] text-[#71717A] italic mt-0.5 truncate">
                            “{item.specialInstructions}”
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#E6DFD3] rounded-lg bg-white">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.cartKey, -1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-8 flex items-center justify-center text-[#111827] hover:bg-[#F3EFE8] rounded-l-lg cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(item.cartKey, 1)}
                              aria-label="Increase quantity"
                              className="w-8 h-8 flex items-center justify-center text-[#111827] hover:bg-[#F3EFE8] rounded-r-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-bold text-[#0F172A] tabular-nums">
                            {formatPrice(unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>



        {/* Footer Totals */}
        {cart.length > 0 && (
          <div className="px-6 py-5 bg-white border-t border-[#E6DFD3] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#52525B]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#111827]">{formatPrice(cartSummary.subtotal)}</span>
              </div>
              {cartSummary.discount > 0 && (
                <div className="flex justify-between text-[#15803D]">
                  <span>Discount ({promoCode.toUpperCase()})</span>
                  <span className="tabular-nums font-medium">-{formatPrice(cartSummary.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#52525B]">
                <span>Delivery</span>
                <span className="tabular-nums font-medium text-[#111827]">
                  {cartSummary.deliveryFee === 0 ? 'FREE' : formatPrice(cartSummary.deliveryFee)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#F3EFE8] flex justify-between text-base font-bold text-[#0F172A]">
                <span>Total</span>
                <span className="tabular-nums">{formatPrice(cartSummary.total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="w-full py-3 px-4 rounded-lg bg-[#C2271D] hover:bg-[#9F1F17] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/cart')}
                  className="py-2.5 px-3 rounded-lg border border-[#E6DFD3] bg-[#FBF9F5] hover:bg-[#F3EFE8] text-xs font-semibold text-[#111827] transition-colors cursor-pointer"
                >
                  View Full Cart
                </button>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
