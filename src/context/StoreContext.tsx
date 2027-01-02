import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CartItem,
  CatalogCategoryDoc,
  CategoryId,
  CategoryInfo,
  CustomerProfile,
  OrderRecord,
  PRODUCT_BADGES,
  PRODUCT_LIMITS,
  Product,
  ProductBadge,
  ProductOverride,
  SpiceLevel,
  WeightOption,
} from '../types';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { buildCartKey, calculateCartSummary, formatCartItemName, generateOrderId, sortDrinksBySize } from '../utils/format';
import {
  CATEGORIES as BASE_CATEGORIES,
  PRODUCTS as BASE_PRODUCTS,
  buildCustomProductFromOverride,
  mergeProductWithOverride,
  setLiveProductOverrides,
} from '../data/menuData';
import { STORE_CONFIG } from '../data/storeConfig';
import { filterActiveProducts, isCategoryComingSoon } from '../utils/availability';
import { isValidImageValue, toCatalogSlug } from '../utils/imageUpload';
import {
  auth,
  db,
  extractReadableFirestoreError,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

export interface ProductOverrideInput {
  productId: string;
  name: string;
  serving: string;
  price: number;
  compareAtPrice?: number;
  description: string;
  category?: CategoryId;
  categoryLabel?: string;
  prepTime?: string;
  subCategory?: string;
  badge?: ProductBadge | '';
  image: string;
  inStock?: boolean;
  isOffline?: boolean;
}

export interface NewProductInput {
  name: string;
  serving: string;
  price: number;
  compareAtPrice?: number;
  description: string;
  category: CategoryId;
  categoryLabel?: string;
  subCategory?: string;
  badge?: ProductBadge | '';
  image: string;
  inStock?: boolean;
  isOffline?: boolean;
  prepTime?: string;
}

export interface CategoryInput {
  slug?: string;
  name: string;
  shortName?: string;
  tagline?: string;
  description?: string;
  image: string;
  subCategories: string[];
  sortOrder?: number;
  isCustom?: boolean;
  isOffline?: boolean;
}

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface StoreContextValue {
  currentPath: string;
  navigate: (path: string) => void;
  goBack: () => void;

  products: Product[];
  categories: CategoryInfo[];
  adminProducts: Product[];
  adminCategories: CategoryInfo[];
  overridesMap: Record<string, ProductOverride>;
  overridesReady: boolean;
  catalogCategoriesMap: Record<string, CatalogCategoryDoc>;
  deletedBaseCategories: CategoryInfo[];
  getProductById: (id: string) => Product | undefined;
  getProductBySlug: (slug: string) => Product | undefined;
  ensureActiveProductsSeeded: () => Promise<{ seeded: number; error?: string }>;
  saveProductOverride: (input: ProductOverrideInput) => Promise<void>;
  setProductOffline: (productId: string, isOffline: boolean) => Promise<void>;
  addProduct: (input: NewProductInput) => Promise<string>;
  deleteProduct: (productId: string) => Promise<void>;
  resetProductOverride: (productId: string) => Promise<void>;
  saveCategory: (input: CategoryInput) => Promise<string>;
  setCategoryOffline: (slug: string, isOffline: boolean) => Promise<void>;
  deleteCategory: (slug: string) => Promise<void>;
  restoreCategory: (slug: string) => Promise<void>;
  renameSubCategory: (categorySlug: string, oldName: string, newName: string) => Promise<void>;

  cart: CartItem[];
  cartCount: number;
  cartSummary: ReturnType<typeof calculateCartSummary>;
  promoCode: string;
  setPromoCode: (code: string) => void;
  addToCart: (
    productOrId: string | { id: string },
    optionsOrQty?:
      | number
      | {
          quantity?: number;
          spiceLevel?: SpiceLevel;
          weight?: WeightOption;
          notes?: string;
          openDrawer?: boolean;
        }
  ) => void;
  removeFromCart: (cartKey: string) => void;
  updateCartQuantity: (cartKey: string, delta: number) => void;
  clearCart: () => void;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  profile: CustomerProfile;
  updateProfile: (next: CustomerProfile) => void;

  orders: OrderRecord[];
  lastOrder: OrderRecord | null;
  placeOrder: (payload: {
    id?: string;
    customer: CustomerProfile;
    paymentMethod: OrderRecord['paymentMethod'];
    notes?: string;
    fulfillmentType?: 'pickup' | 'delivery';
  }) => OrderRecord;
  reorder: (order: OrderRecord) => void;

  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  isAccountDrawerOpen: boolean;
  setAccountDrawerOpen: (open: boolean) => void;
  isMobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;

  toast: ToastState | null;
  showToast: (message: string, tone?: ToastState['tone']) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const DEFAULT_PROFILE: CustomerProfile = {
  fullName: '',
  phone: '',
  email: '',
  area: 'G. T Road, Okara',
  address: '',
};

function readHashPath(): string {
  if (typeof window === 'undefined') return '/';
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === '') return '/';
  return raw.startsWith('/') ? raw : `/${raw}`;
}

function getSeoMeta(path: string, products: Product[]): { title: string; description: string } {
  const brand = STORE_CONFIG.domain || STORE_CONFIG.brandName;
  if (path.startsWith('/product/')) {
    const slug = path.replace('/product/', '');
    const product = products.find((p) => p.slug === slug);
    if (product) {
      return {
        title: `${product.name} — ${brand}`,
        description: product.description,
      };
    }
  }
  switch (path) {
    case '/admin':
      return {
        title: `Admin Panel — ${brand}`,
        description: 'Manage Chaska Bites product names, sizes, prices, and descriptions.',
      };
    case '/menu':
      return {
        title: `Full Catalog — ${brand}`,
        description: 'Shop Ready to Eat meals, frozen Ready to Cook packs, fresh Bakery items, and daily Grocery essentials at Chaska Bites.',
      };
    case '/ready-to-eat':
      return {
        title: `Ready to Eat — ${brand}`,
        description: 'Freshly cooked Burgers, Seekh Kebab, Chicken Karahi, and Dum Biryani delivered hot to your door.',
      };
    case '/ready-to-cook':
      return {
        title: `Ready to Cook (Frozen Food) — ${brand}`,
        description: 'Blast-frozen seekh kebabs, chicken nuggets, samosas, shami kebabs, zinger fillets, and lachha parathas.',
      };
    case '/bakery':
      return {
        title: `Bakery Items — ${brand}`,
        description: 'Freshly baked butter biscuits, almond cake rusk, rich fruit cake, marble cake, and puff khari.',
      };
    case '/grocery':
      return {
        title: `Grocery Essentials — ${brand}`,
        description: 'Daily pantry staples including shampoos, soaps, sauces, pickle, tea, basmati rice, cooking oil, and atta.',
      };
    case '/burgers':
      return {
        title: `Burgers — ${brand}`,
        description: 'Crispy buttermilk zingers and flame-seared smash burgers delivered hot to your door.',
      };
    case '/seekh-kebab':
      return {
        title: `Seekh Kebab & Charcoal Grill — ${brand}`,
        description: 'Hand-minced chicken and beef seekh kebabs blistered over live hardwood coals.',
      };
    case '/karahi':
      return {
        title: `Chicken Karahi — ${brand}`,
        description: 'Wok-seared chicken karahi with ripe tomatoes, fresh ginger, and complimentary mint raita.',
      };
    case '/biryani':
      return {
        title: `Biryani — ${brand}`,
        description: 'Saffron-steamed long-grain basmati chicken biryani crafted in sealed degs.',
      };
    case '/about':
      return {
        title: `About Us — ${brand}`,
        description: 'Discover the story, fresh spice blends, and kitchen craft behind Chaska Bites.',
      };
    case '/contact':
      return {
        title: `Contact Us — ${brand}`,
        description: 'Reach Chaska Bites for delivery inquiries, catering orders, or direct WhatsApp support.',
      };
    case '/cart':
      return {
        title: `Shopping Cart — ${brand}`,
        description: 'Review your selected dishes and order directly or via WhatsApp.',
      };
    case '/checkout':
      return {
        title: `Checkout — ${brand}`,
        description: 'Complete your Chaska Bites delivery order in seconds.',
      };
    case '/order-confirmation':
      return {
        title: `Order Confirmed — ${brand}`,
        description: 'Your Chaska Bites order receipt and delivery details.',
      };
    case '/wishlist':
      return {
        title: `Saved Favorites — ${brand}`,
        description: 'Your favorite items saved from Chaska Bites.',
      };
    case '/privacy':
      return {
        title: `Privacy Policy — ${brand}`,
        description: 'How Chaska Bites handles your personal and order information.',
      };
    case '/terms':
      return {
        title: `Terms & Conditions — ${brand}`,
        description: 'Ordering, delivery, and usage terms for Chaska Bites.',
      };
    default:
      return {
        title: `${brand} Okara - Biryani, BBQ, Burgers & Bakery`,
        description:
          'Chaska Bites Okara. Fresh biryani, BBQ, burgers, crispy chicken, bakery items and more. Order online for fast home delivery in Okara.',
      };
  }
}

const OVERRIDES_CACHE_KEY = 'cb_product_overrides_cache_v1';
const CATEGORIES_CACHE_KEY = 'cb_catalog_categories_cache_v1';

function readCachedMap<T>(key: string): Record<string, T> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, T>)
      : {};
  } catch {
    return {};
  }
}

function writeCachedMap<T>(key: string, map: Record<string, T>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // Ignore localStorage quota limits (Firestore remains the authoritative source)
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPath, setCurrentPath] = useState<string>(readHashPath);
  const currentPathRef = useRef<string>(currentPath);
  currentPathRef.current = currentPath;
  const historyRef = useRef<string[]>([]);
  const skipNextHashPushRef = useRef<boolean>(false);

  const [overridesMap, setOverridesMap] = useState<Record<string, ProductOverride>>(() => {
    const cached = readCachedMap<ProductOverride>(OVERRIDES_CACHE_KEY);
    if (Object.keys(cached).length > 0) {
      setLiveProductOverrides(cached);
    }
    return cached;
  });
  const [overridesReady, setOverridesReady] = useState(false);
  const overridesMapRef = useRef<Record<string, ProductOverride>>(overridesMap);
  overridesMapRef.current = overridesMap;

  const [catalogCategoriesMap, setCatalogCategoriesMap] = useState<Record<string, CatalogCategoryDoc>>(
    () => readCachedMap<CatalogCategoryDoc>(CATEGORIES_CACHE_KEY)
  );
  const catalogCategoriesMapRef = useRef<Record<string, CatalogCategoryDoc>>(catalogCategoriesMap);
  catalogCategoriesMapRef.current = catalogCategoriesMap;

  const [cart, setCart] = useLocalStorage<CartItem[]>('spice_avenue_cart_v1', []);
  const [wishlist, setWishlist] = useLocalStorage<string[]>('spice_avenue_wishlist_v1', []);
  const [promoCode, setPromoCode] = useLocalStorage<string>('spice_avenue_promo_v1', '');
  const [profile, setProfile] = useLocalStorage<CustomerProfile>('spice_avenue_profile_v1', DEFAULT_PROFILE);
  const [orders, setOrders] = useLocalStorage<OrderRecord[]>('spice_avenue_orders_v1', []);
  const [lastOrder, setLastOrder] = useLocalStorage<OrderRecord | null>('spice_avenue_last_order_v1', null);

  const [isSearchOpen, setSearchOpen] = useState(false);
  const [isCartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [isAccountDrawerOpen, setAccountDrawerOpen] = useState(false);
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'success') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  // Subscribe to live public product overrides from Firestore so admin edits appear everywhere instantly
  useEffect(() => {
    const colPath = 'productOverrides';
    const liveQuery = query(
      collection(db, colPath),
      where('price', '>', 0),
      limit(500)
    );
    const applySnapshot = (
      snapshot: { forEach: (cb: (snap: { id: string; data: () => unknown }) => void) => void; metadata: { fromCache: boolean } }
    ) => {
      const next: Record<string, ProductOverride> = {};
      snapshot.forEach((snap) => {
        const data = snap.data() as ProductOverride;
        next[snap.id] = { ...data, productId: snap.id };
      });
      overridesMapRef.current = next;
      setLiveProductOverrides(next);
      setOverridesMap(next);
      if (!snapshot.metadata.fromCache) {
        writeCachedMap(OVERRIDES_CACHE_KEY, next);
        setOverridesReady(true);
      }
    };

    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
        applySnapshot(snapshot);
      },
      (error) => {
        console.error('Could not load live product overrides:', error);
        void getDocsFromServer(liveQuery)
          .then((serverSnap) => {
            applySnapshot(serverSnap);
          })
          .catch(() => {
            showToast(
              `Could not load saved prices: ${extractReadableFirestoreError(error)}`,
              'error'
            );
          });
      }
    );
    return unsubscribe;
  }, [showToast]);

  // Subscribe to live public catalog categories & sub-categories from Firestore
  useEffect(() => {
    const catQuery = query(
      collection(db, 'catalogCategories'),
      where('sortOrder', '>=', 0),
      limit(100)
    );
    const unsubscribe = onSnapshot(
      catQuery,
      (snapshot) => {
        const next: Record<string, CatalogCategoryDoc> = {};
        snapshot.forEach((snap) => {
          const data = snap.data() as CatalogCategoryDoc;
          next[snap.id] = { ...data, slug: snap.id };
        });
        catalogCategoriesMapRef.current = next;
        setCatalogCategoriesMap(next);
        if (!snapshot.metadata.fromCache) {
          writeCachedMap(CATEGORIES_CACHE_KEY, next);
        }
      },
      (error) => {
        console.error('Could not load live catalog categories:', error);
      }
    );
    return unsubscribe;
  }, []);

  const deletedCategorySlugs = useMemo(() => {
    const set = new Set<string>();
    Object.values(catalogCategoriesMap).forEach((cat) => {
      if (cat.isDeleted) set.add(cat.slug);
    });
    return set;
  }, [catalogCategoriesMap]);

  const offlineCategorySlugs = useMemo(() => {
    const set = new Set<string>();
    Object.values(catalogCategoriesMap).forEach((cat) => {
      if (cat.isOffline && !cat.isDeleted) set.add(cat.slug);
    });
    return set;
  }, [catalogCategoriesMap]);

  const adminProducts = useMemo<Product[]>(() => {
    const mergedBase = BASE_PRODUCTS.filter((p) => !overridesMap[p.id]?.isDeleted).map((p) =>
      mergeProductWithOverride(p, overridesMap[p.id])
    );
    const customProducts = Object.values(overridesMap)
      .filter((ov) => ov.isCustom && !ov.isDeleted)
      .map((ov) => buildCustomProductFromOverride(ov));
    const active = filterActiveProducts([...mergedBase, ...customProducts]).filter(
      (p) => !deletedCategorySlugs.has(p.category)
    );
    return sortDrinksBySize(active);
  }, [overridesMap, deletedCategorySlugs]);

  const products = useMemo<Product[]>(() => {
    return adminProducts.filter(
      (p) => !p.isOffline && !offlineCategorySlugs.has(p.category)
    );
  }, [adminProducts, offlineCategorySlugs]);

  const adminCategories = useMemo<CategoryInfo[]>(() => {
    const mergedBase: CategoryInfo[] = [];
    BASE_CATEGORIES.forEach((cat, idx) => {
      const ov = catalogCategoriesMap[cat.slug];
      if (ov?.isDeleted) return;
      const comingSoon = isCategoryComingSoon(cat.slug);
      const catItems = adminProducts.filter((p) => p.category === cat.slug);
      mergedBase.push({
        ...cat,
        name: ov?.name ?? cat.name,
        shortName: ov?.shortName ?? cat.shortName,
        tagline: ov?.tagline ?? cat.tagline,
        description: ov?.description ?? cat.description,
        image: ov?.image ?? cat.image,
        subCategories: ov?.subCategories ?? cat.subCategories ?? [],
        comingSoon,
        isOffline: Boolean(ov?.isOffline),
        itemCount: comingSoon ? 0 : catItems.length,
        startingPrice:
          catItems.length > 0 ? Math.min(...catItems.map((p) => p.price)) : cat.startingPrice,
        isCustom: false,
        sortOrder: ov?.sortOrder ?? (idx + 1) * 10,
      });
    });

    const customCats: CategoryInfo[] = Object.values(catalogCategoriesMap)
      .filter((ov) => ov.isCustom && !ov.isDeleted)
      .map((ov) => {
        const comingSoon = isCategoryComingSoon(ov.slug);
        const catItems = adminProducts.filter((p) => p.category === ov.slug);
        return {
          slug: ov.slug,
          name: ov.name,
          shortName: ov.shortName || ov.name,
          tagline: ov.tagline || '',
          description: ov.description || '',
          image: ov.image,
          subCategories: ov.subCategories || [],
          comingSoon,
          isOffline: Boolean(ov.isOffline),
          itemCount: comingSoon ? 0 : catItems.length,
          startingPrice: catItems.length > 0 ? Math.min(...catItems.map((p) => p.price)) : 0,
          isCustom: true,
          sortOrder: ov.sortOrder ?? 100,
        };
      });

    return [...mergedBase, ...customCats].sort(
      (a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100)
    );
  }, [catalogCategoriesMap, adminProducts]);

  const categories = useMemo<CategoryInfo[]>(() => {
    return adminCategories
      .filter((cat) => !cat.isOffline)
      .map((cat) => {
        const visibleItems = products.filter((p) => p.category === cat.slug);
        return {
          ...cat,
          itemCount: cat.comingSoon ? 0 : visibleItems.length,
          startingPrice:
            visibleItems.length > 0
              ? Math.min(...visibleItems.map((p) => p.price))
              : cat.startingPrice,
        };
      });
  }, [adminCategories, products]);

  const deletedBaseCategories = useMemo<CategoryInfo[]>(
    () => BASE_CATEGORIES.filter((cat) => catalogCategoriesMap[cat.slug]?.isDeleted),
    [catalogCategoriesMap]
  );

  const getProductById = useCallback(
    (id: string) => products.find((p) => p.id === id),
    [products]
  );

  const getProductBySlug = useCallback(
    (slug: string) => products.find((p) => p.slug === slug),
    [products]
  );

  const ensureActiveProductsSeeded = useCallback(async (): Promise<{
    seeded: number;
    error?: string;
  }> => {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      return { seeded: 0, error: 'Admin sign-in is required to sync products.' };
    }

    const activeCatalog = filterActiveProducts(BASE_PRODUCTS).filter(
      (p) => Number.isFinite(p.price) && p.price > 0
    );
    const missing = activeCatalog.filter((p) => !overridesMapRef.current[p.id]);
    if (missing.length === 0) {
      return { seeded: 0 };
    }

    try {
      const seededEntries: Record<string, ProductOverride> = {};
      const nowIso = new Date().toISOString();

      for (const p of missing) {
        const productId = p.id.trim();
        if (!PRODUCT_LIMITS.idPattern.test(productId) || productId.length > PRODUCT_LIMITS.idMaxLength) {
          continue;
        }
        const docRef = doc(db, 'productOverrides', productId);
        // Skip if document already exists on server (never overwrite saved edits)
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          continue;
        }

        const name = p.name.trim().slice(0, PRODUCT_LIMITS.nameMaxLength);
        const serving = p.serving.trim().slice(0, PRODUCT_LIMITS.servingMaxLength);
        const price = Math.round(Number(p.price));
        const compareAtRaw = p.compareAtPrice !== undefined ? Math.round(Number(p.compareAtPrice)) : 0;
        const compareAtPrice =
          Number.isFinite(compareAtRaw) && compareAtRaw >= 0
            ? Math.min(compareAtRaw, PRODUCT_LIMITS.priceMax)
            : 0;
        const description = p.description.trim().slice(0, PRODUCT_LIMITS.descriptionMaxLength);
        const subCategory = (p.subCategory || '').trim().slice(0, PRODUCT_LIMITS.subCategoryMaxLength);
        const category = p.category.trim().slice(0, PRODUCT_LIMITS.categoryMaxLength);
        const categoryLabel = p.categoryLabel.trim().slice(0, PRODUCT_LIMITS.categoryLabelMaxLength);
        const prepTime = (p.prepTime || '').trim().slice(0, PRODUCT_LIMITS.prepTimeMaxLength);
        const badge = (
          p.badge && (PRODUCT_BADGES as string[]).includes(p.badge) ? p.badge : ''
        ) as ProductBadge | '';
        const image = p.image.trim().slice(0, PRODUCT_LIMITS.imageMaxLength);
        const inStock = Boolean(p.inStock);

        await setDoc(docRef, {
          productId,
          name,
          serving,
          price,
          compareAtPrice,
          description,
          category,
          categoryLabel,
          prepTime,
          subCategory,
          badge,
          image,
          inStock,
          isEdited: false,
          isDeleted: false,
          updatedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        seededEntries[productId] = {
          productId,
          name,
          serving,
          price,
          compareAtPrice,
          description,
          category,
          categoryLabel,
          prepTime,
          subCategory,
          badge,
          image,
          inStock,
          isEdited: false,
          isDeleted: false,
          updatedBy: uid,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
      }

      if (Object.keys(seededEntries).length > 0) {
        // Merge seeded baselines without ever overwriting any existing override
        const nextMap = { ...seededEntries, ...overridesMapRef.current };
        overridesMapRef.current = nextMap;
        setLiveProductOverrides(nextMap);
        setOverridesMap(nextMap);
        writeCachedMap(OVERRIDES_CACHE_KEY, nextMap);
      }

      return { seeded: Object.keys(seededEntries).length };
    } catch (error) {
      const readable = extractReadableFirestoreError(error);
      try {
        handleFirestoreError(error, OperationType.WRITE, 'productOverrides');
      } catch {
        // Structured diagnostics already logged
      }
      showToast(`Could not sync all products to database: ${readable}`, 'error');
      return { seeded: 0, error: readable };
    }
  }, [showToast]);

  const saveProductOverride = useCallback(
    async (input: ProductOverrideInput) => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        throw new Error('Please sign in with the admin Google account first.');
      }

      const productId = input.productId.trim();
      const name = input.name.trim().slice(0, PRODUCT_LIMITS.nameMaxLength);
      const serving = input.serving.trim().slice(0, PRODUCT_LIMITS.servingMaxLength);
      const price = Math.round(Number(input.price));
      const compareAtRaw = input.compareAtPrice !== undefined ? Math.round(Number(input.compareAtPrice)) : 0;
      const compareAtPrice = Number.isFinite(compareAtRaw) && compareAtRaw >= 0 ? Math.min(compareAtRaw, PRODUCT_LIMITS.priceMax) : 0;
      const description = input.description.trim().slice(0, PRODUCT_LIMITS.descriptionMaxLength);
      const subCategory = (input.subCategory || '').trim().slice(0, PRODUCT_LIMITS.subCategoryMaxLength);
      const badge = (input.badge && (PRODUCT_BADGES as string[]).includes(input.badge) ? input.badge : '') as ProductBadge | '';
      const image = input.image.trim();
      const inStock = input.inStock !== undefined ? Boolean(input.inStock) : true;
      const existingOv = overridesMapRef.current[productId];
      const baseProd = BASE_PRODUCTS.find((p) => p.id === productId);
      const category = (input.category || existingOv?.category || baseProd?.category || '').trim().slice(0, PRODUCT_LIMITS.categoryMaxLength);
      const matchedCat =
        catalogCategoriesMapRef.current[category] ||
        BASE_CATEGORIES.find((c) => c.slug === category);
      const categoryLabel = (
        input.categoryLabel ||
        matchedCat?.name ||
        existingOv?.categoryLabel ||
        baseProd?.categoryLabel ||
        category
      ).trim().slice(0, PRODUCT_LIMITS.categoryLabelMaxLength);
      const prepTime = (
        input.prepTime !== undefined
          ? input.prepTime
          : existingOv?.prepTime ?? baseProd?.prepTime ?? ''
      )
        .trim()
        .slice(0, PRODUCT_LIMITS.prepTimeMaxLength);
      const isCustom = Boolean(existingOv?.isCustom);
      const slug = existingOv?.slug || baseProd?.slug || productId;

      if (!PRODUCT_LIMITS.idPattern.test(productId) || productId.length > PRODUCT_LIMITS.idMaxLength) {
        throw new Error('Invalid product ID.');
      }
      if (name.length < PRODUCT_LIMITS.nameMinLength) {
        throw new Error('Product name must be at least 2 characters.');
      }
      if (serving.length < PRODUCT_LIMITS.servingMinLength) {
        throw new Error('Size / serving is required.');
      }
      if (!Number.isFinite(price) || price < PRODUCT_LIMITS.priceMin || price > PRODUCT_LIMITS.priceMax) {
        throw new Error(`Price must be between Rs. ${PRODUCT_LIMITS.priceMin} and Rs. ${PRODUCT_LIMITS.priceMax}.`);
      }
      if (description.length < PRODUCT_LIMITS.descriptionMinLength) {
        throw new Error('Description must be at least 5 characters.');
      }
      if (!isValidImageValue(image)) {
        throw new Error('Please upload a valid photo or enter a valid image URL/path.');
      }

      const existingOverrideForOffline = overridesMapRef.current[productId];
      const isOffline =
        input.isOffline !== undefined
          ? Boolean(input.isOffline)
          : Boolean(existingOverrideForOffline?.isOffline);

      const docPath = `productOverrides/${productId}`;
      const docRef = doc(db, 'productOverrides', productId);
      const updatePayload: Record<string, unknown> = {
        name,
        serving,
        price,
        compareAtPrice,
        description,
        subCategory,
        prepTime,
        badge,
        image,
        inStock,
        isEdited: true,
        isDeleted: false,
        isOffline,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      };
      if (category) {
        updatePayload.category = category;
        updatePayload.categoryLabel = categoryLabel;
      }
      if (isCustom) {
        updatePayload.isCustom = true;
        updatePayload.slug = slug;
      }
      const createPayload = {
        productId,
        ...updatePayload,
        createdAt: serverTimestamp(),
      };

      let op: OperationType = OperationType.CREATE;
      let existsInDb = false;
      let existingCreatedAt: unknown;

      try {
        const existingSnap = await getDoc(docRef);
        existsInDb = existingSnap.exists();
        existingCreatedAt = existsInDb ? existingSnap.data()?.createdAt : undefined;
        op = existsInDb ? OperationType.UPDATE : OperationType.CREATE;

        if (existsInDb) {
          try {
            await updateDoc(docRef, updatePayload);
          } catch (updateError) {
            const code = (updateError as { code?: string })?.code || '';
            if (code === 'not-found') {
              op = OperationType.CREATE;
              existsInDb = false;
              await setDoc(docRef, createPayload);
            } else {
              throw updateError;
            }
          }
        } else {
          try {
            await setDoc(docRef, createPayload);
          } catch (createError) {
            const code = (createError as { code?: string })?.code || '';
            if (code === 'already-exists' || code === 'permission-denied') {
              op = OperationType.UPDATE;
              existsInDb = true;
              await updateDoc(docRef, updatePayload);
            } else {
              throw createError;
            }
          }
        }

        // Confirm saved record directly from Firestore server before reporting success
        const verifiedSnap = await getDocFromServer(docRef);
        if (!verifiedSnap.exists()) {
          throw new Error('Could not verify saved product on the server. Please try again.');
        }
        const verifiedData = verifiedSnap.data() as ProductOverride;
        const savedOverride: ProductOverride = {
          ...verifiedData,
          productId,
          name,
          serving,
          price,
          compareAtPrice,
          description,
          category: category || verifiedData.category,
          categoryLabel: categoryLabel || verifiedData.categoryLabel,
          prepTime,
          slug: isCustom ? slug : verifiedData.slug,
          subCategory,
          badge,
          image,
          inStock,
          isEdited: true,
          isCustom: Boolean(isCustom || verifiedData.isCustom),
          isDeleted: false,
          isOffline,
          updatedBy: uid,
          createdAt: verifiedData.createdAt ?? (existsInDb && existingCreatedAt ? existingCreatedAt : new Date().toISOString()),
          updatedAt: verifiedData.updatedAt ?? new Date().toISOString(),
        };
        const nextMap = { ...overridesMapRef.current, [productId]: savedOverride };
        overridesMapRef.current = nextMap;
        setLiveProductOverrides(nextMap);
        setOverridesMap(nextMap);
        writeCachedMap(OVERRIDES_CACHE_KEY, nextMap);

        showToast('Saved successfully');
      } catch (error) {
        const readable = extractReadableFirestoreError(error);
        try {
          handleFirestoreError(error, op, docPath);
        } catch {
          // Structured diagnostics already logged
        }
        throw new Error(readable);
      }
    },
    [showToast]
  );

  const addProduct = useCallback(
    async (input: NewProductInput): Promise<string> => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        throw new Error('Please sign in with the admin Google account first.');
      }

      const name = input.name.trim().slice(0, PRODUCT_LIMITS.nameMaxLength);
      const serving = input.serving.trim().slice(0, PRODUCT_LIMITS.servingMaxLength);
      const price = Math.round(Number(input.price));
      const compareAtRaw = input.compareAtPrice !== undefined ? Math.round(Number(input.compareAtPrice)) : 0;
      const compareAtPrice =
        Number.isFinite(compareAtRaw) && compareAtRaw >= 0
          ? Math.min(compareAtRaw, PRODUCT_LIMITS.priceMax)
          : 0;
      const description = input.description.trim().slice(0, PRODUCT_LIMITS.descriptionMaxLength);
      const category = input.category.trim().slice(0, PRODUCT_LIMITS.categoryMaxLength);
      const matchedCat =
        catalogCategoriesMapRef.current[category] ||
        BASE_CATEGORIES.find((c) => c.slug === category);
      const categoryLabel = (input.categoryLabel || matchedCat?.name || category)
        .trim()
        .slice(0, PRODUCT_LIMITS.categoryLabelMaxLength);
      const subCategory = (input.subCategory || '').trim().slice(0, PRODUCT_LIMITS.subCategoryMaxLength);
      const badge = (
        input.badge && (PRODUCT_BADGES as string[]).includes(input.badge) ? input.badge : ''
      ) as ProductBadge | '';
      const image = input.image.trim();
      const inStock = input.inStock !== undefined ? Boolean(input.inStock) : true;
      const prepTime = (input.prepTime || '20 min').trim().slice(0, PRODUCT_LIMITS.prepTimeMaxLength);

      if (name.length < PRODUCT_LIMITS.nameMinLength) {
        throw new Error('Product name must be at least 2 characters.');
      }
      if (serving.length < PRODUCT_LIMITS.servingMinLength) {
        throw new Error('Size / serving is required.');
      }
      if (!category) {
        throw new Error('Please select a category.');
      }
      if (!Number.isFinite(price) || price < PRODUCT_LIMITS.priceMin || price > PRODUCT_LIMITS.priceMax) {
        throw new Error(`Price must be between Rs. ${PRODUCT_LIMITS.priceMin} and Rs. ${PRODUCT_LIMITS.priceMax}.`);
      }
      if (description.length < PRODUCT_LIMITS.descriptionMinLength) {
        throw new Error('Description must be at least 5 characters.');
      }
      if (!isValidImageValue(image)) {
        throw new Error('Please upload a product photo or enter a valid image URL/path.');
      }

      const baseSlug = toCatalogSlug(name) || 'item';
      const existingIds = new Set([
        ...BASE_PRODUCTS.map((p) => p.id),
        ...Object.keys(overridesMapRef.current),
      ]);
      let productId = `custom-${baseSlug}`;
      if (existingIds.has(productId)) {
        productId = `custom-${baseSlug}-${Date.now().toString(36).slice(-5)}`;
      }
      productId = productId.slice(0, PRODUCT_LIMITS.idMaxLength);

      const docPath = `productOverrides/${productId}`;
      const docRef = doc(db, 'productOverrides', productId);
      const createPayload = {
        productId,
        slug: productId,
        name,
        serving,
        price,
        compareAtPrice,
        description,
        category,
        categoryLabel,
        subCategory,
        badge,
        image,
        inStock,
        prepTime,
        isEdited: true,
        isCustom: true,
        isDeleted: false,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(docRef, createPayload);
        const nowIso = new Date().toISOString();
        const savedOverride: ProductOverride = {
          productId,
          slug: productId,
          name,
          serving,
          price,
          compareAtPrice,
          description,
          category,
          categoryLabel,
          subCategory,
          badge,
          image,
          inStock,
          prepTime,
          isEdited: true,
          isCustom: true,
          isDeleted: false,
          updatedBy: uid,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        const nextMap = { ...overridesMapRef.current, [productId]: savedOverride };
        overridesMapRef.current = nextMap;
        setLiveProductOverrides(nextMap);
        setOverridesMap(nextMap);
        writeCachedMap(OVERRIDES_CACHE_KEY, nextMap);
        showToast('Saved successfully');
        return productId;
      } catch (error) {
        const readable = extractReadableFirestoreError(error);
        try {
          handleFirestoreError(error, OperationType.CREATE, docPath);
        } catch {
          // Structured diagnostics already logged
        }
        throw new Error(readable);
      }
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        throw new Error('Please sign in with the admin Google account first.');
      }

      const existingOv = overridesMapRef.current[productId];
      const baseProd = BASE_PRODUCTS.find((p) => p.id === productId);
      const docPath = `productOverrides/${productId}`;
      const docRef = doc(db, 'productOverrides', productId);

      try {
        if (existingOv?.isCustom && !baseProd) {
          await deleteDoc(docRef);
          const nextMap = { ...overridesMapRef.current };
          delete nextMap[productId];
          overridesMapRef.current = nextMap;
          setLiveProductOverrides(nextMap);
          setOverridesMap(nextMap);
          writeCachedMap(OVERRIDES_CACHE_KEY, nextMap);
        } else {
          const fallbackName = (existingOv?.name || baseProd?.name || productId).slice(
            0,
            PRODUCT_LIMITS.nameMaxLength
          );
          const fallbackServing = (existingOv?.serving || baseProd?.serving || 'Standard').slice(
            0,
            PRODUCT_LIMITS.servingMaxLength
          );
          const fallbackPrice = Math.max(
            1,
            Math.round(Number(existingOv?.price || baseProd?.price || 1))
          );
          const fallbackDesc = (
            existingOv?.description ||
            baseProd?.description ||
            'Removed product'
          ).slice(0, PRODUCT_LIMITS.descriptionMaxLength);
          const fallbackImg = existingOv?.image || baseProd?.image || '/assets/hero-banner.webp';

          const existingSnap = await getDoc(docRef);
          const updateFields = {
            name: fallbackName,
            serving: fallbackServing,
            price: fallbackPrice,
            compareAtPrice: existingOv?.compareAtPrice ?? 0,
            description: fallbackDesc,
            subCategory: existingOv?.subCategory ?? baseProd?.subCategory ?? '',
            badge: (existingOv?.badge ?? baseProd?.badge ?? '') as ProductBadge | '',
            image: fallbackImg,
            inStock: false,
            isEdited: true,
            isDeleted: true,
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          };
          if (existingSnap.exists()) {
            await updateDoc(docRef, updateFields);
          } else {
            await setDoc(docRef, {
              productId,
              ...updateFields,
              createdAt: serverTimestamp(),
            });
          }

          const nowIso = new Date().toISOString();
          const savedOverride: ProductOverride = {
            productId,
            ...updateFields,
            isEdited: true,
            isDeleted: true,
            createdAt: existingOv?.createdAt ?? nowIso,
            updatedAt: nowIso,
          };
          const nextMap = { ...overridesMapRef.current, [productId]: savedOverride };
          overridesMapRef.current = nextMap;
          setLiveProductOverrides(nextMap);
          setOverridesMap(nextMap);
          writeCachedMap(OVERRIDES_CACHE_KEY, nextMap);
        }
        showToast('Product deleted', 'info');
      } catch (error) {
        const readable = extractReadableFirestoreError(error);
        try {
          handleFirestoreError(error, OperationType.DELETE, docPath);
        } catch {
          // Structured diagnostics already logged
        }
        throw new Error(readable);
      }
    },
    [showToast]
  );

  const resetProductOverride = useCallback(
    async (productId: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        throw new Error('Please sign in with the admin Google account first.');
      }
      const docPath = `productOverrides/${productId}`;
      try {
        await deleteDoc(doc(db, 'productOverrides', productId));
        const nextMap = { ...overridesMapRef.current };
        delete nextMap[productId];
        overridesMapRef.current = nextMap;
        setLiveProductOverrides(nextMap);
        setOverridesMap(nextMap);
        writeCachedMap(OVERRIDES_CACHE_KEY, nextMap);
        showToast('Restored product to default details', 'info');
      } catch (error) {
        const readable = extractReadableFirestoreError(error);
        try {
          handleFirestoreError(error, OperationType.DELETE, docPath);
        } catch {
          // Structured diagnostics already logged
        }
        throw new Error(readable);
      }
    },
    [showToast]
  );

  const saveCategory = useCallback(
    async (input: CategoryInput): Promise<string> => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        throw new Error('Please sign in with the admin Google account first.');
      }

      const name = input.name.trim().slice(0, PRODUCT_LIMITS.categoryLabelMaxLength);
      if (name.length < 2) {
        throw new Error('Category name must be at least 2 characters.');
      }
      const shortName = (input.shortName?.trim() || name).slice(0, 60);
      const tagline = (input.tagline?.trim() || '').slice(0, PRODUCT_LIMITS.taglineMaxLength);
      const description = (input.description?.trim() || '').slice(0, PRODUCT_LIMITS.descriptionMaxLength);
      const image = input.image.trim() || '/assets/hero-banner.webp';
      if (!isValidImageValue(image)) {
        throw new Error('Please upload a valid category photo or enter a valid image URL/path.');
      }

      const cleanedSubs: string[] = [];
      const seenSubs = new Set<string>();
      for (const raw of input.subCategories || []) {
        const s = raw.trim().slice(0, PRODUCT_LIMITS.subCategoryMaxLength);
        if (s && !seenSubs.has(s.toLowerCase())) {
          seenSubs.add(s.toLowerCase());
          cleanedSubs.push(s);
        }
      }
      if (cleanedSubs.length > PRODUCT_LIMITS.maxSubCategories) {
        throw new Error(`Maximum ${PRODUCT_LIMITS.maxSubCategories} sub-categories allowed per category.`);
      }

      let slug = (input.slug || '').trim();
      const isExisting = Boolean(
        slug &&
          (catalogCategoriesMapRef.current[slug] || BASE_CATEGORIES.some((c) => c.slug === slug))
      );
      if (!slug) {
        const base = toCatalogSlug(name) || 'category';
        slug = base;
        const usedSlugs = new Set([
          ...BASE_CATEGORIES.map((c) => c.slug),
          ...Object.keys(catalogCategoriesMapRef.current),
        ]);
        if (usedSlugs.has(slug)) {
          slug = `${base}-${Date.now().toString(36).slice(-4)}`;
        }
      }
      if (!PRODUCT_LIMITS.idPattern.test(slug) || slug.length > PRODUCT_LIMITS.idMaxLength) {
        throw new Error('Invalid category slug.');
      }

      const existingDoc = catalogCategoriesMapRef.current[slug];
      const baseCatIdx = BASE_CATEGORIES.findIndex((c) => c.slug === slug);
      const sortOrder =
        input.sortOrder !== undefined
          ? Math.max(0, Math.min(10000, Math.round(input.sortOrder)))
          : existingDoc?.sortOrder ??
            (baseCatIdx >= 0 ? (baseCatIdx + 1) * 10 : 50 + Object.keys(catalogCategoriesMapRef.current).length * 10);
      const isCustom =
        input.isCustom !== undefined
          ? Boolean(input.isCustom)
          : existingDoc?.isCustom !== undefined
            ? Boolean(existingDoc.isCustom)
            : baseCatIdx < 0;

      const isOffline =
        input.isOffline !== undefined
          ? Boolean(input.isOffline)
          : Boolean(existingDoc?.isOffline);

      const docPath = `catalogCategories/${slug}`;
      const docRef = doc(db, 'catalogCategories', slug);
      const updatePayload = {
        name,
        shortName,
        tagline,
        description,
        image,
        subCategories: cleanedSubs,
        sortOrder,
        isCustom,
        isDeleted: false,
        isOffline,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      };
      const createPayload = {
        slug,
        ...updatePayload,
        createdAt: serverTimestamp(),
      };

      let op: OperationType = isExisting ? OperationType.UPDATE : OperationType.CREATE;
      try {
        const snap = await getDoc(docRef);
        const nowIso = new Date().toISOString();
        let existingCreatedAt: unknown = nowIso;
        if (snap.exists()) {
          op = OperationType.UPDATE;
          existingCreatedAt = snap.data()?.createdAt ?? nowIso;
          await updateDoc(docRef, updatePayload);
        } else {
          op = OperationType.CREATE;
          await setDoc(docRef, createPayload);
        }

        const savedDoc: CatalogCategoryDoc = {
          slug,
          name,
          shortName,
          tagline,
          description,
          image,
          subCategories: cleanedSubs,
          sortOrder,
          isCustom,
          isDeleted: false,
          isOffline,
          updatedBy: uid,
          createdAt: existingCreatedAt,
          updatedAt: nowIso,
        };
        const nextMap = { ...catalogCategoriesMapRef.current, [slug]: savedDoc };
        catalogCategoriesMapRef.current = nextMap;
        setCatalogCategoriesMap(nextMap);
        writeCachedMap(CATEGORIES_CACHE_KEY, nextMap);

        showToast('Saved successfully');
        return slug;
      } catch (error) {
        const readable = extractReadableFirestoreError(error);
        try {
          handleFirestoreError(error, op, docPath);
        } catch {
          // Structured diagnostics already logged
        }
        throw new Error(readable);
      }
    },
    [showToast]
  );

  const setProductOffline = useCallback(
    async (productId: string, isOffline: boolean) => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        throw new Error('Please sign in with the admin Google account first.');
      }
      const cleanId = productId.trim();
      if (!PRODUCT_LIMITS.idPattern.test(cleanId) || cleanId.length > PRODUCT_LIMITS.idMaxLength) {
        throw new Error('Invalid product ID.');
      }

      const docPath = `productOverrides/${cleanId}`;
      const docRef = doc(db, 'productOverrides', cleanId);
      let op: OperationType = OperationType.UPDATE;

      try {
        const existingSnap = await getDoc(docRef);
        const nowIso = new Date().toISOString();

        if (existingSnap.exists()) {
          op = OperationType.UPDATE;
          await updateDoc(docRef, {
            isOffline: Boolean(isOffline),
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          const baseProduct = BASE_PRODUCTS.find((p) => p.id === cleanId);
          if (!baseProduct) {
            throw new Error('Product not found.');
          }
          op = OperationType.CREATE;
          const compareAtRaw =
            baseProduct.compareAtPrice !== undefined ? Math.round(Number(baseProduct.compareAtPrice)) : 0;
          const compareAtPrice =
            Number.isFinite(compareAtRaw) && compareAtRaw >= 0
              ? Math.min(compareAtRaw, PRODUCT_LIMITS.priceMax)
              : 0;
          const badge =
            baseProduct.badge && PRODUCT_BADGES.includes(baseProduct.badge) ? baseProduct.badge : '';
          await setDoc(docRef, {
            productId: cleanId,
            name: baseProduct.name.trim().slice(0, PRODUCT_LIMITS.nameMaxLength),
            serving: baseProduct.serving.trim().slice(0, PRODUCT_LIMITS.servingMaxLength),
            price: Math.max(1, Math.min(PRODUCT_LIMITS.priceMax, Math.round(Number(baseProduct.price)))),
            compareAtPrice,
            description: baseProduct.description.trim().slice(0, PRODUCT_LIMITS.descriptionMaxLength),
            category: baseProduct.category.trim().slice(0, PRODUCT_LIMITS.categoryMaxLength),
            categoryLabel: baseProduct.categoryLabel.trim().slice(0, PRODUCT_LIMITS.categoryLabelMaxLength),
            subCategory: (baseProduct.subCategory || '').trim().slice(0, PRODUCT_LIMITS.subCategoryMaxLength),
            prepTime: (baseProduct.prepTime || '').trim().slice(0, PRODUCT_LIMITS.prepTimeMaxLength),
            badge,
            image: baseProduct.image.trim(),
            inStock: Boolean(baseProduct.inStock),
            isEdited: false,
            isDeleted: false,
            isOffline: Boolean(isOffline),
            updatedBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const verifiedSnap = await getDocFromServer(docRef);
        if (!verifiedSnap.exists()) {
          throw new Error('Could not verify saved status on the server. Please try again.');
        }
        const verifiedData = verifiedSnap.data() as ProductOverride;
        const savedOverride: ProductOverride = {
          ...verifiedData,
          productId: cleanId,
          isOffline: Boolean(isOffline),
          updatedBy: uid,
          createdAt: verifiedData.createdAt ?? nowIso,
          updatedAt: verifiedData.updatedAt ?? nowIso,
        };
        const nextMap = { ...overridesMapRef.current, [cleanId]: savedOverride };
        overridesMapRef.current = nextMap;
        setLiveProductOverrides(nextMap);
        setOverridesMap(nextMap);
        writeCachedMap(OVERRIDES_CACHE_KEY, nextMap);

        showToast(
          isOffline
            ? 'Product is now Offline (hidden from customers)'
            : 'Product is now Online (visible to customers)'
        );
      } catch (error) {
        const readable = extractReadableFirestoreError(error);
        try {
          handleFirestoreError(error, op, docPath);
        } catch {
          // Structured diagnostics already logged
        }
        throw new Error(readable);
      }
    },
    [showToast]
  );

  const setCategoryOffline = useCallback(
    async (slug: string, isOffline: boolean) => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        throw new Error('Please sign in with the admin Google account first.');
      }
      const cleanSlug = slug.trim();
      if (!PRODUCT_LIMITS.idPattern.test(cleanSlug) || cleanSlug.length > PRODUCT_LIMITS.idMaxLength) {
        throw new Error('Invalid category slug.');
      }

      const docPath = `catalogCategories/${cleanSlug}`;
      const docRef = doc(db, 'catalogCategories', cleanSlug);
      let op: OperationType = OperationType.UPDATE;

      try {
        const existingSnap = await getDoc(docRef);
        const nowIso = new Date().toISOString();

        if (existingSnap.exists()) {
          op = OperationType.UPDATE;
          await updateDoc(docRef, {
            isOffline: Boolean(isOffline),
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          const baseIdx = BASE_CATEGORIES.findIndex((c) => c.slug === cleanSlug);
          const baseCat = baseIdx >= 0 ? BASE_CATEGORIES[baseIdx] : undefined;
          if (!baseCat) {
            throw new Error('Category not found.');
          }
          op = OperationType.CREATE;
          await setDoc(docRef, {
            slug: cleanSlug,
            name: baseCat.name.trim().slice(0, PRODUCT_LIMITS.categoryLabelMaxLength),
            shortName: baseCat.shortName.trim().slice(0, 60),
            tagline: (baseCat.tagline || '').trim().slice(0, PRODUCT_LIMITS.taglineMaxLength),
            description: (baseCat.description || '').trim().slice(0, PRODUCT_LIMITS.descriptionMaxLength),
            image: baseCat.image.trim(),
            subCategories: (baseCat.subCategories || []).slice(0, PRODUCT_LIMITS.maxSubCategories),
            sortOrder: (baseIdx + 1) * 10,
            isCustom: false,
            isDeleted: false,
            isOffline: Boolean(isOffline),
            updatedBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const verifiedSnap = await getDocFromServer(docRef);
        if (!verifiedSnap.exists()) {
          throw new Error('Could not verify saved status on the server. Please try again.');
        }
        const verifiedData = verifiedSnap.data() as CatalogCategoryDoc;
        const savedDoc: CatalogCategoryDoc = {
          ...verifiedData,
          slug: cleanSlug,
          isOffline: Boolean(isOffline),
          updatedBy: uid,
          createdAt: verifiedData.createdAt ?? nowIso,
          updatedAt: verifiedData.updatedAt ?? nowIso,
        };
        const nextMap = { ...catalogCategoriesMapRef.current, [cleanSlug]: savedDoc };
        catalogCategoriesMapRef.current = nextMap;
        setCatalogCategoriesMap(nextMap);
        writeCachedMap(CATEGORIES_CACHE_KEY, nextMap);

        showToast(
          isOffline
            ? 'Category is now Offline (hidden from customers)'
            : 'Category is now Online (visible to customers)'
        );
      } catch (error) {
        const readable = extractReadableFirestoreError(error);
        try {
          handleFirestoreError(error, op, docPath);
        } catch {
          // Structured diagnostics already logged
        }
        throw new Error(readable);
      }
    },
    [showToast]
  );

  const deleteCategory = useCallback(
    async (slug: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        throw new Error('Please sign in with the admin Google account first.');
      }

      const existingDoc = catalogCategoriesMapRef.current[slug];
      const baseCat = BASE_CATEGORIES.find((c) => c.slug === slug);
      const docPath = `catalogCategories/${slug}`;
      const docRef = doc(db, 'catalogCategories', slug);

      try {
        if (existingDoc?.isCustom && !baseCat) {
          await deleteDoc(docRef);
          const nextMap = { ...catalogCategoriesMapRef.current };
          delete nextMap[slug];
          catalogCategoriesMapRef.current = nextMap;
          setCatalogCategoriesMap(nextMap);
          writeCachedMap(CATEGORIES_CACHE_KEY, nextMap);
        } else {
          const baseIdx = BASE_CATEGORIES.findIndex((c) => c.slug === slug);
          const payload = {
            name: (existingDoc?.name || baseCat?.name || slug).slice(0, PRODUCT_LIMITS.categoryLabelMaxLength),
            shortName: (existingDoc?.shortName || baseCat?.shortName || slug).slice(0, 60),
            tagline: (existingDoc?.tagline || baseCat?.tagline || '').slice(0, PRODUCT_LIMITS.taglineMaxLength),
            description: (existingDoc?.description || baseCat?.description || '').slice(0, PRODUCT_LIMITS.descriptionMaxLength),
            image: existingDoc?.image || baseCat?.image || '/assets/hero-banner.webp',
            subCategories: existingDoc?.subCategories || baseCat?.subCategories || [],
            sortOrder: existingDoc?.sortOrder ?? (baseIdx >= 0 ? (baseIdx + 1) * 10 : 100),
            isCustom: false,
            isDeleted: true,
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          };
          const snap = await getDoc(docRef);
          if (snap.exists()) {
            await updateDoc(docRef, payload);
          } else {
            await setDoc(docRef, { slug, ...payload, createdAt: serverTimestamp() });
          }

          const nowIso = new Date().toISOString();
          const savedDoc: CatalogCategoryDoc = {
            slug,
            ...payload,
            createdAt: existingDoc?.createdAt ?? nowIso,
            updatedAt: nowIso,
          };
          const nextMap = { ...catalogCategoriesMapRef.current, [slug]: savedDoc };
          catalogCategoriesMapRef.current = nextMap;
          setCatalogCategoriesMap(nextMap);
          writeCachedMap(CATEGORIES_CACHE_KEY, nextMap);
        }
        showToast('Category deleted', 'info');
      } catch (error) {
        const readable = extractReadableFirestoreError(error);
        try {
          handleFirestoreError(error, OperationType.DELETE, docPath);
        } catch {
          // Structured diagnostics already logged
        }
        throw new Error(readable);
      }
    },
    [showToast]
  );

  const restoreCategory = useCallback(
    async (slug: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        throw new Error('Please sign in with the admin Google account first.');
      }
      const existingDoc = catalogCategoriesMapRef.current[slug];
      const baseCat = BASE_CATEGORIES.find((c) => c.slug === slug);
      if (!baseCat) return;
      await saveCategory({
        slug,
        name: existingDoc?.name || baseCat.name,
        shortName: existingDoc?.shortName || baseCat.shortName,
        tagline: existingDoc?.tagline || baseCat.tagline,
        description: existingDoc?.description || baseCat.description,
        image: existingDoc?.image || baseCat.image,
        subCategories: existingDoc?.subCategories || baseCat.subCategories || [],
        sortOrder: existingDoc?.sortOrder,
        isCustom: false,
      });
    },
    [saveCategory]
  );

  const renameSubCategory = useCallback(
    async (categorySlug: string, oldName: string, newName: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        throw new Error('Please sign in with the admin Google account first.');
      }
      const trimmedNew = newName.trim().slice(0, PRODUCT_LIMITS.subCategoryMaxLength);
      if (!trimmedNew) {
        throw new Error('Sub-category name cannot be empty.');
      }

      const cat = categories.find((c) => c.slug === categorySlug);
      if (!cat) {
        throw new Error('Category not found.');
      }

      const nextSubs = (cat.subCategories || []).map((s) => (s === oldName ? trimmedNew : s));
      if (!nextSubs.includes(trimmedNew)) {
        nextSubs.push(trimmedNew);
      }

      await saveCategory({
        slug: cat.slug,
        name: cat.name,
        shortName: cat.shortName,
        tagline: cat.tagline,
        description: cat.description,
        image: cat.image,
        subCategories: nextSubs,
        sortOrder: cat.sortOrder,
        isCustom: cat.isCustom,
      });

      // Also move products in this category that still carry oldName
      const affected = products.filter(
        (p) => p.category === categorySlug && p.subCategory === oldName
      );
      for (const p of affected) {
        await saveProductOverride({
          productId: p.id,
          name: p.name,
          serving: p.serving,
          price: p.price,
          compareAtPrice: p.compareAtPrice,
          description: p.description,
          category: p.category,
          categoryLabel: p.categoryLabel,
          prepTime: p.prepTime,
          subCategory: trimmedNew,
          badge: p.badge || '',
          image: p.image,
          inStock: p.inStock,
        });
      }
    },
    [categories, products, saveCategory, saveProductOverride]
  );

  useEffect(() => {
    if (!toast) return;
    const duration = toast.tone === 'error' ? 6000 : 2800;
    const timer = window.setTimeout(() => setToast(null), duration);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Sync hash routing for seamless static/Hostinger deployment
  useEffect(() => {
    const handleHashChange = () => {
      const next = readHashPath();
      if (!skipNextHashPushRef.current && next !== currentPathRef.current) {
        historyRef.current.push(currentPathRef.current);
        if (historyRef.current.length > 50) {
          historyRef.current.shift();
        }
      }
      skipNextHashPushRef.current = false;
      currentPathRef.current = next;
      setCurrentPath(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Update SEO document title, meta tags & canonical URL on route change
  useEffect(() => {
    const meta = getSeoMeta(currentPath, products);
    document.title = meta.title;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) {
      descTag.setAttribute('content', meta.description);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', meta.title);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) {
      ogDesc.setAttribute('content', meta.description);
    }
    const twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle) {
      twTitle.setAttribute('content', meta.title);
    }
    const twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc) {
      twDesc.setAttribute('content', meta.description);
    }
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);
    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', canonicalUrl);
  }, [currentPath, products]);

  // Close overlays on Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setCartDrawerOpen(false);
        setAccountDrawerOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    const isBlockedComingSoon =
      (isCategoryComingSoon('grocery') &&
        (normalized === '/grocery' || normalized.startsWith('/grocery/'))) ||
      (isCategoryComingSoon('butter-desi-ghee') &&
        (normalized === '/butter-desi-ghee' || normalized.startsWith('/butter-desi-ghee/')));
    if (isBlockedComingSoon) {
      return;
    }
    if (normalized !== currentPathRef.current) {
      historyRef.current.push(currentPathRef.current);
      if (historyRef.current.length > 50) {
        historyRef.current.shift();
      }
    }
    if (window.location.hash !== `#${normalized}`) {
      skipNextHashPushRef.current = true;
      window.location.hash = `#${normalized}`;
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    currentPathRef.current = normalized;
    setCurrentPath(normalized);
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setCartDrawerOpen(false);
    setAccountDrawerOpen(false);
  }, []);

  const goBack = useCallback(() => {
    let target: string | undefined;
    while (historyRef.current.length > 0) {
      const candidate = historyRef.current.pop();
      if (candidate && candidate !== currentPathRef.current) {
        target = candidate;
        break;
      }
    }
    const next = target || '/';
    if (next !== currentPathRef.current) {
      if (window.location.hash !== `#${next}`) {
        skipNextHashPushRef.current = true;
        window.location.hash = `#${next}`;
      }
      currentPathRef.current = next;
      setCurrentPath(next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setCartDrawerOpen(false);
    setAccountDrawerOpen(false);
  }, []);

  const cartSummary = useMemo(
    () => calculateCartSummary(cart, promoCode),
    [cart, promoCode, overridesMap]
  );
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const addToCart = useCallback(
    (
      productOrId: string | { id: string },
      optionsOrQty?:
        | number
        | {
            quantity?: number;
            spiceLevel?: SpiceLevel;
            weight?: WeightOption;
            notes?: string;
            openDrawer?: boolean;
          }
    ) => {
      const productId = typeof productOrId === 'string' ? productOrId : productOrId?.id;
      if (!productId) return;
      const product = getProductById(productId);
      if (!product) return;
      if (!product.inStock) {
        showToast(`${product.name} is currently out of stock`, 'error');
        return;
      }

      const options =
        typeof optionsOrQty === 'number'
          ? { quantity: optionsOrQty, openDrawer: true }
          : optionsOrQty;

      const quantity = Math.max(1, options?.quantity ?? 1);
      const spiceLevel = options?.spiceLevel ?? product.defaultSpice;
      const selectedWeight = options?.weight ?? product.weightOptions?.[0];
      const specialInstructions = options?.notes?.trim() || undefined;
      const cartKey = buildCartKey(
        productId,
        spiceLevel,
        specialInstructions,
        selectedWeight?.id
      );

      setCart((prev) => {
        const idx = prev.findIndex((i) => i.cartKey === cartKey);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity };
          return copy;
        }
        return [
          ...prev,
          {
            cartKey,
            productId,
            quantity,
            spiceLevel,
            selectedAddOns: [],
            ...(selectedWeight ? { selectedWeight } : {}),
            specialInstructions,
          },
        ];
      });

      const displayName = formatCartItemName(product.name, selectedWeight, product.cartDisplayName);
      showToast(`Added ${displayName} to your cart`);
      if (options?.openDrawer) {
        setCartDrawerOpen(true);
      }
    },
    [getProductById, setCart, showToast]
  );

  const removeFromCart = useCallback(
    (cartKey: string) => {
      setCart((prev) => prev.filter((i) => i.cartKey !== cartKey));
      showToast('Item removed from cart', 'info');
    },
    [setCart, showToast]
  );

  const updateCartQuantity = useCallback(
    (cartKey: string, delta: number) => {
      setCart((prev) =>
        prev
          .map((item) =>
            item.cartKey === cartKey ? { ...item, quantity: item.quantity + delta } : item
          )
          .filter((item) => item.quantity > 0)
      );
    },
    [setCart]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setPromoCode('');
  }, [setCart, setPromoCode]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const product = getProductById(productId);
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          showToast(product ? `Removed ${product.name} from favorites` : 'Removed from favorites', 'info');
          return prev.filter((id) => id !== productId);
        }
        showToast(product ? `Saved ${product.name} to favorites` : 'Saved to favorites');
        return [...prev, productId];
      });
    },
    [getProductById, setWishlist, showToast]
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const updateProfile = useCallback(
    (next: CustomerProfile) => {
      setProfile(next);
      showToast('Account details saved');
    },
    [setProfile, showToast]
  );

  const placeOrder = useCallback(
    (payload: {
      id?: string;
      customer: CustomerProfile;
      paymentMethod: OrderRecord['paymentMethod'];
      notes?: string;
      fulfillmentType?: 'pickup' | 'delivery';
    }): OrderRecord => {
      const fulfillmentType = payload.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
      const summary = calculateCartSummary(cart, promoCode, fulfillmentType);
      const deliveryFee = summary.deliveryFee;
      const total = summary.total;
      const order: OrderRecord = {
        id: payload.id || generateOrderId(),
        createdAt: new Date().toISOString(),
        items: [...cart],
        subtotal: summary.subtotal,
        discount: summary.discount,
        promoCode: promoCode.trim().toUpperCase() || undefined,
        deliveryFee,
        freeRaitaIncluded: summary.freeRaitaIncluded,
        total,
        customer: payload.customer,
        paymentMethod: payload.paymentMethod,
        notes: payload.notes?.trim() || undefined,
        estimatedMinutes: STORE_CONFIG.delivery.estimatedWindow,
      };

      setOrders((prev) => [order, ...prev].slice(0, 20));
      setLastOrder(order);
      setProfile(payload.customer);
      setCart([]);
      setPromoCode('');
      return order;
    },
    [cart, promoCode, setCart, setLastOrder, setOrders, setProfile, setPromoCode]
  );

  const reorder = useCallback(
    (order: OrderRecord) => {
      setCart(order.items);
      showToast(`Loaded items from Order ${order.id}`);
      setAccountDrawerOpen(false);
      setCartDrawerOpen(true);
    },
    [setCart, showToast]
  );

  return (
    <StoreContext.Provider
      value={{
        currentPath,
        navigate,
        goBack,
        products,
        categories,
        adminProducts,
        adminCategories,
        overridesMap,
        overridesReady,
        catalogCategoriesMap,
        deletedBaseCategories,
        getProductById,
        getProductBySlug,
        ensureActiveProductsSeeded,
        saveProductOverride,
        setProductOffline,
        addProduct,
        deleteProduct,
        resetProductOverride,
        saveCategory,
        setCategoryOffline,
        deleteCategory,
        restoreCategory,
        renameSubCategory,
        cart,
        cartCount,
        cartSummary,
        promoCode,
        setPromoCode,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        wishlist,
        toggleWishlist,
        isWishlisted,
        profile,
        updateProfile,
        orders,
        lastOrder,
        placeOrder,
        reorder,
        isSearchOpen,
        setSearchOpen,
        isCartDrawerOpen,
        setCartDrawerOpen,
        isAccountDrawerOpen,
        setAccountDrawerOpen,
        isMobileMenuOpen,
        setMobileMenuOpen,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
