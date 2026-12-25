import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface BrandLogoProps {
  inverted?: boolean;
  compact?: boolean;
}

const LOGO_SRC = '/src/assets/images/logo_option_burger_1798058867064.jpg';

/**
 * Chaska Bites logo using the selected Bite Burger Emblem icon paired with the Fraunces wordmark.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ inverted = false, compact = false }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span
        className={`relative inline-flex items-center justify-center overflow-hidden rounded-xl bg-[#FBF9F5] shrink-0 ${
          compact ? 'w-9 h-9' : 'w-10 h-10'
        } ${inverted ? 'ring-1 ring-white/20 shadow-sm' : 'border border-[#E6DFD3]'}`}
      >
        {imgFailed ? (
          <UtensilsCrossed className="w-5 h-5 text-[#C2271D]" aria-hidden="true" />
        ) : (
          <img
            src={LOGO_SRC}
            alt="Chaska Bites logo"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover scale-[1.55]"
          />
        )}
      </span>
      <span
        className={`font-display text-xl font-bold tracking-tight ${
          inverted ? 'text-white' : 'text-[#0F172A]'
        }`}
      >
        Chaska Bites
      </span>
    </span>
  );
};
