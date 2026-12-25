import { Product, ProductBadge } from '../types';

export interface GroceryImagePalette {
  bathSoaps: string;
  shampoosOil: string;
  shampooVatika: string;
  grocSkincareCreams: string;
  grocOralCareRazors: string;
  grocHygienePaper: string;
  grocHouseholdCare: string;
  grocDetergentCleaning: string;
}

interface BrandSizeGroup {
  brand: string;
  imageKey: keyof GroceryImagePalette;
  sizes: string[];
  highlight: string;
  badge?: ProductBadge;
}

interface GrocerySubMenuSpec {
  subCategory: string;
  shortDesc: string;
  brands: BrandSizeGroup[];
}

export function toSubCategorySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const GROCERY_SUB_MENU_SPECS: GrocerySubMenuSpec[] = [
  {
    subCategory: 'Soap',
    shortDesc: 'everyday bath soap bar',
    brands: [
      {
        brand: 'Lux',
        imageKey: 'bathSoaps',
        sizes: ['Small · 60 g', 'Regular · 100 g', 'Large · 130 g', 'Multipack · 3 pcs'],
        highlight: 'Floral moisturizing soap bar',
        badge: 'Popular',
      },
      {
        brand: 'Lifebuoy',
        imageKey: 'bathSoaps',
        sizes: ['Small · 60 g', 'Regular · 100 g', 'Large · 130 g', 'Multipack · 3 pcs'],
        highlight: 'Germ-protection daily soap',
        badge: 'Bestseller',
      },
      {
        brand: 'Dettol',
        imageKey: 'bathSoaps',
        sizes: ['Small · 70 g', 'Regular · 100 g', 'Large · 130 g', 'Multipack · 3 pcs'],
        highlight: 'Trusted antibacterial cleansing bar',
      },
      {
        brand: 'Safeguard',
        imageKey: 'bathSoaps',
        sizes: ['Small · 65 g', 'Regular · 100 g', 'Large · 130 g', 'Multipack · 3 pcs'],
        highlight: 'Long-lasting family germ shield',
      },
      {
        brand: 'Dove',
        imageKey: 'bathSoaps',
        sizes: ['Regular · 90 g', 'Large · 135 g'],
        highlight: '¼ moisturizing cream beauty bar',
      },
      {
        brand: 'Palmolive',
        imageKey: 'bathSoaps',
        sizes: ['Regular · 90 g', 'Large · 130 g'],
        highlight: 'Natural extracts soft-skin bar',
      },
      {
        brand: 'Capri',
        imageKey: 'bathSoaps',
        sizes: ['Small · 65 g', 'Regular · 100 g', 'Large · 130 g'],
        highlight: 'Velvety fragrance everyday soap',
      },
    ],
  },
  {
    subCategory: 'Face Wash',
    shortDesc: 'daily purifying face wash',
    brands: [
      {
        brand: 'Garnier',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 50 ml', 'Medium · 100 ml', 'Large · 150 ml'],
        highlight: 'Oil-control brightening cleanser',
        badge: 'Popular',
      },
      {
        brand: "Pond's",
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 50 g', 'Medium · 100 g', 'Large · 150 g'],
        highlight: 'Deep clean bright-glow foam',
        badge: 'Bestseller',
      },
      {
        brand: 'Clean & Clear',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 50 ml', 'Medium · 100 ml', 'Large · 150 ml'],
        highlight: 'Oil-free pimple-care face wash',
      },
      {
        brand: 'Himalaya',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 50 ml', 'Medium · 100 ml', 'Large · 150 ml'],
        highlight: 'Herbal neem purifying gel',
      },
      {
        brand: 'Saeed Ghani',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 60 ml', 'Medium · 100 ml'],
        highlight: 'Natural herbal daily cleanser',
      },
      {
        brand: 'Nivea',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 50 ml', 'Medium · 100 ml', 'Large · 150 ml'],
        highlight: 'Gentle hydrating facial wash',
      },
    ],
  },
  {
    subCategory: 'Whitening Cream',
    shortDesc: 'brightening skincare cream',
    brands: [
      {
        brand: 'Glow & Lovely',
        imageKey: 'grocSkincareCreams',
        sizes: ['Sachet / Mini', 'Small · 25 g', 'Medium · 50 g', 'Large · 80 g'],
        highlight: 'Multivitamin even-tone cream',
        badge: 'Bestseller',
      },
      {
        brand: "Pond's",
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 25 g', 'Medium · 50 g', 'Large · 100 g'],
        highlight: 'Spotless glow daily moisturizer',
        badge: 'Popular',
      },
      {
        brand: 'Golden Pearl',
        imageKey: 'grocSkincareCreams',
        sizes: ['Standard Jar · 30 g', 'Value Jar · 50 g'],
        highlight: 'Classic beauty brightening cream',
      },
      {
        brand: 'Faiza',
        imageKey: 'grocSkincareCreams',
        sizes: ['Standard Jar · 30 g', 'Family Jar · 50 g'],
        highlight: 'Everyday smooth complexion cream',
      },
      {
        brand: 'Sandal',
        imageKey: 'grocSkincareCreams',
        sizes: ['Standard Jar · 30 g', 'Large Jar · 50 g'],
        highlight: 'Sandalwood natural glow formula',
      },
      {
        brand: 'Garnier',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 25 g', 'Medium · 45 g'],
        highlight: 'Light vitamin-C day cream',
      },
    ],
  },
  {
    subCategory: 'Bleach Cream',
    shortDesc: 'gentle facial bleach cream',
    brands: [
      {
        brand: 'Jolen',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 30 g', 'Medium · 60 g', 'Large · 125 g'],
        highlight: 'Mild creme bleach with activator',
        badge: 'Popular',
      },
      {
        brand: 'Golden Pearl',
        imageKey: 'grocSkincareCreams',
        sizes: ['Sachet / Mini', 'Small · 30 g', 'Medium · 60 g'],
        highlight: 'Quick salon-glow bleach kit',
      },
      {
        brand: 'Parley',
        imageKey: 'grocSkincareCreams',
        sizes: ['Sachet / Mini', 'Small · 35 g', 'Medium · 70 g'],
        highlight: 'Gold radiance cream bleach',
      },
      {
        brand: "Stillman's",
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 28 g', 'Medium · 56 g'],
        highlight: 'Classic gentle skin bleach',
      },
      {
        brand: 'Bio Amla',
        imageKey: 'grocSkincareCreams',
        sizes: ['Sachet / Mini', 'Standard Pack · 40 g'],
        highlight: 'Herbal facial brightening pack',
      },
    ],
  },
  {
    subCategory: 'Hair Oil',
    shortDesc: 'nourishing daily hair oil',
    brands: [
      {
        brand: 'Dabur Amla',
        imageKey: 'shampoosOil',
        sizes: ['Small · 100 ml', 'Medium · 200 ml', 'Large · 400 ml'],
        highlight: 'Strengthens roots for dark shine',
        badge: 'Bestseller',
      },
      {
        brand: 'Parachute',
        imageKey: 'shampoosOil',
        sizes: ['Small · 100 ml', 'Medium · 200 ml', 'Large · 400 ml'],
        highlight: '100% pure coconut hair oil',
        badge: 'Popular',
      },
      {
        brand: 'Vatika',
        imageKey: 'shampooVatika',
        sizes: ['Small · 100 ml', 'Medium · 200 ml', 'Large · 400 ml'],
        highlight: 'Enriched almond & olive blend',
      },
      {
        brand: 'Sarson (Mustard)',
        imageKey: 'shampoosOil',
        sizes: ['Small · 125 ml', 'Medium · 250 ml', 'Large · 500 ml'],
        highlight: 'Pure traditional mustard hair oil',
      },
      {
        brand: 'Saeed Ghani',
        imageKey: 'shampooVatika',
        sizes: ['Small · 100 ml', 'Medium · 200 ml'],
        highlight: 'Herbal hair-fall care oil',
      },
      {
        brand: 'Himalaya',
        imageKey: 'shampooVatika',
        sizes: ['Small · 100 ml', 'Medium · 200 ml'],
        highlight: 'Anti-dandruff & root care oil',
      },
    ],
  },
  {
    subCategory: 'Hair Color',
    shortDesc: 'long-lasting hair color pack',
    brands: [
      {
        brand: 'Garnier Color Naturals',
        imageKey: 'shampoosOil',
        sizes: ['Sachet / Mini', 'Standard Kit'],
        highlight: 'Rich nourishing cream color',
        badge: 'Popular',
      },
      {
        brand: 'Revlon',
        imageKey: 'shampoosOil',
        sizes: ['Standard Kit · 1 Box', 'Value Duo Pack'],
        highlight: 'Ammonia-free silky gray coverage',
      },
      {
        brand: 'Kala Kola',
        imageKey: 'shampooVatika',
        sizes: ['Small · 60 ml', 'Regular · 120 ml'],
        highlight: 'Classic natural dark hair care',
      },
      {
        brand: 'Olivia',
        imageKey: 'shampoosOil',
        sizes: ['Sachet / Mini', 'Tube · 60 ml'],
        highlight: 'Easy home color cream',
      },
      {
        brand: 'Tibet',
        imageKey: 'shampooVatika',
        sizes: ['Single Pack', 'Pack of 2'],
        highlight: 'Everyday rich black shade',
      },
      {
        brand: 'Vatika Henna',
        imageKey: 'shampooVatika',
        sizes: ['Sachet / Mini', 'Box · 60 g'],
        highlight: 'Herbal henna conditioning color',
      },
    ],
  },
  {
    subCategory: 'Body Lotion',
    shortDesc: 'hydrating daily body lotion',
    brands: [
      {
        brand: 'Vaseline',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 100 ml', 'Medium · 200 ml', 'Large · 400 ml'],
        highlight: 'Deep moisture non-greasy care',
        badge: 'Bestseller',
      },
      {
        brand: 'Nivea',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 100 ml', 'Medium · 200 ml', 'Large · 400 ml'],
        highlight: 'Smooth nourishing almond lotion',
        badge: 'Popular',
      },
      {
        brand: "Pond's",
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 100 ml', 'Medium · 200 ml', 'Large · 400 ml'],
        highlight: 'Triple vitamin moisturizing lotion',
      },
      {
        brand: 'Dove',
        imageKey: 'grocSkincareCreams',
        sizes: ['Medium · 200 ml', 'Large · 400 ml'],
        highlight: 'Rich silky daily hydration',
      },
      {
        brand: "Johnson's",
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 100 ml', 'Medium · 200 ml', 'Large · 400 ml'],
        highlight: 'Gentle baby-soft skin lotion',
      },
      {
        brand: 'Care',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 100 ml', 'Medium · 200 ml', 'Large · 300 ml'],
        highlight: 'Everyday winter honey lotion',
      },
    ],
  },
  {
    subCategory: 'Powders',
    shortDesc: 'cooling talcum & baby powder',
    brands: [
      {
        brand: "Pond's",
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 100 g', 'Medium · 200 g', 'Large · 400 g'],
        highlight: 'Dreamflower & sandal talc',
        badge: 'Popular',
      },
      {
        brand: "Johnson's",
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 100 g', 'Medium · 200 g', 'Large · 400 g'],
        highlight: 'Pure gentle baby dusting powder',
        badge: 'Bestseller',
      },
      {
        brand: 'Tibet',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 100 g', 'Medium · 200 g'],
        highlight: 'Classic silky cooling talcum',
      },
      {
        brand: 'Mothercare',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 100 g', 'Medium · 200 g'],
        highlight: 'Soft hypoallergenic baby talc',
      },
      {
        brand: 'Cool & Cool',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 100 g', 'Medium · 200 g'],
        highlight: 'Fresh everyday comfort powder',
      },
    ],
  },
  {
    subCategory: 'Toilet Cleaner',
    shortDesc: 'germ-killing toilet cleaner',
    brands: [
      {
        brand: 'Harpic',
        imageKey: 'grocHouseholdCare',
        sizes: ['Small · 250 ml', 'Medium · 500 ml', 'Large · 1 L'],
        highlight: 'Thick 10x stain & germ power',
        badge: 'Bestseller',
      },
      {
        brand: 'Finis',
        imageKey: 'grocHouseholdCare',
        sizes: ['Small · 250 ml', 'Medium · 500 ml', 'Large · 1 L'],
        highlight: 'Deep disinfecting bathroom liquid',
      },
      {
        brand: 'Dettol',
        imageKey: 'grocHouseholdCare',
        sizes: ['Medium · 500 ml', 'Large · 1 L'],
        highlight: 'Hygienic fresh disinfecting clean',
      },
      {
        brand: 'Brite',
        imageKey: 'grocHouseholdCare',
        sizes: ['Medium · 500 ml', 'Large · 1 L'],
        highlight: 'Sparkling clean angled nozzle',
      },
      {
        brand: 'Kiwi',
        imageKey: 'grocHouseholdCare',
        sizes: ['Small · 250 ml', 'Medium · 500 ml'],
        highlight: 'Fresh scent stain remover',
      },
    ],
  },
  {
    subCategory: 'Dish Wash',
    shortDesc: 'grease-cutting dishwashing pack',
    brands: [
      {
        brand: 'Lemon Max',
        imageKey: 'grocDetergentCleaning',
        sizes: ['Bar · 200 g', 'Liquid · 250 ml', 'Liquid · 500 ml', 'Liquid · 1 L'],
        highlight: '100-lemon grease-cutting power',
        badge: 'Bestseller',
      },
      {
        brand: 'Vim',
        imageKey: 'grocDetergentCleaning',
        sizes: ['Bar · 200 g', 'Liquid · 250 ml', 'Liquid · 500 ml', 'Liquid · 1 L'],
        highlight: 'Sparkling clean cookware formula',
        badge: 'Popular',
      },
      {
        brand: 'Pril',
        imageKey: 'grocDetergentCleaning',
        sizes: ['Liquid · 250 ml', 'Liquid · 500 ml', 'Liquid · 1 L'],
        highlight: 'Thick lime dishwashing gel',
      },
      {
        brand: 'Sunlight',
        imageKey: 'grocDetergentCleaning',
        sizes: ['Liquid · 250 ml', 'Liquid · 500 ml'],
        highlight: 'Gentle on hands, tough on oil',
      },
      {
        brand: 'Scotch-Brite',
        imageKey: 'grocDetergentCleaning',
        sizes: ['Single Sponge', 'Pack of 3'],
        highlight: 'Heavy-duty scrub pads & sponges',
      },
    ],
  },
  {
    subCategory: 'Petroleum Jelly',
    shortDesc: 'pure skin-protecting petroleum jelly',
    brands: [
      {
        brand: 'Vaseline',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 50 ml', 'Medium · 100 ml', 'Large · 250 ml'],
        highlight: '100% triple-purified jelly',
        badge: 'Bestseller',
      },
      {
        brand: 'Care',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 50 ml', 'Medium · 100 ml', 'Large · 200 ml'],
        highlight: 'Smooth winter moisture barrier',
      },
      {
        brand: 'Saeed Ghani',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 50 ml', 'Medium · 100 ml'],
        highlight: 'Soft herbal lip & skin balm',
      },
      {
        brand: 'Tibet',
        imageKey: 'grocSkincareCreams',
        sizes: ['Small · 50 ml', 'Medium · 100 ml'],
        highlight: 'Everyday gentle dry-skin jelly',
      },
    ],
  },
  {
    subCategory: 'Toothpaste',
    shortDesc: 'daily oral-care toothpaste',
    brands: [
      {
        brand: 'Colgate',
        imageKey: 'grocOralCareRazors',
        sizes: ['Mini · 40 g', 'Regular · 75 g', 'Medium · 100 g', 'Family · 150 g'],
        highlight: 'MaxFresh & cavity protection',
        badge: 'Bestseller',
      },
      {
        brand: 'Sensodyne',
        imageKey: 'grocOralCareRazors',
        sizes: ['Regular · 70 g', 'Medium · 100 g', 'Family · 150 g'],
        highlight: 'Daily relief for sensitive teeth',
        badge: 'Popular',
      },
      {
        brand: 'Pepsodent',
        imageKey: 'grocOralCareRazors',
        sizes: ['Mini · 40 g', 'Regular · 75 g', 'Medium · 100 g'],
        highlight: 'Germicheck whole-family paste',
      },
      {
        brand: 'Close-Up',
        imageKey: 'grocOralCareRazors',
        sizes: ['Mini · 40 g', 'Regular · 75 g', 'Family · 150 g'],
        highlight: 'Fresh gel lasting breath',
      },
      {
        brand: 'Medicam',
        imageKey: 'grocOralCareRazors',
        sizes: ['Regular · 75 g', 'Medium · 100 g'],
        highlight: 'Dental care gum protection',
      },
      {
        brand: 'Doctor',
        imageKey: 'grocOralCareRazors',
        sizes: ['Regular · 75 g', 'Medium · 100 g'],
        highlight: 'Strong enamel everyday care',
      },
    ],
  },
  {
    subCategory: 'Toothbrush',
    shortDesc: 'comfort-grip toothbrush',
    brands: [
      {
        brand: 'Colgate',
        imageKey: 'grocOralCareRazors',
        sizes: ['Kids · Soft', 'Adult · Soft', 'Adult · Medium', 'Value Pack (2 pcs)'],
        highlight: 'Multi-level plaque clean bristles',
        badge: 'Bestseller',
      },
      {
        brand: 'Oral-B',
        imageKey: 'grocOralCareRazors',
        sizes: ['Kids · Soft', 'Adult · Soft', 'Adult · Medium', 'Value Pack (2 pcs)'],
        highlight: 'CrissCross gentle gum care',
        badge: 'Popular',
      },
      {
        brand: 'Shield',
        imageKey: 'grocOralCareRazors',
        sizes: ['Kids · Soft', 'Adult · Soft', 'Adult · Medium'],
        highlight: 'Ergonomic non-slip daily brush',
      },
      {
        brand: 'Sensodyne',
        imageKey: 'grocOralCareRazors',
        sizes: ['Adult · Ultra Soft', 'Adult · Soft'],
        highlight: 'Extra-gentle sensitive bristles',
      },
      {
        brand: 'Medicam',
        imageKey: 'grocOralCareRazors',
        sizes: ['Adult · Soft', 'Adult · Medium'],
        highlight: 'Flexible neck deep clean',
      },
    ],
  },
  {
    subCategory: 'Surf',
    shortDesc: 'deep-clean laundry detergent powder',
    brands: [
      {
        brand: 'Surf Excel',
        imageKey: 'grocDetergentCleaning',
        sizes: ['Sachet / Mini', 'Small · 250 g', 'Medium · 500 g', 'Large · 1 kg', 'Family · 2 kg'],
        highlight: 'Fast stain removal washing powder',
        badge: 'Bestseller',
      },
      {
        brand: 'Ariel',
        imageKey: 'grocDetergentCleaning',
        sizes: ['Sachet / Mini', 'Small · 250 g', 'Medium · 500 g', 'Large · 1 kg', 'Family · 2 kg'],
        highlight: 'Brilliant white deep-fiber clean',
        badge: 'Popular',
      },
      {
        brand: 'Brite',
        imageKey: 'grocDetergentCleaning',
        sizes: ['Sachet / Mini', 'Small · 250 g', 'Medium · 500 g', 'Large · 1 kg'],
        highlight: 'Bright colors & fresh scent',
      },
      {
        brand: 'Bonus',
        imageKey: 'grocDetergentCleaning',
        sizes: ['Small · 250 g', 'Medium · 500 g', 'Large · 1 kg', 'Family · 2 kg'],
        highlight: 'Value-pack everyday detergent',
      },
      {
        brand: 'Express Power',
        imageKey: 'grocDetergentCleaning',
        sizes: ['Sachet / Mini', 'Medium · 500 g', 'Large · 1 kg'],
        highlight: 'Easy-lather hand & machine wash',
      },
    ],
  },
  {
    subCategory: 'Ladies Pads',
    shortDesc: 'soft breathable sanitary pads',
    brands: [
      {
        brand: 'Always',
        imageKey: 'grocHygienePaper',
        sizes: ['Regular · 8 pcs', 'Long · 16 pcs', 'Overnight · 12 pcs', 'Economy Pack'],
        highlight: 'Soft cottony dry-lock protection',
        badge: 'Bestseller',
      },
      {
        brand: 'Butterfly',
        imageKey: 'grocHygienePaper',
        sizes: ['Regular · 8 pcs', 'Long · 14 pcs', 'Overnight · 10 pcs', 'Economy Pack'],
        highlight: 'Breathable ultra-thin comfort',
        badge: 'Popular',
      },
      {
        brand: 'Mothercomfort',
        imageKey: 'grocHygienePaper',
        sizes: ['Regular · 7 pcs', 'Long · 14 pcs', 'Overnight · 10 pcs'],
        highlight: 'Gentle skin-safe soft layers',
      },
      {
        brand: 'Santex',
        imageKey: 'grocHygienePaper',
        sizes: ['Regular · 8 pcs', 'Long · 16 pcs', 'Overnight · 10 pcs'],
        highlight: 'Reliable everyday leak guard',
      },
    ],
  },
  {
    subCategory: 'Wipes',
    shortDesc: 'gentle alcohol-free wet wipes',
    brands: [
      {
        brand: 'Cool & Cool',
        imageKey: 'grocHygienePaper',
        sizes: ['Travel · 20 pcs', 'Medium · 40 pcs', 'Large · 72 pcs'],
        highlight: 'Refreshing moisture-lock wipes',
        badge: 'Popular',
      },
      {
        brand: 'Shield',
        imageKey: 'grocHygienePaper',
        sizes: ['Medium · 40 pcs', 'Large · 72 pcs', 'Family · 100 pcs'],
        highlight: 'Soft soothing baby care wipes',
        badge: 'Bestseller',
      },
      {
        brand: "Johnson's",
        imageKey: 'grocHygienePaper',
        sizes: ['Medium · 56 pcs', 'Large · 80 pcs'],
        highlight: 'No-more-tears gentle baby wipes',
      },
      {
        brand: 'Bambi',
        imageKey: 'grocHygienePaper',
        sizes: ['Medium · 40 pcs', 'Large · 72 pcs'],
        highlight: 'Alcohol-free sensitive skin cloth',
      },
      {
        brand: 'Molfix',
        imageKey: 'grocHygienePaper',
        sizes: ['Large · 72 pcs', 'Family · 100 pcs'],
        highlight: 'Thick soft aloe baby wipes',
      },
    ],
  },
  {
    subCategory: 'Tissues',
    shortDesc: 'soft 2-ply facial & kitchen tissue',
    brands: [
      {
        brand: 'Rose Petal',
        imageKey: 'grocHygienePaper',
        sizes: ['Pocket Pack', 'Pop-Up Box', 'Party Pack', 'Twin Kitchen Roll'],
        highlight: 'Ultra-soft lint-free virgin tissue',
        badge: 'Bestseller',
      },
      {
        brand: 'Tulip',
        imageKey: 'grocHygienePaper',
        sizes: ['Pocket Pack', 'Pop-Up Box', 'Party Pack'],
        highlight: 'Smooth absorbent family tissues',
        badge: 'Popular',
      },
      {
        brand: 'Finesse',
        imageKey: 'grocHygienePaper',
        sizes: ['Pop-Up Box', 'Value Bundle'],
        highlight: 'Soft everyday table tissue box',
      },
      {
        brand: 'Maxob',
        imageKey: 'grocHygienePaper',
        sizes: ['Pop-Up Box', 'Twin Roll', 'Party Pack'],
        highlight: 'Strong absorbent household rolls',
      },
    ],
  },
  {
    subCategory: 'Body Razor',
    shortDesc: 'smooth-glide shaving razor',
    brands: [
      {
        brand: 'Gillette',
        imageKey: 'grocOralCareRazors',
        sizes: ['Single Piece', 'Pack of 2', 'Pack of 5', 'Cartridge Refill'],
        highlight: 'Precision twin & triple blades',
        badge: 'Bestseller',
      },
      {
        brand: 'Treet',
        imageKey: 'grocOralCareRazors',
        sizes: ['Single Piece', 'Pack of 2', 'Pack of 5'],
        highlight: 'Trusted stainless steel shave',
        badge: 'Popular',
      },
      {
        brand: 'BIC',
        imageKey: 'grocOralCareRazors',
        sizes: ['Single Piece', 'Pack of 5'],
        highlight: 'Lightweight smooth disposable razor',
      },
      {
        brand: 'Dorco',
        imageKey: 'grocOralCareRazors',
        sizes: ['Single Piece', 'Pack of 2', 'Pack of 5'],
        highlight: 'Comfort-strip clean shave blades',
      },
    ],
  },
  {
    subCategory: 'Cells',
    shortDesc: 'long-lasting alkaline battery cells',
    brands: [
      {
        brand: 'Toshiba',
        imageKey: 'grocHouseholdCare',
        sizes: ['AA · Pair (2 pcs)', 'AAA · Pair (2 pcs)', 'AA · Card (4 pcs)', 'AAA · Card (4 pcs)'],
        highlight: 'Dependable remote & clock power',
        badge: 'Bestseller',
      },
      {
        brand: 'Energizer',
        imageKey: 'grocHouseholdCare',
        sizes: ['AA · Pair (2 pcs)', 'AAA · Pair (2 pcs)', 'AA · Card (4 pcs)', 'AAA · Card (4 pcs)'],
        highlight: 'Max long-lasting alkaline cells',
        badge: 'Popular',
      },
      {
        brand: 'Duracell',
        imageKey: 'grocHouseholdCare',
        sizes: ['AA · Pair (2 pcs)', 'AAA · Pair (2 pcs)', 'AA · Card (4 pcs)'],
        highlight: 'High-power leak-resistant batteries',
      },
      {
        brand: 'Power Plus',
        imageKey: 'grocHouseholdCare',
        sizes: ['AA · Pair (2 pcs)', 'AAA · Pair (2 pcs)'],
        highlight: 'Everyday value household cells',
      },
    ],
  },
  {
    subCategory: 'Anti Mosquito',
    shortDesc: 'indoor mosquito protection',
    brands: [
      {
        brand: 'Mortein',
        imageKey: 'grocHouseholdCare',
        sizes: ['Coils · 10 pcs', 'Liquid Refill · 45 ml', 'Spray · 200 ml', 'Spray · 400 ml'],
        highlight: 'Fast-action coil & liquid guard',
        badge: 'Bestseller',
      },
      {
        brand: 'Kingtox',
        imageKey: 'grocHouseholdCare',
        sizes: ['Coils · 10 pcs', 'Spray · 200 ml', 'Spray · 400 ml'],
        highlight: 'Strong all-night mosquito spray',
        badge: 'Popular',
      },
      {
        brand: 'Mospel',
        imageKey: 'grocHouseholdCare',
        sizes: ['Lotion · 50 ml', 'Lotion · 100 ml'],
        highlight: 'Gentle skin-safe repellent lotion',
      },
      {
        brand: 'Good Knight',
        imageKey: 'grocHouseholdCare',
        sizes: ['Coils · 10 pcs', 'Liquid Refill · 45 ml'],
        highlight: 'Low-smoke peaceful night shield',
      },
      {
        brand: 'All Out',
        imageKey: 'grocHouseholdCare',
        sizes: ['Liquid Refill · 45 ml', 'Machine + Refill Kit'],
        highlight: 'Continuous bedroom vaporizer care',
      },
    ],
  },
];

export const GROCERY_BRAND_SIZE_SUB_CATEGORIES = new Set<string>([
  'Shampoo',
  ...GROCERY_SUB_MENU_SPECS.map((s) => s.subCategory),
]);

function makeSlugPart(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildGroceryBrandSizeProducts(images: GroceryImagePalette): Product[] {
  const result: Product[] = [];

  GROCERY_SUB_MENU_SPECS.forEach((spec) => {
    const catSlug = makeSlugPart(spec.subCategory);
    spec.brands.forEach((group) => {
      const brandSlug = makeSlugPart(group.brand);
      group.sizes.forEach((sizeLabel, sizeIdx) => {
        const sizeSlug = makeSlugPart(sizeLabel);
        const id = `${catSlug}-${brandSlug}-${sizeSlug}`;
        result.push({
          id,
          slug: id,
          name: `${group.brand} ${spec.subCategory} (${sizeLabel})`,
          category: 'grocery',
          categoryLabel: 'Grocery',
          subCategory: spec.subCategory,
          menuGroup: group.brand,
          sizeLabel,
          price: 0,
          description: `${group.brand} ${spec.shortDesc} — ${sizeLabel} pack.`,
          longDescription: `${group.brand} ${spec.subCategory} (${sizeLabel}) — ${group.highlight}. Ready for exact pricing and availability updates.`,
          image: images[group.imageKey],
          isFlagship: false,
          badge: sizeIdx === 0 ? group.badge : undefined,
          rating: 4.8,
          reviewCount: 64 + ((sizeIdx * 17 + group.brand.length * 9) % 140),
          prepTime: 'Same-hour delivery',
          serving: sizeLabel,
          defaultSpice: 'Standard',
          availableSpiceLevels: ['Standard'],
          ingredients: [group.highlight],
          addOns: [],
          inStock: true,
          reviews: [],
        });
      });
    });
  });

  return result;
}
