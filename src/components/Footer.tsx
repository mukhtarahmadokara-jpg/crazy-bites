import React from 'react';
import { Clock, Globe, Lock, Mail, MapPin, Phone } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { STORE_CONFIG } from '../data/storeConfig';
import { useStore } from '../context/StoreContext';
import { isCategoryComingSoon } from '../utils/availability';

export const Footer: React.FC = () => {
  const { navigate } = useStore();

  const linkClass =
    'text-sm text-slate-300 hover:text-white transition-colors cursor-pointer text-left';

  return (
    <footer className="bg-[#0F172A] text-white mt-6">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div>
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="inline-block mb-4"
            >
              <BrandLogo inverted />
            </a>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xs">
              Freshly ground spices, live charcoal kebabs, sizzling iron-wok karahi, crispy zingers, and saffron dum biryani delivered hot to your door.
            </p>
            <div className="mt-4">
              <PWAInstallButton variant="footer" />
            </div>
          </div>

          {/* Menu Categories */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-white tracking-wide mb-4">
              Explore Menu
            </h3>
            <ul className="space-y-2.5">
              <li>
                <button type="button" onClick={() => navigate('/menu')} className={linkClass}>
                  All Products
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/ready-to-eat')} className={linkClass}>
                  Ready to Eat
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/ready-to-cook')} className={linkClass}>
                  Ready to Cook (Frozen)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/bakery')} className={linkClass}>
                  Bakery Items
                </button>
              </li>
              {!isCategoryComingSoon('grocery') && (
                <li>
                  <button type="button" onClick={() => navigate('/grocery')} className={linkClass}>
                    Grocery Essentials
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Restaurant Links */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-white tracking-wide mb-4">
              Restaurant
            </h3>
            <ul className="space-y-2.5">
              <li>
                <button type="button" onClick={() => navigate('/about')} className={linkClass}>
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/contact')} className={linkClass}>
                  Contact Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/wishlist')} className={linkClass}>
                  Saved Favorites
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/cart')} className={linkClass}>
                  Shopping Cart
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/privacy')} className={linkClass}>
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/terms')} className={linkClass}>
                  Terms &amp; Conditions
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & Hours */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-white tracking-wide mb-4">
              Visit &amp; Delivery
            </h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D95F18] shrink-0 mt-0.5" />
                <span>
                  {STORE_CONFIG.address.street}, {STORE_CONFIG.address.city}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#D95F18] shrink-0" />
                <a href={`tel:${STORE_CONFIG.displayPhone.replace(/\s+/g, '')}`} className="hover:text-white transition-colors tabular-nums">
                  {STORE_CONFIG.displayPhone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#D95F18] shrink-0" />
                <a href={`mailto:${STORE_CONFIG.email}`} className="hover:text-white transition-colors">
                  {STORE_CONFIG.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-[#D95F18] shrink-0" />
                <span>{STORE_CONFIG.domain}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#D95F18] shrink-0 mt-0.5" />
                <span>{STORE_CONFIG.hours.label}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} {STORE_CONFIG.brandName}. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => navigate('/privacy')} className="hover:text-white transition-colors cursor-pointer">
              Privacy Policy
            </button>
            <button type="button" onClick={() => navigate('/terms')} className="hover:text-white transition-colors cursor-pointer">
              Terms &amp; Conditions
            </button>
            <button type="button" onClick={() => navigate('/admin')} className="inline-flex items-center gap-1.5 hover:text-[#FACC15] transition-colors cursor-pointer">
              <Lock className="w-3 h-3" />
              Admin
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
