import React, { useState } from 'react';
import {
  ArrowRight,
  Clock,
  Headphones,
  Leaf,
  ShieldCheck,
  Star,
  Truck,
  Instagram,
  Facebook,
} from 'lucide-react';
import { STORE_CONFIG } from '../data/storeConfig';
import { CategoryId } from '../types';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SmartImage } from '../components/SmartImage';
import {
  ADVANCE_BOOKING_BANNER_TEXT,
  SHOP_HOURS_TEXT,
  SHOP_OPEN_BADGE_TEXT,
  useIsShopOpen,
} from '../utils/shopHours';

const DEFAULT_CATEGORY_THEME = {
  frameBg: 'from-[#FB923C] via-[#FDBA74] to-[#FEF3C7]',
  arrowBg: 'bg-[#EA580C]',
  arrowHover: 'group-hover:bg-[#DC2626]',
  ringColor: 'border-[#FDE8C8]',
};

const CATEGORY_THEMES: Record<
  string,
  { frameBg: string; arrowBg: string; arrowHover: string; ringColor: string }
> = {
  'ready-to-eat': {
    frameBg: 'from-[#F87171] via-[#FCA5A5] to-[#FEE2E2]',
    arrowBg: 'bg-[#F97316]',
    arrowHover: 'group-hover:bg-[#EA580C]',
    ringColor: 'border-[#FDE2E2]',
  },
  'ready-to-cook': {
    frameBg: 'from-[#F97316] via-[#FDBA74] to-[#FEF3C7]',
    arrowBg: 'bg-[#F59E0B]',
    arrowHover: 'group-hover:bg-[#D97706]',
    ringColor: 'border-[#FDE8C8]',
  },
  bakery: {
    frameBg: 'from-[#FDE047] via-[#FDE68A] to-[#FEF9C3]',
    arrowBg: 'bg-[#D97706]',
    arrowHover: 'group-hover:bg-[#B45309]',
    ringColor: 'border-[#F5E9C4]',
  },
  grocery: {
    frameBg: 'from-[#16A34A] via-[#4ADE80] to-[#DCFCE7]',
    arrowBg: 'bg-[#16A34A]',
    arrowHover: 'group-hover:bg-[#15803D]',
    ringColor: 'border-[#D4F3DF]',
  },
};

const READY_TO_EAT_SHOWCASE_IDS = [
  'classic-zinger-burger',
  'chicken-biryani',
  'chicken-seekh-kebab',
  'chicken-karahi',
];

export const HomePage: React.FC = () => {
  const { navigate, products, categories } = useStore();
  const [activeTab, setActiveTab] = useState<'all' | CategoryId>('all');
  const isShopOpen = useIsShopOpen();

  const visibleProducts = (() => {
    if (activeTab === 'all') {
      return products.filter((p) => p.isFlagship);
    }
    if (activeTab === 'ready-to-eat') {
      return READY_TO_EAT_SHOWCASE_IDS.map((id) => products.find((p) => p.id === id)).filter(
        (p): p is NonNullable<typeof p> => Boolean(p)
      );
    }
    return products.filter((p) => p.category === activeTab).slice(0, 4);
  })();

  const scrollToMenu = () => {
    const el = document.getElementById('home-menu');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/menu');
    }
  };

  return (
    <div className="w-full bg-[#FFFDF9]">
      {/* Top Take Away Discount Banner */}
      <div className="w-full bg-gradient-to-r from-[#DC2626] via-[#EA580C] to-[#DC2626] border-b-4 border-[#FACC15] px-4 py-4 sm:py-5 text-center shadow-md">
        <p className="font-sans text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white drop-shadow-sm">
          5% Discount on Take Away
        </p>
      </div>

      {/* 1. FULL-WIDTH TOP HERO BANNER + INTRO STACK */}
      <section className="w-full bg-gradient-to-br from-[#FFFDF8] via-[#FFF7EE] to-[#FFF3E4] border-b border-[#F2E9DD]">
        <h1 className="sr-only">
          Chaska Bites Okara | Fast Food, Biryani, BBQ &amp; Burgers
        </h1>

        {/* Full-width uncropped banner image at natural height */}
        <div className="w-full bg-[#120D0A]">
          <img
            src="/assets/hero-banner.webp"
            alt="Chaska Bites — Biryani, BBQ seekh kebabs, crispy zinger burger, fries, nuggets, cake and biscuits"
            loading="eager"
            decoding="async"
            className="w-full h-auto block"
          />
        </div>

        {/* Exact left-aligned stack below the banner */}
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9 pb-4 sm:pb-5 flex flex-col items-start">
          {/* Badge + Order Now row */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 mb-5">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#ECFDF5] border border-[#BBF7D0] text-[#15803D] text-[11px] sm:text-xs font-bold whitespace-nowrap shadow-2xs">
              <Leaf className="w-3.5 h-3.5 fill-[#16A34A]/20 shrink-0" />
              Fresh, Hot, Delivered Fast
            </div>

            <button
              type="button"
              onClick={scrollToMenu}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-5 sm:px-8 py-2.5 sm:py-3.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] active:scale-[0.98] text-white text-xs sm:text-base font-bold whitespace-nowrap shadow-[0_14px_32px_-8px_rgba(220,38,38,0.65)] transition-all hover:-translate-y-0.5 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] focus-visible:ring-offset-2"
            >
              Order Now
              <ArrowRight className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Shop Timing & Open / Advance Booking Status */}
          <div className="w-full mb-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#0F172A]">
              <span>{SHOP_HOURS_TEXT}</span>
              {isShopOpen && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-xs font-bold whitespace-nowrap">
                  {SHOP_OPEN_BADGE_TEXT}
                </span>
              )}
            </div>
            {!isShopOpen && (
              <div className="w-full max-w-2xl px-3.5 py-2.5 rounded-xl bg-[#FFF7ED] border border-[#FDBA74] text-[#9A3412] text-xs sm:text-sm font-semibold leading-snug">
                {ADVANCE_BOOKING_BANNER_TEXT}
              </div>
            )}
          </div>

          {/* Description */}
          <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed max-w-2xl mb-6">
            Your everyday food and kitchen store. From crispy snacks to refreshing drinks, we bring taste and quality to your doorstep in Okara.
          </p>

          {/* Three Trust Badges in ONE row */}
          <div className="w-full grid grid-cols-3 gap-2 sm:flex sm:flex-nowrap sm:items-center sm:gap-8">
            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-2.5 min-w-0">
              <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#FEE2E2] text-[#EA580C] flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <div className="leading-tight min-w-0">
                <p className="text-[11px] sm:text-xs font-bold text-[#0F172A]">Fast Delivery</p>
                <p className="text-[10px] sm:text-[11px] text-[#64748B] tabular-nums">
                  {STORE_CONFIG.delivery.estimatedWindow}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-2.5 min-w-0">
              <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
                <Leaf className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <div className="leading-tight min-w-0">
                <p className="text-[11px] sm:text-xs font-bold text-[#0F172A]">100% Fresh</p>
                <p className="text-[10px] sm:text-[11px] text-[#64748B]">Quality Guaranteed</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-2.5 min-w-0">
              <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#FEF9C3] text-[#EAB308] flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-[#F59E0B] text-[#F59E0B]" />
              </span>
              <div className="leading-tight min-w-0">
                <p className="text-[11px] sm:text-xs font-bold text-[#0F172A] tabular-nums">4.9 Rating</p>
                <p className="text-[10px] sm:text-[11px] text-[#64748B]">2k+ Happy Customers</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FOUR MAIN CATEGORIES */}
      <section id="home-menu" className="scroll-mt-20 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <h2 className="font-sans text-2xl sm:text-[2rem] font-extrabold text-[#0F172A] tracking-tight">
              Shop by Category
            </h2>
            <p className="text-sm text-[#64748B] mt-0.5">
              Ready to Eat, Frozen Ready to Cook, Fresh Bakery &amp; Daily Grocery.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#DC2626] hover:text-[#B91C1C] transition-colors self-start sm:self-auto cursor-pointer whitespace-nowrap"
          >
            View All Categories
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((category) => {
            const theme = CATEGORY_THEMES[category.slug] || DEFAULT_CATEGORY_THEME;
            if (category.comingSoon) {
              return (
                <div
                  key={category.slug}
                  aria-disabled="true"
                  className={`flex flex-col text-left bg-white rounded-2xl overflow-hidden border ${theme.ringColor} shadow-[0_10px_28px_-16px_rgba(15,23,42,0.12)] cursor-not-allowed select-none`}
                >
                  <div className={`relative aspect-[16/10] w-full p-2.5 bg-gradient-to-br ${theme.frameBg}`}>
                    <div className="relative w-full h-full rounded-xl overflow-hidden shadow-sm">
                      <SmartImage
                        src={category.image}
                        alt={`${category.name} — Coming Soon`}
                        className="w-full h-full object-cover grayscale-[40%] opacity-75"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/35 to-[#0F172A]/15 flex items-center justify-center p-2 pb-9">
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0F172A] text-[#FACC15] text-xs font-extrabold tracking-wide shadow-md border border-white/15">
                          <Clock className="w-3.5 h-3.5" />
                          Coming Soon
                        </span>
                      </div>
                      <h3 className="absolute bottom-2.5 left-3 right-3 font-sans text-lg sm:text-xl font-extrabold text-white leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] truncate">
                        {category.name}
                      </h3>
                    </div>
                  </div>

                  <div className="px-4 py-3.5 flex items-center justify-between gap-3 w-full bg-white">
                    <div className="min-w-0">
                      <p className="text-xs text-[#94A3B8] truncate">
                        {category.tagline}
                      </p>
                      <p className="text-[11px] font-bold text-[#B45309] mt-0.5">
                        Coming Soon
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 rounded-full bg-[#F1F5F9] text-[#94A3B8] flex items-center justify-center shrink-0"
                    >
                      <Clock className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              );
            }
            return (
              <button
                key={category.slug}
                type="button"
                onClick={() => navigate(`/${category.slug}`)}
                className={`group flex flex-col text-left bg-white rounded-2xl overflow-hidden border ${theme.ringColor} shadow-[0_10px_28px_-16px_rgba(15,23,42,0.16)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_36px_-14px_rgba(15,23,42,0.22)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]`}
              >
                <div className={`relative aspect-[16/10] w-full p-2.5 bg-gradient-to-br ${theme.frameBg}`}>
                  <div className="relative w-full h-full rounded-xl overflow-hidden shadow-sm">
                    <SmartImage
                      src={category.image}
                      alt={`${category.name} — ${category.tagline}`}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/25 to-transparent pointer-events-none" />
                    <h3 className="absolute bottom-2.5 left-3 right-3 font-sans text-lg sm:text-xl font-extrabold text-white leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] truncate">
                      {category.name}
                    </h3>
                  </div>
                </div>

                <div className="px-4 py-3.5 flex items-center justify-between gap-3 w-full bg-white">
                  <div className="min-w-0">
                    <p className="text-xs text-[#64748B] truncate">
                      {category.tagline}
                    </p>
                    <p className="text-[11px] font-semibold text-[#94A3B8] tabular-nums mt-0.5">
                      {category.itemCount} items
                    </p>
                  </div>
                  <span
                    className={`w-9 h-9 rounded-full ${theme.arrowBg} ${theme.arrowHover} text-white flex items-center justify-center shrink-0 transition-colors shadow-xs`}
                  >
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. POPULAR ITEMS WITH INTERACTIVE CATEGORY TABS */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-sans text-2xl sm:text-[2rem] font-extrabold text-[#0F172A] tracking-tight">
              Our Most Loved Picks
            </h2>
            <p className="text-sm text-[#64748B] mt-0.5">
              Top picks across hot meals, frozen foods, bakery treats &amp; daily grocery.
            </p>
          </div>

          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0"
            role="tablist"
            aria-label="Filter popular items by category"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'all'}
              onClick={() => setActiveTab('all')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'bg-white border border-[#E2E8F0] text-[#334155] hover:border-[#0F172A]'
              }`}
            >
              All
            </button>
            {categories
              .filter((cat) => !cat.comingSoon)
              .map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === cat.slug}
                  onClick={() => setActiveTab(cat.slug)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeTab === cat.slug
                      ? 'bg-[#0F172A] text-white shadow-xs'
                      : 'bg-white border border-[#E2E8F0] text-[#334155] hover:border-[#0F172A]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
          </div>
        </div>

        {visibleProducts.length === 0 ? (
          <div className="py-12 text-center bg-white rounded-2xl border border-[#EFE7DC]">
            <p className="text-sm font-semibold text-[#64748B]">
              No products in {categories.find((c) => c.slug === activeTab)?.name ?? 'this category'} yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {activeTab !== 'all' && (
          <div className="mt-6 text-right">
            <button
              type="button"
              onClick={() => navigate(`/${activeTab}`)}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#EA580C] hover:text-[#DC2626] cursor-pointer transition-colors"
            >
              View all {categories.find((c) => c.slug === activeTab)?.name} items
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>

      {/* 4. WIDE GREEN-TO-NAVY PROMOTIONAL BANNER */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#15803D] via-[#047857] to-[#0F172A] min-h-[250px] lg:min-h-[270px] flex items-center shadow-[0_24px_54px_-22px_rgba(15,23,42,0.4)]">
          <SmartImage
            src={STORE_CONFIG.heroImages.promoBanner}
            alt="Sizzling chicken karahi with chilled mint raita and garlic naan"
            className="hidden sm:block absolute right-0 inset-y-0 w-3/5 h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#15803D] via-[#047857]/92 to-[#0F172A]/55" />

          <div className="relative z-10 w-full p-7 sm:p-10 lg:px-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <span className="inline-block px-3 py-1 rounded-full bg-[#FACC15] text-[#0F172A] text-[11px] font-extrabold tracking-wide mb-3">
                LIMITED TIME OFFER
              </span>

              <h2 className="font-sans text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight mb-2">
                Buy 1 Karahi, Get{' '}
                <span className="font-display italic text-[#FACC15]">Raita FREE!</span>
              </h2>

              <p className="text-xs sm:text-sm text-emerald-50/95 mb-5">
                Use code:{' '}
                <strong className="text-white font-extrabold tracking-wide">{STORE_CONFIG.promoOffer.code}</strong>{' '}
                on WhatsApp at checkout. Available in Ready to Eat!
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/karahi')}
                  className="text-xs sm:text-sm font-semibold text-white/95 hover:text-[#FACC15] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  View Karahi Dishes
                </button>
              </div>
            </div>

            <div className="hidden md:flex flex-col items-center justify-center w-28 h-28 rounded-full bg-[#0F172A]/85 backdrop-blur-sm border-2 border-white/25 text-center shrink-0 shadow-xl">
              <span className="text-2xl font-extrabold text-[#FACC15] leading-none tabular-nums">10%</span>
              <span className="text-xs font-extrabold text-white leading-tight">OFF</span>
              <span className="text-[10px] text-slate-200 mt-1">Code SPICE10</span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BOTTOM TRUST & SOCIAL STRIP */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 items-center py-6 px-4 sm:px-6 rounded-2xl bg-white border border-[#EFE7DC]">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#FEE2E2] text-[#EA580C] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </span>
            <div className="leading-tight">
              <p className="text-xs sm:text-sm font-bold text-[#0F172A]">Fast Delivery</p>
              <p className="text-[11px] text-[#64748B]">Hot &amp; on time</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
              <Leaf className="w-5 h-5" />
            </span>
            <div className="leading-tight">
              <p className="text-xs sm:text-sm font-bold text-[#0F172A]">Fresh Quality</p>
              <p className="text-[11px] text-[#64748B]">No compromises</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#FEF9C3] text-[#CA8A04] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div className="leading-tight">
              <p className="text-xs sm:text-sm font-bold text-[#0F172A]">Secure Payment</p>
              <p className="text-[11px] text-[#64748B]">COD &amp; easy wallets</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </span>
            <div className="leading-tight">
              <p className="text-xs sm:text-sm font-bold text-[#0F172A]">WhatsApp Support</p>
              <p className="text-[11px] text-[#64748B]">We&apos;re here to help</p>
            </div>
          </div>

          <div className="col-span-2 lg:col-span-1 flex items-center lg:justify-end gap-2.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#EFE7DC]">
            <button
              type="button"
              onClick={() => navigate('/contact')}
              aria-label="Contact us"
              className="w-9 h-9 rounded-full bg-[#F8F5F0] hover:bg-[#EA580C] text-[#0F172A] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Instagram className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/about')}
              aria-label="About Chaska Bites"
              className="w-9 h-9 rounded-full bg-[#F8F5F0] hover:bg-[#0F172A] text-[#0F172A] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Facebook className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
