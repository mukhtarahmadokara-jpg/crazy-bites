import React, { useState } from 'react';
import { ArrowLeft, Banknote, CheckCircle2, Gift, MessageCircle, ShieldCheck, Smartphone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DELIVERY_AREAS, STORE_CONFIG } from '../data/storeConfig';
import { getProductById } from '../data/menuData';
import { CustomerProfile, PaymentMethod } from '../types';
import { calculateItemUnitPrice, formatCartItemName, formatOptionPrefix, formatPrice } from '../utils/format';
import { buildWhatsAppUrl, createCartWhatsAppMessage } from '../utils/whatsapp';

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; desc: string; icon: React.ReactNode }> = [
  { id: 'cod', label: 'Cash on Delivery', desc: 'Pay the rider upon delivery', icon: <Banknote className="w-5 h-5" /> },
  { id: 'easypaisa', label: 'Easypaisa', desc: 'Instant mobile wallet transfer', icon: <Smartphone className="w-5 h-5" /> },
  { id: 'jazzcash', label: 'JazzCash', desc: 'Share confirmation on WhatsApp', icon: <Smartphone className="w-5 h-5" /> },
];

export const CheckoutPage: React.FC = () => {
  const { cart, cartSummary, promoCode, profile, placeOrder, navigate, showToast } = useStore();

  const [customer, setCustomer] = useState<CustomerProfile>({
    fullName: profile.fullName,
    phone: profile.phone,
    email: profile.email,
    area: profile.area || DELIVERY_AREAS[0],
    address: profile.address,
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof CustomerProfile, string>>>({});

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#0F172A] mb-3">Nothing to check out yet</h1>
        <p className="text-sm text-[#52525B] mb-6">Add your favorite dishes to the cart before heading to checkout.</p>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="px-6 py-3 rounded-xl bg-[#0F172A] text-white text-sm font-semibold cursor-pointer"
        >
          Browse Menu
        </button>
      </div>
    );
  }

  const validate = (): boolean => {
    const next: Partial<Record<keyof CustomerProfile, string>> = {};
    if (!customer.fullName.trim() || customer.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    const digits = customer.phone.replace(/\D/g, '');
    if (digits.length < 10) {
      next.phone = 'Enter a valid Pakistani phone/WhatsApp number.';
    }
    if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
      next.email = 'Enter a valid email address or leave blank.';
    }
    if (!customer.address.trim() || customer.address.trim().length < 8) {
      next.address = 'Please include house/flat number, street, and nearby landmark.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      showToast('Please review the highlighted delivery fields', 'error');
      return;
    }
    placeOrder({ customer, paymentMethod, notes });
    navigate('/order-confirmation');
  };

  const waHref = buildWhatsAppUrl(createCartWhatsAppMessage(cart, promoCode, customer, notes));

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
      <button
        type="button"
        onClick={() => navigate('/cart')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525B] hover:text-[#0F172A] mb-5 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Cart
      </button>

      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] mb-8">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" noValidate>
        {/* Left: Form */}
        <div className="lg:col-span-7 space-y-6">
          <section className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E6DFD3] space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">1. Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  value={customer.fullName}
                  onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                  placeholder="Ali Hassan"
                  className={`w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border text-sm focus:outline-none ${
                    errors.fullName ? 'border-[#C2271D]' : 'border-[#E6DFD3] focus:border-[#0F172A]'
                  }`}
                />
                {errors.fullName && <p className="text-xs text-[#C2271D] mt-1">{errors.fullName}</p>}
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Phone / WhatsApp Number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  placeholder="0300 1234567"
                  className={`w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border text-sm focus:outline-none ${
                    errors.phone ? 'border-[#C2271D]' : 'border-[#E6DFD3] focus:border-[#0F172A]'
                  }`}
                />
                {errors.phone && <p className="text-xs text-[#C2271D] mt-1">{errors.phone}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-email" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Email (optional)
                </label>
                <input
                  id="chk-email"
                  type="email"
                  value={customer.email}
                  onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  placeholder="ali@example.com"
                  className={`w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border text-sm focus:outline-none ${
                    errors.email ? 'border-[#C2271D]' : 'border-[#E6DFD3] focus:border-[#0F172A]'
                  }`}
                />
                {errors.email && <p className="text-xs text-[#C2271D] mt-1">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="chk-area" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Delivery Area *
                </label>
                <select
                  id="chk-area"
                  value={customer.area}
                  onChange={(e) => setCustomer({ ...customer, area: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
                >
                  {DELIVERY_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="chk-address" className="block text-xs font-semibold text-[#111827] mb-1.5">
                Complete Delivery Address *
              </label>
              <textarea
                id="chk-address"
                rows={3}
                value={customer.address}
                onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                placeholder="House 12-A, Street 4, near G. T Road, Okara..."
                className={`w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border text-sm focus:outline-none resize-none ${
                  errors.address ? 'border-[#C2271D]' : 'border-[#E6DFD3] focus:border-[#0F172A]'
                }`}
              />
              {errors.address && <p className="text-xs text-[#C2271D] mt-1">{errors.address}</p>}
            </div>

            <div>
              <label htmlFor="chk-notes" className="block text-xs font-semibold text-[#111827] mb-1.5">
                Delivery Notes (optional)
              </label>
              <input
                id="chk-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Ring the bell, extra chutney packets..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border border-[#E6DFD3] text-sm focus:outline-none focus:border-[#0F172A]"
              />
            </div>
          </section>

          <section className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E6DFD3] space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">2. Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PAYMENT_OPTIONS.map((option) => {
                const selected = paymentMethod === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPaymentMethod(option.id)}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-[#FBF9F5] text-[#111827] border-[#E6DFD3] hover:border-[#0F172A]'
                    }`}
                  >
                    <div className="mb-2">{option.icon}</div>
                    <p className="text-sm font-bold">{option.label}</p>
                    <p className={`text-xs mt-0.5 ${selected ? 'text-slate-300' : 'text-[#52525B]'}`}>
                      {option.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-[#E6DFD3] p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">Order Summary</h2>

          <ul className="divide-y divide-[#F3EFE8] max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => {
              const product = getProductById(item.productId);
              if (!product) return null;
              const unit = calculateItemUnitPrice(item);
              return (
                <li key={item.cartKey} className="py-3 flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F172A]">
                      {item.quantity}x {formatCartItemName(product.name, item.selectedWeight)}
                    </p>
                    <p className="text-xs text-[#52525B]">
                      {item.selectedWeight && `${formatOptionPrefix(item.selectedWeight)}: ${item.selectedWeight.label} · `}
                      {item.spiceLevel}
                      {item.selectedAddOns.length > 0 && ` · +${item.selectedAddOns.map((a) => a.name).join(', ')}`}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums shrink-0">{formatPrice(unit * item.quantity)}</span>
                </li>
              );
            })}
          </ul>

          {cartSummary.freeRaitaIncluded && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-[#15803D]/10 text-[#166534] text-xs font-medium">
              <Gift className="w-4 h-4 shrink-0" />
              <span>FREE Fresh Mint Raita included with your Karahi</span>
            </div>
          )}

          <div className="space-y-2 text-sm pt-3 border-t border-[#E6DFD3]">
            <div className="flex justify-between text-[#52525B]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#111827] font-medium">{formatPrice(cartSummary.subtotal)}</span>
            </div>
            {cartSummary.discount > 0 && (
              <div className="flex justify-between text-[#15803D]">
                <span>Discount</span>
                <span className="tabular-nums font-medium">-{formatPrice(cartSummary.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#52525B]">
              <span>Delivery</span>
              <span className="tabular-nums text-[#111827] font-medium">
                {cartSummary.deliveryFee === 0 ? 'FREE' : formatPrice(cartSummary.deliveryFee)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-[#F3EFE8] flex justify-between text-lg font-bold text-[#0F172A]">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatPrice(cartSummary.total)}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="submit"
              className="w-full py-3.5 px-4 rounded-xl bg-[#C2271D] hover:bg-[#9F1F17] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Place Order — <span className="tabular-nums">{formatPrice(cartSummary.total)}</span>
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Send Order via WhatsApp
            </a>
          </div>

          <p className="text-[11px] text-[#52525B] flex items-center gap-1.5 justify-center">
            <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" />
            Est. delivery time: {STORE_CONFIG.delivery.estimatedWindow}
          </p>
        </aside>
      </form>
    </div>
  );
};
