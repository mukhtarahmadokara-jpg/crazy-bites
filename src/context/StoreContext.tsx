import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CartItem,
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
import { buildCartKey, calculateCartSummary, formatCartItemName, generateOrderId } from '../utils/format';
import {
  CATEGORIES as BASE_CATEGORIES,
  PRODUCTS as BASE_PRODUCTS,
  mergeProductWithOverride,
  setLiveProductOverrides,
} from '../data/menuData';
import { STORE_CONFIG } from '../data/storeConfig';
import { filterActiveProducts, isCategoryComingSoon } from '../utils/availability';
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
  subCategory?: string;
  badge?: ProductBadge | '';
  image: string;
  inStock?: boolean;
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
  overridesMap: Record<string, ProductOverride>;
  overridesReady: boolean;
  getProductById: (id: string) => Product | undefined;
  getProductBySlug: (slug: string) => Product | undefined;
  ensureActiveProductsSeeded: () => Promise<{ seeded: number; error?: string }>;
  saveProductOverride: (input: ProductOverrideInput) => Promise<void>;
  resetProductOverride: (productId: string) => Promise<void>;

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

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPath, setCurrentPath] = useState<string>(readHashPath);
  const currentPathRef = useRef<string>(currentPath);
  currentPathRef.current = currentPath;
  const historyRef = useRef<string[]>([]);
  const skipNextHashPushRef = useRef<boolean>(false);
  const [overridesMap, setOverridesMap] = useState<Record<string, ProductOverride>>({});
  const [overridesReady, setOverridesReady] = useState(false);
  const overridesMapRef = useRef<Record<string, ProductOverride>>(overridesMap);
  overridesMapRef.current = overridesMap;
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
    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
        const next: Record<string, ProductOverride> = {};
        snapshot.forEach((snap) => {
          const data = snap.data() as ProductOverride;
          next[snap.id] = { ...data, productId: snap.id };
        });
        overridesMapRef.current = next;
        setLiveProductOverrides(next);
        setOverridesMap(next);
        if (!snapshot.metadata.fromCache) {
          setOverridesReady(true);
        }
      },
      (error) => {
        console.error('Could not load live product overrides:', error);
        showToast(
          `Could not load saved prices: ${extractReadableFirestoreError(error)}`,
          'error'
        );
      }
    );
    return unsubscribe;
  }, [showToast]);

  const products = useMemo<Product[]>(
    () => filterActiveProducts(BASE_PRODUCTS.map((p) => mergeProductWithOverride(p, overridesMap[p.id]))),
    [overridesMap]
  );

  const categories = useMemo<CategoryInfo[]>(
    () =>
      BASE_CATEGORIES.map((cat) => {
        const comingSoon = isCategoryComingSoon(cat.slug);
        const catItems = products.filter((p) => p.category === cat.slug);
        return {
          ...cat,
          comingSoon,
          itemCount: comingSoon ? 0 : catItems.length,
          startingPrice: catItems.length > 0 ? Math.min(...catItems.map((p) => p.price)) : cat.startingPrice,
        };
      }),
    [products]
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
      const chunkSize = 400;
      for (let i = 0; i < missing.length; i += chunkSize) {
        const chunk = missing.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        const nowIso = new Date().toISOString();

        for (const p of chunk) {
          const productId = p.id.trim();
          if (!PRODUCT_LIMITS.idPattern.test(productId) || productId.length > PRODUCT_LIMITS.idMaxLength) {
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
          const badge = (
            p.badge && (PRODUCT_BADGES as string[]).includes(p.badge) ? p.badge : ''
          ) as ProductBadge | '';
          const image = p.image.trim().slice(0, PRODUCT_LIMITS.imageMaxLength);
          const inStock = Boolean(p.inStock);

          const docRef = doc(db, 'productOverrides', productId);
          batch.set(docRef, {
            productId,
            name,
            serving,
            price,
            compareAtPrice,
            description,
            subCategory,
            badge,
            image,
            inStock,
            isEdited: false,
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
            subCategory,
            badge,
            image,
            inStock,
            isEdited: false,
            updatedBy: uid,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
        }

        await batch.commit();
      }

      // Merge seeded baselines without ever overwriting any existing override
      const nextMap = { ...seededEntries, ...overridesMapRef.current };
      overridesMapRef.current = nextMap;
      setLiveProductOverrides(nextMap);
      setOverridesMap(nextMap);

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
      const image = input.image.trim().slice(0, PRODUCT_LIMITS.imageMaxLength);
      const inStock = input.inStock !== undefined ? Boolean(input.inStock) : true;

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
      if (!image) {
        throw new Error('Image path or URL is required.');
      }

      const docPath = `productOverrides/${productId}`;
      const docRef = doc(db, 'productOverrides', productId);
      const updatePayload = {
        name,
        serving,
        price,
        compareAtPrice,
        description,
        subCategory,
        badge,
        image,
        inStock,
        isEdited: true,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      };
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

        const savedOverride: ProductOverride = {
          productId,
          name,
          serving,
          price,
          compareAtPrice,
          description,
          subCategory,
          badge,
          image,
          inStock,
          isEdited: true,
          updatedBy: uid,
          createdAt: existsInDb && existingCreatedAt ? existingCreatedAt : new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        const nextMap = { ...overridesMapRef.current, [productId]: savedOverride };
        overridesMapRef.current = nextMap;
        setLiveProductOverrides(nextMap);
        setOverridesMap(nextMap);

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
    if (
      isCategoryComingSoon('grocery') &&
      (normalized === '/grocery' || normalized.startsWith('/grocery/'))
    ) {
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
    }): OrderRecord => {
      const summary = calculateCartSummary(cart, promoCode);
      const order: OrderRecord = {
        id: payload.id || generateOrderId(),
        createdAt: new Date().toISOString(),
        items: [...cart],
        subtotal: summary.subtotal,
        discount: summary.discount,
        promoCode: promoCode.trim().toUpperCase() || undefined,
        deliveryFee: summary.deliveryFee,
        freeRaitaIncluded: summary.freeRaitaIncluded,
        total: summary.total,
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
        overridesMap,
        overridesReady,
        getProductById,
        getProductBySlug,
        ensureActiveProductsSeeded,
        saveProductOverride,
        resetProductOverride,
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
