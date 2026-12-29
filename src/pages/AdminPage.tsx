import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Lock,
  LogOut,
  Package,
  Printer,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { ADMIN_EMAIL } from '../lib/firebase';
import { subscribeToOrders } from '../lib/orders';
import {
  CategorySlug,
  PRODUCT_BADGES,
  PRODUCT_LIMITS,
  PaymentMethod,
  Product,
  ProductBadge,
  SavedOrder,
} from '../types';
import { SmartImage } from '../components/SmartImage';
import { ThermalReceipt } from '../components/ThermalReceipt';
import { formatPrice } from '../utils/format';
import { openReceiptPrintWindow } from '../utils/printReceipt';

const ADMIN_PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'Cash on Delivery',
  easypaisa: 'Online (EasyPaisa)',
  jazzcash: 'Online (JazzCash)',
  bank: 'Online (Bank Transfer)',
};

interface EditFormState {
  productId: string;
  name: string;
  serving: string;
  price: string;
  compareAtPrice: string;
  subCategory: string;
  badge: ProductBadge | '';
  description: string;
  image: string;
  inStock: boolean;
}

export const AdminPage: React.FC = () => {
  const { user, authReady, isAdmin, authBusy, authError, signInWithGoogle, logout } = useAuth();
  const {
    products,
    categories,
    overridesMap,
    overridesReady,
    ensureActiveProductsSeeded,
    saveProductOverride,
    resetProductOverride,
    navigate,
    showToast,
  } = useStore();

  const [adminTab, setAdminTab] = useState<'products' | 'orders'>('products');
  const [cloudOrders, setCloudOrders] = useState<SavedOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [printOrder, setPrintOrder] = useState<SavedOrder | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategorySlug>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editing, setEditing] = useState<EditFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setCloudOrders([]);
      setOrdersLoading(false);
      setOrdersError(null);
      return;
    }

    setOrdersLoading(true);
    setOrdersError(null);
    const unsubscribe = subscribeToOrders(
      (list) => {
        setCloudOrders(list);
        setOrdersLoading(false);
      },
      () => {
        setOrdersError('Could not load orders right now. Please refresh or check your connection.');
        setOrdersLoading(false);
      }
    );
    return unsubscribe;
  }, [authReady, isAdmin]);

  useEffect(() => {
    const cleanup = () => {
      document.body.classList.remove('printing-receipt');
    };
    window.addEventListener('afterprint', cleanup);
    return () => {
      window.removeEventListener('afterprint', cleanup);
      document.body.classList.remove('printing-receipt');
    };
  }, []);

  const handlePrintOrder = (order: SavedOrder) => {
    const opened = openReceiptPrintWindow(order);
    if (!opened) {
      document.body.classList.add('printing-receipt');
      setPrintOrder(order);
    }
  };

  const seedAttemptedForUidRef = useRef<string | null>(null);

  useEffect(() => {
    if (!authReady || !isAdmin || !user || !overridesReady) {
      if (!user) {
        seedAttemptedForUidRef.current = null;
      }
      return;
    }
    if (seedAttemptedForUidRef.current === user.uid) {
      return;
    }
    seedAttemptedForUidRef.current = user.uid;
    void ensureActiveProductsSeeded();
  }, [authReady, isAdmin, user, overridesReady, ensureActiveProductsSeeded]);

  const editedCount = Object.values(overridesMap).filter(
    (ov) => ov.isEdited !== false
  ).length;

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.serving.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        (p.subCategory || '').toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const openEditor = (product: Product) => {
    setFormError(null);
    setEditing({
      productId: product.id,
      name: product.name,
      serving: product.serving,
      price: String(product.price),
      compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
      subCategory: product.subCategory || '',
      badge: product.badge || '',
      description: product.description,
      image: product.image,
      inStock: product.inStock,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError(null);

    const parsedPrice = Math.round(Number(editing.price));
    if (!Number.isFinite(parsedPrice) || parsedPrice < PRODUCT_LIMITS.priceMin || parsedPrice > PRODUCT_LIMITS.priceMax) {
      setFormError(`Please enter a valid price between Rs. ${PRODUCT_LIMITS.priceMin} and Rs. ${PRODUCT_LIMITS.priceMax}.`);
      return;
    }

    const parsedCompare = editing.compareAtPrice.trim() === ''
      ? 0
      : Math.round(Number(editing.compareAtPrice));
    if (!Number.isFinite(parsedCompare) || parsedCompare < 0 || parsedCompare > PRODUCT_LIMITS.priceMax) {
      setFormError('Old / compare-at price must be 0 or a valid amount.');
      return;
    }

    if (editing.name.trim().length < PRODUCT_LIMITS.nameMinLength) {
      setFormError('Product name must be at least 2 characters.');
      return;
    }
    if (editing.serving.trim().length < PRODUCT_LIMITS.servingMinLength) {
      setFormError('Size / serving is required (e.g., 210ml Bottle).');
      return;
    }
    if (editing.description.trim().length < PRODUCT_LIMITS.descriptionMinLength) {
      setFormError('Description must be at least 5 characters.');
      return;
    }
    if (!editing.image.trim()) {
      setFormError('Image path or URL is required.');
      return;
    }

    setSaving(true);
    try {
      await saveProductOverride({
        productId: editing.productId,
        name: editing.name,
        serving: editing.serving,
        price: parsedPrice,
        compareAtPrice: parsedCompare,
        subCategory: editing.subCategory,
        badge: editing.badge,
        description: editing.description,
        image: editing.image,
        inStock: editing.inStock,
      });
      setEditing(null);
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message
          : 'Could not save changes. Please verify your admin sign-in.';
      setFormError(message);
      showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async (product: Product) => {
    setResettingId(product.id);
    try {
      await resetProductOverride(product.id);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not restore default details.',
        'error'
      );
    } finally {
      setResettingId(null);
    }
  };

  const activeEditingProduct = editing
    ? products.find((p) => p.id === editing.productId)
    : undefined;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8 md:pt-5 md:pb-12">
      {/* Top Bar */}
      {user && (
        <div className="flex flex-wrap items-center justify-end gap-3 mb-6">
          <button
            type="button"
            onClick={() => void logout()}
            disabled={authBusy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#EFE7DC] hover:border-[#DC2626] text-[#334155] hover:text-[#DC2626] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      )}

      {/* Auth Gate */}
      {!authReady ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-[#EFE7DC]">
          <p className="text-sm text-[#52525B]">Checking admin access...</p>
        </div>
      ) : !user ? (
        <div className="max-w-md mx-auto my-8 p-8 sm:p-10 rounded-3xl bg-white border border-[#EFE7DC] shadow-sm text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF6EC] text-[#EA580C] flex items-center justify-center mx-auto mb-5">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#0F172A] mb-2">
            Admin Panel
          </h1>
          <p className="text-sm text-[#52525B] leading-relaxed mb-6">
            Sign in with the store owner Google account (<strong className="text-[#0F172A]">{ADMIN_EMAIL}</strong>) to edit product names, pack sizes, prices, and descriptions live for all customers.
          </p>

          {authError && (
            <p className="text-xs font-medium text-[#DC2626] bg-[#FEE2E2]/70 rounded-xl px-3.5 py-2.5 mb-4">
              {authError}
            </p>
          )}

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={authBusy}
            className="w-full py-3 px-5 rounded-full bg-[#0F172A] hover:bg-[#EA580C] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            {authBusy ? 'Opening Google Sign-In...' : 'Sign in with Google'}
          </button>
        </div>
      ) : !isAdmin ? (
        <div className="max-w-md mx-auto my-8 p-8 rounded-3xl bg-white border border-[#EFE7DC] shadow-sm text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] mb-2">
            Access Restricted
          </h1>
          <p className="text-sm text-[#52525B] leading-relaxed mb-5">
            You are signed in as <strong className="text-[#0F172A]">{user.email}</strong>. Only the store owner account (<strong className="text-[#0F172A]">{ADMIN_EMAIL}</strong>) can edit products.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="px-6 py-2.5 rounded-full bg-[#0F172A] hover:bg-[#DC2626] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Switch Google Account
          </button>
        </div>
      ) : (
        <>
          {/* Admin Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
            <div>
              <p className="text-xs font-bold text-[#16A34A] inline-flex items-center gap-1.5 mb-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Signed in as {user.email}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A]">
                Chaska Bites Admin Panel
              </h1>
              <p className="text-sm text-[#52525B] mt-1">
                Manage live products or view and print customer orders.
              </p>
            </div>
          </div>

          {/* Top Tab Switcher — always visible side-by-side on mobile without scrolling */}
          <div
            className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#F3EFE8] border border-[#EFE7DC] mb-6"
            role="tablist"
            aria-label="Admin panel sections"
          >
            <button
              type="button"
              role="tab"
              aria-selected={adminTab === 'products'}
              onClick={() => setAdminTab('products')}
              className={`w-full py-3 px-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                adminTab === 'products'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-[#334155] hover:bg-white/70'
              }`}
            >
              <span>Products</span>
              <span
                className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-full ${
                  adminTab === 'products' ? 'bg-white/20 text-white' : 'bg-white text-[#0F172A]'
                }`}
              >
                {products.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={adminTab === 'orders'}
              onClick={() => setAdminTab('orders')}
              className={`w-full py-3 px-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                adminTab === 'orders'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-[#334155] hover:bg-white/70'
              }`}
            >
              <Package className="w-4 h-4 shrink-0" />
              <span>Orders</span>
              <span
                className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-full ${
                  adminTab === 'orders' ? 'bg-white/20 text-white' : 'bg-white text-[#0F172A]'
                }`}
              >
                {cloudOrders.length}
              </span>
            </button>
          </div>

          {adminTab === 'orders' ? (
            ordersLoading ? (
              <div className="py-16 text-center bg-white rounded-2xl border border-[#EFE7DC]">
                <p className="text-sm font-semibold text-[#52525B]">Loading saved orders...</p>
              </div>
            ) : ordersError ? (
              <div className="py-12 px-6 text-center bg-white rounded-2xl border border-[#FECACA]">
                <p className="text-sm font-semibold text-[#DC2626]">{ordersError}</p>
              </div>
            ) : cloudOrders.length === 0 ? (
              <div className="py-16 text-center bg-white rounded-2xl border border-[#EFE7DC]">
                <div className="w-12 h-12 rounded-full bg-[#F8F5F0] text-[#64748B] flex items-center justify-center mx-auto mb-3">
                  <Package className="w-6 h-6" />
                </div>
                <p className="font-display text-xl font-bold text-[#0F172A] mb-1">
                  No orders yet
                </p>
                <p className="text-sm text-[#52525B]">
                  Orders confirmed at checkout will be saved here automatically for printing.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {cloudOrders.map((order) => (
                  <div
                    key={order.id}
                    className="p-5 rounded-2xl bg-white border border-[#EFE7DC] flex flex-col gap-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                            {order.id}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FFF6EC] border border-[#FED7AA] text-[11px] font-bold text-[#9A3412]">
                            {ADMIN_PAYMENT_LABELS[order.paymentMethod] || 'Cash on Delivery'}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {new Date(order.createdAtIso).toLocaleString('en-PK', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true,
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-base font-extrabold text-[#0F172A] tabular-nums">
                          {formatPrice(order.total)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePrintOrder(order)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0F172A] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print
                        </button>
                      </div>
                    </div>

                    <div className="text-xs text-[#334155] space-y-0.5 pt-2 border-t border-[#F3EFE8]">
                      <p>
                        <strong className="text-[#0F172A]">{order.customer.fullName}</strong> ·{' '}
                        <span className="tabular-nums">{order.customer.phone}</span>
                      </p>
                      <p className="text-[#64748B]">
                        {order.customer.address}
                        {order.customer.area ? `, ${order.customer.area}` : ''}
                      </p>
                    </div>

                    <div className="text-xs text-[#52525B] pt-2 border-t border-[#F3EFE8]">
                      {order.items
                        .map((item) => `${item.name} x ${item.quantity}`)
                        .join(' · ')}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <>
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
            <div className="p-5 rounded-2xl bg-white border border-[#EFE7DC]">
              <p className="text-xs font-semibold text-[#64748B]">Total Products</p>
              <p className="font-display text-3xl font-bold text-[#0F172A] tabular-nums mt-1">
                {products.length}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EFE7DC]">
              <p className="text-xs font-semibold text-[#64748B]">Live Edited Products</p>
              <p className="font-display text-3xl font-bold text-[#16A34A] tabular-nums mt-1">
                {editedCount}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-[#EFE7DC]">
              <p className="text-xs font-semibold text-[#64748B]">Store Categories</p>
              <p className="font-display text-3xl font-bold text-[#EA580C] tabular-nums mt-1">
                {categories.length}
              </p>
            </div>
          </div>

          {/* Filter & Search Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-6 border-b border-[#EFE7DC]">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-[#EFE7DC] text-[#334155] hover:border-[#0F172A]'
                }`}
              >
                All ({products.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === cat.slug
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-white border border-[#EFE7DC] text-[#334155] hover:border-[#0F172A]'
                  }`}
                >
                  {cat.shortName} ({cat.itemCount})
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search product name or size..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#EFE7DC] text-sm focus:outline-none focus:border-[#0F172A]"
              />
            </div>
          </div>

          {/* Product Management Grid */}
          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-2xl border border-[#EFE7DC]">
              <p className="font-display text-xl font-bold text-[#0F172A] mb-1">
                No matching products
              </p>
              <p className="text-sm text-[#52525B]">
                Try a different keyword or category filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((product) => {
                const override = overridesMap[product.id];
                const isEdited = Boolean(override && override.isEdited !== false);
                return (
                  <div
                    key={product.id}
                    className={`flex flex-col justify-between p-4 rounded-2xl bg-white border transition-all ${
                      isEdited ? 'border-[#16A34A]/50 shadow-xs' : 'border-[#EFE7DC]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 mb-4">
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#FFF6EC] shrink-0">
                        <SmartImage
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="text-[10px] font-bold text-[#64748B]">
                            {product.subCategory || product.categoryLabel}
                          </span>
                          {isEdited && (
                            <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-extrabold">
                              Edited Live
                            </span>
                          )}
                        </div>
                        <h3 className="font-sans text-sm font-bold text-[#0F172A] leading-snug line-clamp-2">
                          {product.name}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-0.5 truncate">
                          {product.serving}
                        </p>
                        <div className="flex items-baseline gap-2 mt-1.5 tabular-nums">
                          <span className="text-sm font-extrabold text-[#0F172A]">
                            {formatPrice(product.price)}
                          </span>
                          {product.compareAtPrice && (
                            <span className="text-xs text-[#94A3B8] line-through">
                              {formatPrice(product.compareAtPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#F3EFE8] flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditor(product)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:from-[#EA580C] hover:to-[#DC2626] text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Name, Size &amp; Price
                      </button>

                      {isEdited && (
                        <button
                          type="button"
                          onClick={() => void handleReset(product)}
                          disabled={resettingId === product.id}
                          title="Reset to default"
                          aria-label={`Reset ${product.name} to default`}
                          className="w-9 h-9 rounded-full bg-[#F8F5F0] hover:bg-[#FEE2E2] text-[#475569] hover:text-[#DC2626] flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
            </>
          )}
        </>
      )}

      <ThermalReceipt
        order={printOrder}
        onClose={() => {
          document.body.classList.remove('printing-receipt');
          setPrintOrder(null);
        }}
      />

      {/* Edit Product Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4"
          onClick={() => !saving && setEditing(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Edit product details"
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-[#EFE7DC] shadow-2xl animate-fade-rise"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 px-6 py-4 bg-white border-b border-[#EFE7DC] flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  Edit Product
                </h2>
                <p className="text-xs text-[#64748B]">
                  {activeEditingProduct?.categoryLabel} · Changes go live immediately
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                disabled={saving}
                aria-label="Close editor"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F8F5F0] text-[#0F172A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={(e) => void handleSave(e)} className="p-6 space-y-4">
              {/* Live Thumbnail Preview */}
              <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#FFFDF9] border border-[#EFE7DC]">
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#FFF6EC] shrink-0">
                  <SmartImage
                    src={editing.image}
                    alt={editing.name || 'Product preview'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0F172A] truncate">
                    {editing.name || 'Product Name'}
                  </p>
                  <p className="text-xs text-[#64748B] truncate">
                    {editing.subCategory || activeEditingProduct?.categoryLabel} · {editing.serving || 'Size'}
                  </p>
                  <p className="text-sm font-extrabold text-[#EA580C] tabular-nums mt-0.5">
                    {Number(editing.price) > 0 ? formatPrice(Number(editing.price)) : 'Rs. 0'}
                  </p>
                </div>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-[#DC2626] bg-[#FEE2E2]/80 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}

              <div>
                <label htmlFor="edit-name" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Product Name *
                </label>
                <input
                  id="edit-name"
                  type="text"
                  required
                  maxLength={PRODUCT_LIMITS.nameMaxLength}
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-serving" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    Size / Serving *
                  </label>
                  <input
                    id="edit-serving"
                    type="text"
                    required
                    maxLength={PRODUCT_LIMITS.servingMaxLength}
                    value={editing.serving}
                    onChange={(e) => setEditing({ ...editing, serving: e.target.value })}
                    placeholder="e.g., 210ml Bottle or Half Kg"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-subcategory" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    Sub-Category
                  </label>
                  <input
                    id="edit-subcategory"
                    type="text"
                    maxLength={PRODUCT_LIMITS.subCategoryMaxLength}
                    value={editing.subCategory}
                    onChange={(e) => setEditing({ ...editing, subCategory: e.target.value })}
                    placeholder="e.g., Shampoos"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-price" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    Price (Rs.) *
                  </label>
                  <input
                    id="edit-price"
                    type="number"
                    min={PRODUCT_LIMITS.priceMin}
                    max={PRODUCT_LIMITS.priceMax}
                    required
                    value={editing.price}
                    onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm tabular-nums focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-compare" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    Old Price (Rs., optional)
                  </label>
                  <input
                    id="edit-compare"
                    type="number"
                    min={0}
                    max={PRODUCT_LIMITS.priceMax}
                    value={editing.compareAtPrice}
                    onChange={(e) => setEditing({ ...editing, compareAtPrice: e.target.value })}
                    placeholder="Leave blank to hide"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm tabular-nums focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-badge" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    Badge Label
                  </label>
                  <select
                    id="edit-badge"
                    value={editing.badge}
                    onChange={(e) => setEditing({ ...editing, badge: e.target.value as ProductBadge | '' })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  >
                    <option value="">No badge</option>
                    {PRODUCT_BADGES.map((badge) => (
                      <option key={badge} value={badge}>
                        {badge}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="edit-stock" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    Stock Status
                  </label>
                  <select
                    id="edit-stock"
                    value={editing.inStock ? 'in_stock' : 'out_of_stock'}
                    onChange={(e) => setEditing({ ...editing, inStock: e.target.value === 'in_stock' })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="edit-description" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Description *
                </label>
                <textarea
                  id="edit-description"
                  rows={3}
                  required
                  maxLength={PRODUCT_LIMITS.descriptionMaxLength}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm resize-none focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label htmlFor="edit-image" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Image Path or URL *
                </label>
                <input
                  id="edit-image"
                  type="text"
                  required
                  maxLength={PRODUCT_LIMITS.imageMaxLength}
                  value={editing.image}
                  onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-xs font-mono focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#F3EFE8]">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  disabled={saving}
                  className="px-5 py-2.5 rounded-full bg-[#F8F5F0] hover:bg-[#EFE7DC] text-[#0F172A] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] hover:from-[#15803D] hover:to-[#16A34A] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
