/**
 * Easy-to-update business configuration for Chaska Bites.
 * Update WhatsApp number, contact details, delivery fees, and promo codes here.
 */
export const STORE_CONFIG = {
  brandName: 'Chaska Bites',
  domain: 'Chaska Bites',
  tagline: 'Fresh. Hot. Delivered Fast.',
  currencySymbol: 'Rs.',
  currencyCode: 'PKR',

  // Single toggle to mark categories as "Coming Soon" without deleting any data.
  // Change a category flag to `false` to re-enable it everywhere.
  comingSoonCategories: {
    'ready-to-eat': false,
    'ready-to-cook': false,
    bakery: false,
    grocery: true,
    'butter-desi-ghee': true,
  },

  // Digits only with country code (no +, spaces, or dashes)
  whatsappNumber: '923217081870',
  displayPhone: '+92 321 708 1870',
  email: 'mukhtar.ahmad.okara@gmail.com',

  address: {
    street: 'G. T Road',
    city: 'Okara, Pakistan',
    deliveryRadius: 'G. T Road, Civil Lines, Satellite Town, Shadman Town, Depalpur Road, Cantt & Model City Okara',
  },

  hours: {
    daily: '4:00 PM - 12:00 AM',
    label: 'Daily: 4:00 PM - 12:00 AM',
    note: 'Fresh charcoal & karahi kitchen runs right up to closing.',
  },

  delivery: {
    standardFee: 100,
    freeThreshold: 1500,
    estimatedWindow: '30–40 min',
  },

  promoOffer: {
    code: 'KARAHIFREE',
    headline: 'Buy 1 Karahi, Get Raita FREE',
    subtext: 'Order any Chicken Karahi half or full and we add a chilled bowl of fresh mint-coriander raita on the house.',
    discountLabel: 'Complimentary Add-On',
  },

  promoCodes: {
    SPICE10: {
      type: 'percent' as const,
      value: 10,
      label: '10% off your entire order',
    },
    KARAHIFREE: {
      type: 'free_raita' as const,
      value: 0,
      label: 'Free fresh Mint Raita with any Karahi',
    },
    WELCOME200: {
      type: 'flat' as const,
      value: 200,
      minSubtotal: 1500,
      label: 'Rs. 200 off orders above Rs. 1,500',
    },
  },

  heroImages: {
    feast: '/src/assets/images/hero_warm_combo_drink_1798113355781.jpg',
    promoBanner: '/src/assets/images/promo_karahi_raita_1798055713782.jpg',
  },
};

export const DELIVERY_AREAS = [
  'G. T Road, Okara',
  'Civil Lines',
  'Satellite Town',
  'Shadman Town',
  'Depalpur Road',
  'Okara Cantt',
  'Faisalabad Road',
  'Benazir Avenue',
  'Model City',
  'Sirki Mohalla',
  'Madbura Road',
  'Chungi Number 6',
  'Chungi Number 7',
  'Dipalpur Chowk',
  'Kot Nihal Singh',
  'Muzaffar Colony',
  'Chak Number 5/4-L',
  'Kot Jan Muhammad',
  'Nehar Wala Pul',
  'Faisal Mehmood Colony',
  'Benazir Road',
  'M.A Jinnah Road',
  'Other Nearby Area',
];
