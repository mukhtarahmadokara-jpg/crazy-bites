export type CategorySlug = 'ready-to-eat' | 'ready-to-cook' | 'bakery' | 'grocery' | 'butter-desi-ghee';

export type CategoryId = CategorySlug | (string & {});

export type ReadyToEatSubCategory =
  | 'Burgers'
  | 'Seekh Kebab'
  | 'Chicken Karahi'
  | 'Biryani'
  | 'Snacks & Fries';

export type SpiceLevel = 'Mild' | 'Medium' | 'Spicy' | 'Extra Hot' | 'Standard';

export interface AddOn {
  id: string;
  name: string;
  price: number;
}

export interface WeightOption {
  id: string;
  label: string;
  price: number;
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  verifiedDish?: string;
}

export type ProductBadge =
  | 'Bestseller'
  | 'Popular'
  | 'Chef Special'
  | 'Family Pack'
  | 'Fresh Daily'
  | 'Daily Essential';

export const PRODUCT_BADGES: ProductBadge[] = [
  'Bestseller',
  'Popular',
  'Chef Special',
  'Family Pack',
  'Fresh Daily',
  'Daily Essential',
];

export const PRODUCT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  nameMinLength: 2,
  nameMaxLength: 120,
  servingMinLength: 1,
  servingMaxLength: 80,
  priceMin: 1,
  priceMax: 500000,
  descriptionMinLength: 5,
  descriptionMaxLength: 400,
  subCategoryMaxLength: 60,
  categoryMaxLength: 80,
  categoryLabelMaxLength: 80,
  taglineMaxLength: 160,
  prepTimeMaxLength: 60,
  maxSubCategories: 80,
  imageMaxLength: 200000,
} as const;

export interface ProductOverride {
  productId: string;
  name: string;
  serving: string;
  price: number;
  compareAtPrice?: number;
  description: string;
  category?: CategoryId;
  categoryLabel?: string;
  slug?: string;
  prepTime?: string;
  subCategory?: string;
  badge?: ProductBadge | '';
  image: string;
  inStock?: boolean;
  isEdited?: boolean;
  isCustom?: boolean;
  isDeleted?: boolean;
  isOffline?: boolean;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CatalogCategoryDoc {
  slug: CategoryId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  image: string;
  subCategories: string[];
  sortOrder: number;
  isCustom?: boolean;
  isDeleted?: boolean;
  isOffline?: boolean;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  cartDisplayName?: string;
  category: CategoryId;
  categoryLabel: string;
  subCategory?: string;
  menuGroup?: string;
  sizeLabel?: string;
  price: number;
  compareAtPrice?: number;
  description: string;
  longDescription: string;
  image: string;
  isFlagship: boolean;
  badge?: ProductBadge;
  rating: number;
  reviewCount: number;
  prepTime: string;
  serving: string;
  calories?: string;
  defaultSpice: SpiceLevel;
  availableSpiceLevels: SpiceLevel[];
  ingredients: string[];
  addOns: AddOn[];
  inStock: boolean;
  isOffline?: boolean;
  weightOptions?: WeightOption[];
  reviews: ProductReview[];
}

export interface CategoryInfo {
  slug: CategoryId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  image: string;
  itemCount: number;
  startingPrice: number;
  subCategories?: string[];
  comingSoon?: boolean;
  isOffline?: boolean;
  isCustom?: boolean;
  sortOrder?: number;
}

export interface CartItem {
  cartKey: string;
  productId: string;
  quantity: number;
  spiceLevel: SpiceLevel;
  selectedAddOns: AddOn[];
  selectedWeight?: WeightOption;
  specialInstructions?: string;
}

export interface CustomerProfile {
  fullName: string;
  phone: string;
  email: string;
  area: string;
  address: string;
}

export type PaymentMethod = 'cod' | 'easypaisa' | 'jazzcash' | 'bank';

export interface OrderRecord {
  id: string;
  createdAt: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  deliveryFee: number;
  freeRaitaIncluded: boolean;
  total: number;
  customer: CustomerProfile;
  paymentMethod: PaymentMethod;
  notes?: string;
  estimatedMinutes: string;
}

export interface SavedOrderItem {
  cartKey: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  spiceLevel: string;
  weightLabel?: string;
  specialInstructions?: string;
}

export type OrderStatus = 'Pending' | 'Preparing' | 'Delivered' | 'Cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Preparing',
  'Delivered',
  'Cancelled',
];

export interface SavedOrder {
  id: string;
  customer: CustomerProfile;
  items: SavedOrderItem[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  deliveryFee: number;
  freeRaitaIncluded: boolean;
  total: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  estimatedMinutes: string;
  advanceBooking: boolean;
  status?: OrderStatus;
  statusUpdatedAt?: unknown;
  createdAtIso: string;
  createdAt?: unknown;
}

export interface Testimonial {
  id: string;
  name: string;
  area: string;
  rating: number;
  dishOrdered: string;
  quote: string;
  date: string;
}
