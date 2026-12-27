import React, { useState } from 'react';
import { Check, ShoppingCart } from 'lucide-react';
import { Product, SpiceLevel, WeightOption } from '../types';
import { useStore } from '../context/StoreContext';
import { STORE_CONFIG } from '../data/storeConfig';

export interface ProductActionsProps {
  product: Product;
  selectedWeight?: WeightOption;
  spiceLevel?: SpiceLevel;
  notes?: string;
  onAddToCart?: (product: Product, quantity: number) => void;
  className?: string;
}

export default function ProductActions({
  product,
  selectedWeight,
  spiceLevel,
  notes,
  onAddToCart,
  className = '',
}: ProductActionsProps) {
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const { addToCart } = useStore();

  const outOfStock = !product.inStock;
  const activePrice = selectedWeight ? selectedWeight.price : product.price;
  const lineTotal = activePrice * qty;

  const handleAddToCart = () => {
    if (outOfStock) return;
    if (onAddToCart) {
      onAddToCart(product, qty);
    } else {
      addToCart(product, {
        quantity: qty,
        weight: selectedWeight,
        spiceLevel: spiceLevel || product.defaultSpice,
        notes,
        openDrawer: true,
      });
    }
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const displayName = selectedWeight
    ? `${product.name} (${selectedWeight.label})`
    : product.name;

  const notesPart = notes && notes.trim() ? ` (Note: ${notes.trim()})` : '';
  const spicePart =
    product.availableSpiceLevels && product.availableSpiceLevels.length > 1 && spiceLevel
      ? ` [Spice: ${spiceLevel}]`
      : '';
  const waText = `Assalamualaikum, mujhe ${displayName}${spicePart}${notesPart} order karna hai. Quantity: ${qty}`;
  const waUrl = `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(waText)}`;

  return (
    <div className={`mt-4 ${className}`.trim()}>
      {/* Top Row: Quantity Selector + Red Add to Cart Button */}
      <div className="flex items-center gap-3 w-full">
        {/* Quantity Selector */}
        <div
          className={`flex h-16 w-32 shrink-0 items-center justify-between rounded-full border border-gray-300 bg-white px-2.5 ${
            outOfStock ? 'opacity-50' : ''
          }`}
        >
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => setQty(Math.max(1, qty - 1))}
            aria-label="Decrease quantity"
            className="h-full w-9 text-2xl font-bold flex items-center justify-center text-[#111827] hover:text-red-600 transition-colors cursor-pointer disabled:cursor-not-allowed select-none"
          >
            −
          </button>
          <span className="font-bold text-lg tabular-nums text-[#0F172A] select-none">{qty}</span>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => setQty(qty + 1)}
            aria-label="Increase quantity"
            className="h-full w-9 text-2xl font-bold flex items-center justify-center text-[#111827] hover:text-red-600 transition-colors cursor-pointer disabled:cursor-not-allowed select-none"
          >
            +
          </button>
        </div>

        {/* Red Add to Cart Button taking all remaining width */}
        {outOfStock ? (
          <button
            type="button"
            disabled
            className="h-16 flex-1 rounded-full bg-gray-300 font-bold text-gray-600 flex items-center justify-center gap-2 cursor-not-allowed text-base shadow-xs"
          >
            <ShoppingCart className="w-6 h-6 opacity-60" />
            <span>Out of Stock</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAddToCart}
            aria-label={`Add to cart: Rs. ${lineTotal.toLocaleString()}`}
            className={`h-16 flex-1 rounded-full bg-red-600 hover:bg-red-700 active:bg-red-800 text-white flex items-center justify-center gap-2.5 px-4 shadow-sm transition-all cursor-pointer ${
              justAdded ? 'bg-green-600 hover:bg-green-700' : ''
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-6 h-6 stroke-[3]" />
                <span className="text-xl font-bold tracking-tight tabular-nums">
                  Rs. {lineTotal.toLocaleString()}
                </span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-6 h-6 stroke-[2.5]" />
                <span className="text-xl font-bold tracking-tight tabular-nums">
                  Rs. {lineTotal.toLocaleString()}
                </span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Bottom Row: Green WhatsApp Button with a small gap */}
      {outOfStock ? (
        <button
          type="button"
          disabled
          className="mt-2.5 flex h-14 w-full items-center justify-center rounded-full bg-gray-200 font-semibold text-gray-500 cursor-not-allowed text-base"
        >
          Currently Out of Stock
        </button>
      ) : (
        <a
          href={waUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-2.5 flex h-14 w-full items-center justify-center rounded-full bg-green-500 hover:bg-green-600 active:scale-[0.99] font-semibold text-white text-base transition-all shadow-xs"
        >
          Order Directly on WhatsApp
        </a>
      )}
    </div>
  );
}
