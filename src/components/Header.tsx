import React from 'react';
import {
  Search,
  Heart,
  ShoppingCart,
  User,
  Menu,
  X,
  MessageCircle,
  Phone,
  ArrowRight,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, createCartWhatsAppMessage, createGeneralWhatsAppMessage } from '../utils/whatsapp';
import { STORE_CONFIG } from '../data/storeConfig';
import { isCategoryComingSoon } from '../utils/availability';

const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Menu', path: '/menu' },
  { label: 'Ready to Eat', path: '/ready-to-eat' },
  { label: 'Ready to Cook', path: '/ready-to-cook' },
  { label: 'Bakery', path: '/bakery' },
  ...(!isCategoryComingSoon('grocery') ? [{ label: 'Grocery', path: '/grocery' }] : []),
  { label: 'About Us', path: '/about' },
];

export const Header: React.FC = () => {
  const {
    currentPath,
    navigate,
    cart,
    cartCount,
    promoCode,
    wishlist,
    setSearchOpen,
    setCartDrawerOpen,
    setAccountDrawerOpen,
    isMobileMenuOpen,
    setMobileMenuOpen,
  } = useStore();

  const waHref = buildWhatsAppUrl(
    cart.length > 0
      ? createCartWhatsAppMessage(cart, promoCode)
      : createGeneralWhatsAppMessage()
  );

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#EFE7DC] shadow-[0_2px_16px_-8px_rgba(15,23,42,0.08)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-[74px] flex items-center justify-between gap-4">
        {/* Zone 1: Brand Logo */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] rounded-lg"
          aria-label="Chaska Bites Home"
        >
          <BrandLogo />
        </a>

        {/* Zone 2: Primary Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-7" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = currentPath === item.path;
            return (
              <a
                key={item.path}
                href={`#${item.path}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.path);
                }}
                className={`relative py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-[#EA580C]'
                    : 'text-[#1E293B] hover:text-[#EA580C]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[2.5px] bg-gradient-to-r from-[#DC2626] to-[#F59E0B] rounded-full" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Icons + Rounded Green WhatsApp CTA */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search menu"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center bg-[#F8F5F0] hover:bg-[#FFF1E5] text-[#0F172A] transition-colors cursor-pointer"
          >
            <Search className="w-[17px] h-[17px]" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/wishlist')}
            aria-label={`Saved favorites (${wishlist.length})`}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center hover:bg-[#FFF1E5] text-[#0F172A] transition-colors cursor-pointer"
          >
            <Heart className={`w-[18px] h-[18px] ${wishlist.length > 0 ? 'text-[#DC2626] fill-[#DC2626]' : ''}`} />
            {wishlist.length > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {wishlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Shopping cart (${cartCount} items)`}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center hover:bg-[#FFF1E5] text-[#0F172A] transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-[18px] h-[18px]" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white">
                {cartCount}
              </span>
            )}
          </button>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 ml-1.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] hover:from-[#15803D] hover:to-[#16A34A] text-white text-xs font-semibold whitespace-nowrap shrink-0 shadow-[0_6px_16px_-6px_rgba(22,163,74,0.55)] transition-all"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            Order on WhatsApp
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </a>

          <button
            type="button"
            onClick={() => setAccountDrawerOpen(true)}
            aria-label="Customer account"
            className="hidden sm:flex ml-1 w-9 h-9 rounded-full items-center justify-center bg-[#F3EFE8] hover:bg-[#E7E0D5] text-[#334155] border border-[#E5DEC9] transition-colors cursor-pointer"
          >
            <User className="w-[17px] h-[17px]" />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={isMobileMenuOpen}
            className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#0F172A] hover:bg-[#FFF1E5] transition-colors cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-[#EFE7DC] px-4 pt-3 pb-6 animate-fade-rise">
          <nav className="flex flex-col space-y-1" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => {
              const active = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={`#${item.path}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.path);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-base font-semibold transition-colors ${
                    active
                      ? 'bg-[#FFF1E5] text-[#EA580C]'
                      : 'text-[#0F172A] hover:bg-[#F8F5F0]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <a
              href="#/contact"
              onClick={(e) => {
                e.preventDefault();
                navigate('/contact');
              }}
              className={`px-3.5 py-2.5 rounded-xl text-base font-semibold transition-colors ${
                currentPath === '/contact'
                  ? 'bg-[#FFF1E5] text-[#EA580C]'
                  : 'text-[#0F172A] hover:bg-[#F8F5F0]'
              }`}
            >
              Contact Us
            </a>
          </nav>

          <div className="mt-4 pt-4 border-t border-[#EFE7DC] flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAccountDrawerOpen(true);
              }}
              className="w-full py-2.5 px-4 rounded-full border border-[#EFE7DC] bg-[#FFFDF9] text-sm font-semibold text-[#0F172A] flex items-center justify-center gap-2"
            >
              <User className="w-4 h-4" />
              My Account &amp; Orders
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              Order on WhatsApp
            </a>
            <p className="text-center text-xs text-[#52525B] pt-1 flex items-center justify-center gap-1.5">
              <Phone className="w-3.5 h-3.5" />
              {STORE_CONFIG.displayPhone}
            </p>
          </div>
        </div>
      )}
    </header>
  );
};
