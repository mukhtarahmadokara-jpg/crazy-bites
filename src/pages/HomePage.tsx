import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Headphones,
  Instagram,
  Leaf,
  MessageCircle,
  Play,
  ShieldCheck,
  Star,
  Truck,
  Facebook,
} from 'lucide-react';
import { STORE_CONFIG } from '../data/storeConfig';
import { CategorySlug } from '../types';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SmartImage } from '../components/SmartImage';
import { formatPrice } from '../utils/format';
import { buildWhatsAppUrl, createGeneralWhatsAppMessage } from '../utils/whatsapp';

const CATEGORY_THEMES: Record<
  CategorySlug,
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
  const [activeTab, setActiveTab] = useState<'all' | CategorySlug>('all');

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

  const waGeneral = buildWhatsAppUrl(createGeneralWhatsAppMessage());
  const waPromo = buildWhatsAppUrl(
    `Hello *${STORE_CONFIG.brandName}*! I would like to order Chicken Karahi with the *Buy 1 Karahi, Get Raita FREE* offer (Code: ${STORE_CONFIG.promoOffer.code}).`
  );

  return (
    <div className="w-full bg-[#FFFDF9]">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFFDF8] via-[#FFF7EE] to-[#FFF3E4] border-b border-[#F2E9DD]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-16 w-72 h-72 rounded-full bg-[#DCFCE7]/60 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/3 -top-20 w-80 h-80 rounded-full bg-[#FFEDD5]/70 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 w-[440px] h-[440px] rounded-full bg-[#FED7AA]/45 blur-3xl"
        />
        <span aria-hidden="true" className="hidden md:block absolute left-[43%] top-12 w-3 h-3 rounded-full bg-[#F97316]" />
        <span aria-hidden="true" className="hidden md:block absolute left-[6%] bottom-16 w-3 h-3 rounded-full bg-[#DC2626]" />
        <span aria-hidden="true" className="hidden md:block absolute left-[48%] bottom-10 w-2.5 h-2.5 rounded-full bg-[#16A34A]" />

        <div className="relative w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 relative z-10 animate-fade-rise flex flex-col justify-center px-4 sm:px-6 lg:pl-[max(3rem,calc((100vw-1380px)/2))] lg:pr-6 py-8 sm:py-10 lg:py-12">
              <div className="inline-flex items-center self-start gap-2 px-3.5 py-1.5 rounded-full bg-[#ECFDF5] border border-[#BBF7D0] text-[#15803D] text-xs font-bold mb-4 shadow-2xs">
                <Leaf className="w-3.5 h-3.5 fill-[#16A34A]/20" />
                Fresh · Hot · Delivered Fast
              </div>

              <h1 className="mb-4">
                <span className="inline-flex items-baseline flex-nowrap whitespace-nowrap font-script font-normal text-[clamp(3.15rem,5.9vw,5.85rem)] leading-[1.06] tracking-[0.01em] pr-2 pb-1">
                  <span className="relative inline-block">
                    <span className="inline-block hero-script-navy pr-2">
                      {STORE_CONFIG.brandName.split(' ')[0]}
                    </span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 220 26"
                      fill="none"
                      className="pointer-events-none absolute left-0 -bottom-1.5 w-[96%] h-4 sm:h-5 overflow-visible"
                    >
                      <defs>
                        <linearGradient id="chaskaSwoosh" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#0F172A" />
                          <stop offset="48%" stopColor="#EA580C" />
                          <stop offset="100%" stopColor="#F59E0B" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M6 15 C 62 24, 148 22, 212 8"
                        stroke="url(#chaskaSwoosh)"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      <path
                        d="M16 19 C 76 26, 150 23, 204 12"
                        stroke="#FDE68A"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        opacity="0.7"
                      />
                    </svg>
                  </span>
                  <span className="inline-block hero-script-red pr-1.5 ml-1.5 sm:ml-2">
                    {STORE_CONFIG.brandName.split(' ').slice(1).join(' ')}
                  </span>
                  <span className="inline-block text-[#0F172A] drop-shadow-[0_2px_2px_rgba(15,23,42,0.2)]">
                    .
                  </span>
                </span>
                <span className="block font-sans font-extrabold text-[clamp(1.6rem,2.3vw,2.25rem)] leading-[1.08] tracking-tight text-[#0F172A] mt-3 text-balance">
                  Right to Your Door.
                </span>
              </h1>

              <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed max-w-md mb-6">
                Your everyday food &amp; kitchen store — shop <strong className="text-[#0F172A] font-semibold">Ready to Eat</strong> hot meals, frozen <strong className="text-[#0F172A] font-semibold">Ready to Cook</strong> packs, fresh <strong className="text-[#0F172A] font-semibold">Bakery Items</strong> &amp; daily <strong className="text-[#0F172A] font-semibold">Grocery</strong> essentials in one order.
              </p>

              {/* Hero CTAs */}
              <div className="flex flex-col sm:flex-row lg:flex-wrap items-stretch sm:items-center gap-3 mb-7">
                <a
                  href={waGeneral}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] hover:from-[#15803D] hover:to-[#16A34A] text-white text-sm font-bold whitespace-nowrap shadow-[0_12px_26px_-10px_rgba(22,163,74,0.65)] transition-all"
                >
                  <MessageCircle className="w-[18px] h-[18px]" />
                  Order on WhatsApp
                  <ArrowRight className="w-4 h-4" />
                </a>

                <button
                  type="button"
                  onClick={() => navigate('/menu')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white hover:bg-[#FFF6EC] text-[#0F172A] border border-[#CBD5E1] text-sm font-bold whitespace-nowrap transition-colors cursor-pointer shadow-2xs"
                >
                  <span className="w-5 h-5 rounded-full border border-[#0F172A]/40 flex items-center justify-center">
                    <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                  </span>
                  Explore Catalog
                </button>
              </div>

              {/* Three Trust Badges */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-full bg-[#FEE2E2] text-[#EA580C] flex items-center justify-center shrink-0">
                    <Truck className="w-5 h-5" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-[#0F172A]">Fast Delivery</p>
                    <p className="text-[11px] text-[#64748B] tabular-nums">{STORE_CONFIG.delivery.estimatedWindow}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
                    <Leaf className="w-5 h-5" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-[#0F172A]">100% Fresh</p>
                    <p className="text-[11px] text-[#64748B]">Quality Guaranteed</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-full bg-[#FEF9C3] text-[#EAB308] flex items-center justify-center shrink-0">
                    <Star className="w-5 h-5 fill-[#F59E0B] text-[#F59E0B]" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-[#0F172A] tabular-nums">4.9 Rating</p>
                    <p className="text-[11px] text-[#64748B]">2k+ Happy Customers</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Visual Column — Seamless Warm Cream Hero Combo with Cold Drink */}
            <div className="lg:col-span-7 relative flex items-center justify-center min-h-[340px] sm:min-h-[460px] lg:min-h-[590px] xl:min-h-[640px] bg-[#FFF7EE]/40">
              <div className="group relative w-full h-full overflow-hidden hero-wide-mask bg-[#FFF7EE]">
                <SmartImage
                  src={STORE_CONFIG.heroImages.feast}
                  alt="Juicy cheeseburger, crispy french fries, chilled cola cold drink, and smoky seekh kebabs on a wooden board"
                  loading="eager"
                  className="w-full h-full object-cover object-[50%_54%] scale-[1.02] transition-transform duration-500 group-hover:scale-[1.05]"
                />
              </div>

              {/* Top-right sleek glassmorphic badge */}
              <div className="hidden sm:flex items-center gap-2.5 absolute top-5 right-5 lg:top-6 lg:right-6 px-4 py-2.5 rounded-2xl bg-white/92 backdrop-blur-md border border-[#EFE7DC] shadow-[0_14px_34px_-10px_rgba(15,23,42,0.18)]">
                <span className="w-8 h-8 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <div className="leading-tight">
                  <p className="text-xs font-bold text-[#0F172A]">4 Complete Categories</p>
                  <p className="text-[11px] text-[#64748B]">Meals · Frozen · Bakery · Grocery</p>
                </div>
              </div>

              {/* Bottom-left sleek glassmorphic badge */}
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="hidden sm:flex items-center gap-3 absolute bottom-5 left-5 lg:bottom-6 lg:left-8 px-4 py-3 rounded-2xl bg-white/92 backdrop-blur-md border border-[#EFE7DC] shadow-[0_18px_38px_-12px_rgba(15,23,42,0.2)] hover:-translate-y-0.5 transition-transform cursor-pointer text-left"
              >
                <span className="w-10 h-10 rounded-xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" />
                </span>
                <div className="leading-tight">
                  <p className="text-xs font-extrabold text-[#0F172A]">Free Delivery</p>
                  <p className="text-[11px] text-[#64748B] tabular-nums">
                    On orders over {formatPrice(STORE_CONFIG.delivery.freeThreshold)}
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FOUR MAIN CATEGORIES */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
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
            const theme = CATEGORY_THEMES[category.slug];
            return (
              <button
                key={category.slug}
                type="button"
                onClick={() => navigate(`/${category.slug}`)}
                className={`group flex flex-col text-left bg-white rounded-2xl overflow-hidden border ${theme.ringColor} shadow-[0_10px_28px_-16px_rgba(15,23,42,0.16)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_36px_-14px_rgba(15,23,42,0.22)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]`}
              >
                <div className={`relative aspect-[16/10] w-full p-2.5 bg-gradient-to-br ${theme.frameBg}`}>
                  <div className="w-full h-full rounded-xl overflow-hidden shadow-sm">
                    <SmartImage
                      src={category.image}
                      alt={`${category.name} — ${category.tagline}`}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                </div>

                <div className="px-4 py-3.5 flex items-center justify-between gap-3 w-full bg-white">
                  <div className="min-w-0">
                    <h3 className="font-sans text-base font-extrabold text-[#0F172A] truncate">
                      {category.name}
                    </h3>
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
            {categories.map((cat) => (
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
                <a
                  href={waPromo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#FFF6EC] text-[#15803D] text-xs sm:text-sm font-bold shadow-md transition-colors whitespace-nowrap"
                >
                  Order on WhatsApp
                  <ArrowRight className="w-4 h-4" />
                </a>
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
            <a
              href={waGeneral}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Order via WhatsApp"
              className="w-9 h-9 rounded-full bg-[#F8F5F0] hover:bg-[#16A34A] text-[#0F172A] hover:text-white flex items-center justify-center transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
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
