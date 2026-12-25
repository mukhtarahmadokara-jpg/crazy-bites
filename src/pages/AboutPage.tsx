import React from 'react';
import { ArrowRight, Flame, Leaf, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SmartImage } from '../components/SmartImage';
import { CATEGORY_IMAGES, TESTIMONIALS } from '../data/menuData';
import { STORE_CONFIG } from '../data/storeConfig';

export const AboutPage: React.FC = () => {
  const { navigate } = useStore();

  const pillars = [
    {
      icon: <Flame className="w-5 h-5 text-[#C2271D]" />,
      title: 'Live Fire & Iron Woks',
      text: 'Every seekh kebab hits real hardwood charcoal and every karahi reduces fresh vine-ripened tomatoes over roaring flame—never pre-cooked sauces.',
    },
    {
      icon: <Leaf className="w-5 h-5 text-[#15803D]" />,
      title: 'Freshly Ground Spices',
      text: 'Cumin, black pepper, coriander seeds, and green cardamom are dry-roasted and milled in small morning batches for vibrant aroma.',
    },
    {
      icon: <Truck className="w-5 h-5 text-[#D95F18]" />,
      title: 'Built for Delivery',
      text: 'Vented burger boxes preserve crispy crunch, foil-lined pouches lock in smoky heat, and insulated bags keep every order steaming for 30–40 minutes.',
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-[#0F172A]" />,
      title: 'Clean Open Kitchen',
      text: 'Daily morning poultry and beef deliveries, strict temperature checks, filtered water, and fresh herbs washed right before service.',
    },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-20">
      {/* Intro Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold text-[#C2271D]">Our Story</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0F172A] leading-[1.08] text-balance">
            Bringing Honest Street Flavor &amp; Modern Craft Together.
          </h1>
          <p className="text-base text-[#52525B] leading-relaxed">
            {STORE_CONFIG.brandName} started with a simple kitchen goal: serve the four foods our city loves most—crispy zinger burgers, charcoal seekh kebabs, iron-wok chicken karahi, and saffron dum biryani—without cutting a single corner.
          </p>
          <p className="text-base text-[#52525B] leading-relaxed">
            Instead of an overcrowded hundred-item menu, we obsess over just four stations. Every morning begins with fresh poultry, hand-minced skewers, house-baked brioche buns, and aged basmati soaked for slow steam.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-[#C2271D] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              Explore Our Menu
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="px-6 py-3 rounded-xl bg-white border border-[#E6DFD3] hover:bg-[#F3EFE8] text-[#0F172A] text-sm font-semibold transition-colors cursor-pointer"
            >
              Contact Kitchen
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E6DFD3] bg-[#F3EFE8]">
            <SmartImage src={CATEGORY_IMAGES.karahi} alt="Freshly seared chicken karahi" className="w-full h-full object-cover" />
          </div>
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E6DFD3] bg-[#F3EFE8] mt-6">
            <SmartImage src={CATEGORY_IMAGES.kebab} alt="Charcoal grilled chicken seekh kebabs" className="w-full h-full object-cover" />
          </div>
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E6DFD3] bg-[#F3EFE8] -mt-6">
            <SmartImage src={CATEGORY_IMAGES.biryani} alt="Aromatic saffron chicken biryani" className="w-full h-full object-cover" />
          </div>
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E6DFD3] bg-[#F3EFE8]">
            <SmartImage src={CATEGORY_IMAGES.burgers} alt="Double crispy zinger burger" className="w-full h-full object-cover" />
          </div>
        </div>
      </section>

      {/* Kitchen Standards */}
      <section className="py-12 border-y border-[#E6DFD3]">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-[#D95F18] mb-2">Kitchen Standards</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A]">
            Why Every Order Arrives Fresh
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar) => (
            <div key={pillar.title} className="p-6 rounded-2xl bg-white border border-[#E6DFD3]">
              <div className="w-10 h-10 rounded-lg bg-[#F3EFE8] flex items-center justify-center mb-4">
                {pillar.icon}
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A] mb-2">{pillar.title}</h3>
              <p className="text-sm text-[#52525B] leading-relaxed">{pillar.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Community Voices */}
      <section>
        <h2 className="font-display text-3xl font-bold text-[#0F172A] mb-8">Words From Our Regulars</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div key={t.id} className="p-6 rounded-2xl bg-[#F3EFE8]/70 border border-[#E6DFD3]">
              <p className="text-sm text-[#111827] leading-relaxed mb-4">“{t.quote}”</p>
              <p className="text-xs font-bold text-[#0F172A]">{t.name}</p>
              <p className="text-xs text-[#52525B]">{t.area} · {t.dishOrdered}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
