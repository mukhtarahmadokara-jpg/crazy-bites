import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowRight, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';
import { SmartImage } from './SmartImage';

export const SearchModal: React.FC = () => {
  const { isSearchOpen, setSearchOpen, navigate, products, categories } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [isSearchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.filter((p) => p.isFlagship);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.ingredients.some((i) => i.toLowerCase().includes(q))
    );
  }, [query, products]);

  if (!isSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0F172A]/55 backdrop-blur-xs px-4 pt-16 sm:pt-24"
      onClick={() => setSearchOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Search menu"
    >
      <div
        className="w-full max-w-2xl bg-[#FBF9F5] rounded-2xl shadow-2xl border border-[#E6DFD3] overflow-hidden animate-fade-rise"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 bg-white border-b border-[#E6DFD3]">
          <Search className="w-5 h-5 text-[#52525B] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search burgers, seekh kebab, karahi, biryani, ingredients..."
            className="w-full bg-transparent text-base text-[#111827] placeholder:text-[#71717A] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-medium text-[#52525B] hover:text-[#111827] cursor-pointer px-2"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F3EFE8] text-[#111827] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 max-h-[65vh] overflow-y-auto">
          {!query && (
            <div className="mb-5">
              <p className="text-xs font-semibold text-[#52525B] mb-2.5">Browse by category</p>
              <div className="flex flex-wrap gap-2">
                {categories
                  .filter((cat) => !cat.comingSoon)
                  .map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => navigate(`/${cat.slug}`)}
                      className="px-3.5 py-1.5 rounded-lg bg-white border border-[#E6DFD3] text-xs font-semibold text-[#111827] hover:border-[#C2271D] hover:text-[#C2271D] transition-colors cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  ))}
              </div>
            </div>
          )}

          <p className="text-xs font-semibold text-[#52525B] mb-3">
            {query ? `${results.length} matching dish${results.length === 1 ? '' : 'es'}` : 'Most popular dishes'}
          </p>

          {results.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#111827] mb-1">No dishes found for “{query}”</p>
              <p className="text-xs text-[#52525B] mb-4">Try searching for Zinger, Seekh, Karahi, or Biryani.</p>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold cursor-pointer"
              >
                Explore Full Menu
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E6DFD3]">
              {results.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${product.slug}`)}
                    className="w-full py-3 flex items-center gap-4 text-left hover:bg-[#F3EFE8]/70 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#F3EFE8] shrink-0">
                      <SmartImage src={product.image} alt={product.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] truncate">{product.name}</p>
                      <p className="text-xs text-[#52525B] truncate">
                        {product.categoryLabel} · {product.prepTime}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-[#0F172A] tabular-nums">{formatPrice(product.price)}</p>
                      <p className="text-[11px] text-[#52525B] inline-flex items-center gap-1 tabular-nums">
                        <Star className="w-3 h-3 fill-[#D95F18] text-[#D95F18]" />
                        {product.rating.toFixed(1)}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
