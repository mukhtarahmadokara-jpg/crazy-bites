import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Banknote, Building2, Check, Copy, Gift, MessageCircle, Smartphone, Store, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DELIVERY_AREAS } from '../data/storeConfig';
import { getProductById } from '../data/menuData';
import { CustomerProfile, PaymentMethod } from '../types';
import { calculateCartSummary, calculateItemUnitPrice, formatCartItemName, formatOptionPrefix, formatPrice, generateOrderId } from '../utils/format';
import { buildWhatsAppUrl, createCartWhatsAppMessage } from '../utils/whatsapp';
import { saveOrderToFirestore } from '../lib/orders';
import {
  ADVANCE_BOOKING_BANNER_TEXT,
  ESTIMATED_DELIVERY_NOTE,
  ESTIMATED_DELIVERY_TEXT,
  SHOP_HOURS_TEXT,
  SHOP_OPEN_BADGE_TEXT,
  useIsShopOpen,
} from '../utils/shopHours';

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; icon: React.ReactNode }> = [
  { id: 'cod', label: 'Cash on Delivery', icon: <Banknote className="w-4 h-4" /> },
  { id: 'easypaisa', label: 'Easypaisa', icon: <Smartphone className="w-4 h-4" /> },
  { id: 'jazzcash', label: 'JazzCash', icon: <Smartphone className="w-4 h-4" /> },
  { id: 'bank', label: 'Bank Transfer', icon: <Building2 className="w-4 h-4" /> },
];

const JAZZCASH_NUMBER = '980824421';
const JAZZCASH_TITLE = 'Zainab Mart';
const EASYPAISA_NUMBER = '03217081870';
const EASYPAISA_TITLE = 'Mukhtar Ahmad';

export const CheckoutPage: React.FC = () => {
  const { cart, cartSummary, products, promoCode, orders, placeOrder, navigate, showToast } = useStore();
  const isShopOpen = useIsShopOpen();

  const [orderNumber] = useState<string>(() => {
    const used = new Set(orders.map((o) => o.id));
    let id = generateOrderId();
    while (used.has(id)) {
      id = generateOrderId();
    }
    return id;
  });

  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('delivery');
  const [customer, setCustomer] = useState<CustomerProfile>({
    fullName: '',
    phone: '',
    email: '',
    area: '',
    address: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof CustomerProfile, string>>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const submittingRef = useRef(false);

  const isPickup = fulfillmentType === 'pickup';
  const checkoutSummary = calculateCartSummary(cart, promoCode, fulfillmentType);
  const effectiveDeliveryFee = checkoutSummary.deliveryFee;
  const effectiveTotal = checkoutSummary.total;

  const handleSelectFulfillment = (next: 'delivery' | 'pickup') => {
    setFulfillmentType(next);
    if (next === 'pickup') {
      setErrors((prev) => ({ ...prev, area: undefined, address: undefined }));
    }
  };

  const handleCopyNumber = async (value: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast(`${label} copied`);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      showToast('Could not copy automatically', 'info');
    }
  };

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
    if (!isPickup) {
      if (!customer.area.trim()) {
        next.area = 'Please select your delivery area.';
      }
      if (!customer.address.trim() || customer.address.trim().length < 8) {
        next.address = 'Please include house/flat number, street, and nearby landmark.';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const orderCustomer = useMemo<CustomerProfile>(
    () =>
      isPickup
        ? {
            ...customer,
            area: 'Self Pickup',
            address: 'Self Pickup (G. T Road, Okara)',
          }
        : { ...customer },
    [customer, isPickup]
  );

  const orderNotes = useMemo(
    () =>
      isPickup
        ? notes.trim()
          ? `Order Type: Self Pickup | ${notes.trim()}`
          : 'Order Type: Self Pickup'
        : notes,
    [isPickup, notes]
  );

  const isFormValid = useMemo(() => {
    if (!customer.fullName.trim() || customer.fullName.trim().length < 2) return false;
    if (customer.phone.replace(/\D/g, '').length < 10) return false;
    if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) return false;
    if (!isPickup) {
      if (!customer.area.trim()) return false;
      if (!customer.address.trim() || customer.address.trim().length < 8) return false;
    }
    return true;
  }, [customer, isPickup]);

  const whatsappUrl = useMemo(
    () =>
      buildWhatsAppUrl(
        createCartWhatsAppMessage(
          cart,
          promoCode,
          orderCustomer,
          notes,
          paymentMethod,
          orderNumber,
          !isShopOpen,
          fulfillmentType
        )
      ),
    [cart, promoCode, orderCustomer, notes, paymentMethod, orderNumber, isShopOpen, fulfillmentType]
  );

  const handleDirectWhatsAppOrder = () => {
    if (submittingRef.current) return;
    submittingRef.current = true;

    const snapshotCart = [...cart];
    const snapshotCustomer = { ...orderCustomer };
    const snapshotNotes = orderNotes;
    const snapshotSummary = { ...checkoutSummary };
    const snapshotPayment = paymentMethod;
    const snapshotPromo = promoCode;
    const snapshotFulfillment = fulfillmentType;
    const snapshotAdvance = !isShopOpen;
    const snapshotOrderId = orderNumber;

    // Save to Firestore without blocking the native <a href="https://wa.me/..."> tap.
    // Waiting on an async call before opening WhatsApp breaks the user gesture in
    // installed standalone PWAs on Android and iOS.
    void saveOrderToFirestore({
      id: snapshotOrderId,
      customer: snapshotCustomer,
      items: snapshotCart,
      products,
      subtotal: snapshotSummary.subtotal,
      discount: snapshotSummary.discount,
      promoCode: snapshotPromo,
      deliveryFee: snapshotSummary.deliveryFee,
      freeRaitaIncluded: snapshotSummary.freeRaitaIncluded,
      total: snapshotSummary.total,
      paymentMethod: snapshotPayment,
      notes: snapshotNotes,
      estimatedMinutes: snapshotFulfillment === 'pickup' ? 'Self Pickup' : '30-50 minutes',
      advanceBooking: snapshotAdvance,
    }).catch(() => {
      // Order is still delivered via WhatsApp and saved locally in order history
    });

    // Defer state update + navigation slightly so the browser completes launching WhatsApp first
    window.setTimeout(() => {
      setSavingOrder(true);
      placeOrder({
        id: snapshotOrderId,
        customer: snapshotCustomer,
        paymentMethod: snapshotPayment,
        notes: snapshotNotes,
        fulfillmentType: snapshotFulfillment,
      });
      navigate('/order-confirmation');
    }, 300);
  };

  const handleInvalidWhatsAppClick = () => {
    validate();
    showToast(
      isPickup
        ? 'Please fill in your name and phone number to continue.'
        : 'Please fill in your name, phone number, area, and address to continue.',
      'error'
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      showToast(
        isPickup
          ? 'Please fill in your name and phone number to continue.'
          : 'Please fill in your name, phone number, area, and address to continue.',
        'error'
      );
    }
  };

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

      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] mb-3">Checkout</h1>

      <div className="mb-7 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#0F172A]">
          <span>{SHOP_HOURS_TEXT}</span>
          {isShopOpen && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-xs font-bold whitespace-nowrap">
              {SHOP_OPEN_BADGE_TEXT}
            </span>
          )}
        </div>
        {!isShopOpen && (
          <div className="px-4 py-3 rounded-xl bg-[#FFF7ED] border border-[#FDBA74] text-[#9A3412] text-xs sm:text-sm font-semibold leading-snug">
            {ADVANCE_BOOKING_BANNER_TEXT}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} autoComplete="off" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" noValidate>
        {/* Left: Form */}
        <div className="lg:col-span-7 space-y-6">
          <section className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E6DFD3] space-y-4">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              {isPickup ? '1. Order Type & Pickup Details' : '1. Order Type & Delivery Details'}
            </h2>

            <div
              className="grid grid-cols-2 gap-3"
              role="radiogroup"
              aria-label="Order fulfillment option"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!isPickup}
                onClick={() => handleSelectFulfillment('delivery')}
                className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  !isPickup
                    ? 'border-[#EA580C] bg-[#FFF6EC] ring-1 ring-[#EA580C]'
                    : 'bg-[#FBF9F5] text-[#111827] border-[#E6DFD3] hover:border-[#CBD5E1]'
                }`}
              >
                <div
                  className={`p-2 rounded-lg shrink-0 ${
                    !isPickup
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-white text-[#475569] border border-[#E6DFD3]'
                  }`}
                >
                  <Truck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs sm:text-sm font-bold text-[#0F172A] leading-tight">
                    Home Delivery
                  </span>
                  <span className="block text-[11px] text-[#52525B] tabular-nums mt-0.5">
                    {cartSummary.deliveryFee === 0 ? 'Rs. 0' : formatPrice(cartSummary.deliveryFee)}
                  </span>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={isPickup}
                onClick={() => handleSelectFulfillment('pickup')}
                className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                  isPickup
                    ? 'border-[#EA580C] bg-[#FFF6EC] ring-1 ring-[#EA580C]'
                    : 'bg-[#FBF9F5] text-[#111827] border-[#E6DFD3] hover:border-[#CBD5E1]'
                }`}
              >
                <div
                  className={`p-2 rounded-lg shrink-0 ${
                    isPickup
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-white text-[#475569] border border-[#E6DFD3]'
                  }`}
                >
                  <Store className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs sm:text-sm font-bold text-[#0F172A] leading-tight">
                    Self Pickup
                  </span>
                  <span className="block text-[11px] text-[#15803D] font-semibold tabular-nums mt-0.5">
                    Rs. 0
                  </span>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  autoComplete="off"
                  value={customer.fullName}
                  onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                  placeholder="Enter your full name"
                  className={`w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border text-sm placeholder:text-[#9CA3AF] focus:outline-none ${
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
                  autoComplete="off"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  placeholder="03XX-XXXXXXX"
                  className={`w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border text-sm placeholder:text-[#9CA3AF] focus:outline-none ${
                    errors.phone ? 'border-[#C2271D]' : 'border-[#E6DFD3] focus:border-[#0F172A]'
                  }`}
                />
                {errors.phone && <p className="text-xs text-[#C2271D] mt-1">{errors.phone}</p>}
              </div>
            </div>

            <div className={`grid grid-cols-1 ${!isPickup ? 'sm:grid-cols-2' : ''} gap-4`}>
              <div>
                <label htmlFor="chk-email" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Email (optional)
                </label>
                <input
                  id="chk-email"
                  type="email"
                  autoComplete="off"
                  value={customer.email}
                  onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  placeholder="Enter your email (optional)"
                  className={`w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border text-sm placeholder:text-[#9CA3AF] focus:outline-none ${
                    errors.email ? 'border-[#C2271D]' : 'border-[#E6DFD3] focus:border-[#0F172A]'
                  }`}
                />
                {errors.email && <p className="text-xs text-[#C2271D] mt-1">{errors.email}</p>}
              </div>

              {!isPickup && (
                <div>
                  <label htmlFor="chk-area" className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Delivery Area *
                  </label>
                  <select
                    id="chk-area"
                    autoComplete="off"
                    value={customer.area}
                    onChange={(e) => setCustomer({ ...customer, area: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border text-sm focus:outline-none ${
                      customer.area ? 'text-[#111827]' : 'text-[#9CA3AF]'
                    } ${
                      errors.area ? 'border-[#C2271D]' : 'border-[#E6DFD3] focus:border-[#0F172A]'
                    }`}
                  >
                    <option value="">Select delivery area</option>
                    {DELIVERY_AREAS.map((area) => (
                      <option key={area} value={area} className="text-[#111827]">
                        {area}
                      </option>
                    ))}
                  </select>
                  {errors.area && <p className="text-xs text-[#C2271D] mt-1">{errors.area}</p>}
                </div>
              )}
            </div>

            {!isPickup && (
              <div>
                <label htmlFor="chk-address" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Complete Delivery Address *
                </label>
                <textarea
                  id="chk-address"
                  rows={3}
                  autoComplete="off"
                  value={customer.address}
                  onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                  placeholder="House, street, area..."
                  className={`w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border text-sm placeholder:text-[#9CA3AF] focus:outline-none resize-none ${
                    errors.address ? 'border-[#C2271D]' : 'border-[#E6DFD3] focus:border-[#0F172A]'
                  }`}
                />
                {errors.address && <p className="text-xs text-[#C2271D] mt-1">{errors.address}</p>}
              </div>
            )}

            <div>
              <label htmlFor="chk-notes" className="block text-xs font-semibold text-[#111827] mb-1.5">
                {isPickup ? 'Order Notes (optional)' : 'Delivery Notes (optional)'}
              </label>
              <input
                id="chk-notes"
                type="text"
                autoComplete="off"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={isPickup ? 'Any pickup instructions (optional)' : 'Any delivery instructions (optional)'}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] border border-[#E6DFD3] text-sm placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F172A]"
              />
            </div>
          </section>

          <section className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E6DFD3] space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">2. Payment Method</h2>
            <div className="grid grid-cols-2 gap-3">
              {PAYMENT_OPTIONS.map((option) => {
                const selected = paymentMethod === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPaymentMethod(option.id)}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-[#EA580C] bg-[#FFF6EC] ring-1 ring-[#EA580C]'
                        : 'bg-[#FBF9F5] text-[#111827] border-[#E6DFD3] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${selected ? 'bg-[#EA580C] text-white' : 'bg-white text-[#475569] border border-[#E6DFD3]'}`}>
                      {option.icon}
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-[#0F172A]">{option.label}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'cod' && (
              <p className="text-xs text-[#52525B] animate-fade-rise">
                Pay in cash when your order arrives.
              </p>
            )}

            {paymentMethod === 'jazzcash' && (
              <div className="p-4 rounded-xl bg-[#FFF6EC] border border-[#FED7AA] text-xs text-[#7C2D12] space-y-1.5 animate-fade-rise">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p>
                    JazzCash Till ID: <strong className="tabular-nums">{JAZZCASH_NUMBER}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyNumber(JAZZCASH_NUMBER, 'jazzcash', 'JazzCash Till ID')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#FED7AA] hover:border-[#EA580C] text-[11px] font-semibold text-[#9A3412] transition-colors cursor-pointer shrink-0"
                  >
                    {copiedKey === 'jazzcash' ? (
                      <>
                        <Check className="w-3 h-3 text-[#15803D]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <p>Account Title: <strong>{JAZZCASH_TITLE}</strong></p>
                <p className="pt-1 text-[#9A3412] font-medium">Please send the payment screenshot on WhatsApp after payment.</p>
              </div>
            )}

            {paymentMethod === 'easypaisa' && (
              <div className="p-4 rounded-xl bg-[#FFF6EC] border border-[#FED7AA] text-xs text-[#7C2D12] space-y-1.5 animate-fade-rise">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p>
                    EasyPaisa Number: <strong className="tabular-nums">{EASYPAISA_NUMBER}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyNumber(EASYPAISA_NUMBER, 'easypaisa', 'EasyPaisa number')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#FED7AA] hover:border-[#EA580C] text-[11px] font-semibold text-[#9A3412] transition-colors cursor-pointer shrink-0"
                  >
                    {copiedKey === 'easypaisa' ? (
                      <>
                        <Check className="w-3 h-3 text-[#15803D]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <p>Account Title: <strong>{EASYPAISA_TITLE}</strong></p>
                <p className="pt-1 text-[#9A3412] font-medium">Please send the payment screenshot on WhatsApp after payment.</p>
              </div>
            )}

            {paymentMethod === 'bank' && (
              <div className="p-4 rounded-xl bg-[#FFF6EC] border border-[#FED7AA] text-xs text-[#7C2D12] space-y-1.5 animate-fade-rise">
                <p className="font-bold">Bank Transfer Details:</p>
                <p>Bank Name: <strong>Meezan Bank</strong></p>
                <p>Account Title: <strong>Chaska Bites Okara</strong></p>
                <p>IBAN: <strong>PK36MEZN0000001234567890</strong></p>
                <p className="pt-1 text-[#9A3412] font-medium">Please send the payment screenshot on WhatsApp after transfer.</p>
              </div>
            )}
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
                      {item.quantity}x {formatCartItemName(product.name, item.selectedWeight, product.cartDisplayName)}
                    </p>
                    <p className="text-xs text-[#52525B]">
                      {item.selectedWeight && `${formatOptionPrefix(item.selectedWeight)}: ${item.selectedWeight.label} · `}
                      {item.spiceLevel}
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
            {!isPickup &&
              (cartSummary.amountToFreeDelivery > 0 ? (
                <p className="text-xs text-[#52525B] bg-[#F3EFE8] rounded-lg px-3 py-2 mb-2">
                  Add <strong className="text-[#0F172A] tabular-nums">{formatPrice(cartSummary.amountToFreeDelivery)}</strong> more for FREE delivery
                </p>
              ) : (
                <p className="text-xs text-[#15803D] font-bold bg-[#DCFCE7]/70 rounded-lg px-3 py-2 mb-2">
                  FREE Delivery
                </p>
              ))}
            <div className="flex justify-between text-[#52525B]">
              <span>Subtotal</span>
              <span className="tabular-nums text-[#111827] font-medium">{formatPrice(checkoutSummary.subtotal)}</span>
            </div>
            {checkoutSummary.promoDiscount > 0 && (
              <div className="flex justify-between text-[#15803D]">
                <span>Discount</span>
                <span className="tabular-nums font-medium">-{formatPrice(checkoutSummary.promoDiscount)}</span>
              </div>
            )}
            {isPickup && (
              <div className="flex justify-between text-[#15803D]">
                <span>Take Away Discount (Ready To Eat -5%)</span>
                <span className="tabular-nums font-semibold">
                  {checkoutSummary.takeAwayDiscount > 0
                    ? `-${formatPrice(checkoutSummary.takeAwayDiscount)}`
                    : formatPrice(0)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#52525B]">
              <span>Delivery Charges{isPickup ? ' (Self Pickup)' : ''}</span>
              <span
                className={`tabular-nums font-medium ${
                  effectiveDeliveryFee === 0 ? 'text-[#15803D] font-semibold' : 'text-[#111827]'
                }`}
              >
                {formatPrice(effectiveDeliveryFee)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-[#F3EFE8] flex justify-between text-lg font-bold text-[#0F172A]">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatPrice(effectiveTotal)}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            {isFormValid && !savingOrder ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleDirectWhatsAppOrder}
                className="w-full py-4 px-6 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] active:bg-[#166534] text-white text-base sm:text-lg font-extrabold flex items-center justify-center gap-3 shadow-lg shadow-[#16A34A]/25 transition-all cursor-pointer"
              >
                <MessageCircle className="w-6 h-6 shrink-0" />
                <span dir="rtl">واٹس ایپ پر آرڈر بھیجیں</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleInvalidWhatsAppClick}
                disabled={savingOrder}
                className="w-full py-4 px-6 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] active:bg-[#166534] text-white text-base sm:text-lg font-extrabold flex items-center justify-center gap-3 shadow-lg shadow-[#16A34A]/25 transition-all cursor-pointer disabled:opacity-75 disabled:cursor-wait"
              >
                <MessageCircle className="w-6 h-6 shrink-0" />
                {savingOrder ? (
                  'Saving Order...'
                ) : (
                  <span dir="rtl">واٹس ایپ پر آرڈر بھیجیں</span>
                )}
              </button>
            )}
          </div>

          <div className="text-center space-y-0.5">
            <p className="text-xs font-semibold text-[#0F172A]">
              {ESTIMATED_DELIVERY_TEXT}
            </p>
            <p className="text-[11px] text-[#71717A]">
              {ESTIMATED_DELIVERY_NOTE}
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
};
