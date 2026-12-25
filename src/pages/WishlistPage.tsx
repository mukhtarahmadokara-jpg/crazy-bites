import React from 'react';
import { Heart, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const WishlistPage: React.FC = () => {
  const { wishlist, navigate, products } = useStore();
  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
      <div className="mb-10">
        <p className="text-xs font-semibold text-[#C2271D] mb-1">Your Saved List</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A]">
          Saved Favorites ({savedProducts.length})
        </h1>
      </div>

      {savedProducts.length === 0 ? (
        <div className="max-w-lg mx-auto py-16 text-center bg-white rounded-2xl border border-[#E6DFD3] px-6">
          <div className="w-16 h-16 rounded-full bg-[#F3EFE8] flex items-center justify-center mx-auto mb-4">
            <Heart className="w-7 h-7 text-[#C2271D]" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0F172A] mb-2">No favorites saved yet</h2>
          <p className="text-sm text-[#52525B] mb-6">
            Tap the heart icon on any burger, kebab, karahi, or biryani dish to keep it handy for your next craving.
          </p>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-[#C2271D] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            Browse Menu
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
