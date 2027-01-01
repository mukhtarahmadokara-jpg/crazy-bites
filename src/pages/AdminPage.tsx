import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  Layers,
  Lock,
  LogOut,
  Package,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { ADMIN_EMAIL } from '../lib/firebase';
import {
  deleteOrderFromFirestore,
  normalizeOrderStatus,
  subscribeToOrders,
  updateOrderStatus,
} from '../lib/orders';
import {
  CategoryId,
  CategoryInfo,
  ORDER_STATUSES,
  OrderStatus,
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
import { compressImageFile, isValidImageValue } from '../utils/imageUpload';

const ADMIN_PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'Cash on Delivery',
  easypaisa: 'Online (EasyPaisa)',
  jazzcash: 'Online (JazzCash)',
  bank: 'Online (Bank Transfer)',
};

const ORDER_STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  Pending: 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]',
  Preparing: 'bg-[#DBEAFE] border-[#BFDBFE] text-[#1E40AF]',
  Delivered: 'bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]',
  Cancelled: 'bg-[#FEE2E2] border-[#FECACA] text-[#DC2626]',
};

interface ProductFormState {
  mode: 'add' | 'edit';
  productId: string;
  name: string;
  serving: string;
  price: string;
  compareAtPrice: string;
  category: CategoryId;
  subCategory: string;
  prepTime: string;
  badge: ProductBadge | '';
  description: string;
  image: string;
  inStock: boolean;
  isOffline: boolean;
}

interface CategoryFormState {
  mode: 'add' | 'edit';
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  image: string;
  subCategories: string[];
  newSubInput: string;
  isCustom: boolean;
  isOffline: boolean;
  sortOrder?: number;
}

interface ConfirmDeleteState {
  kind: 'product' | 'category' | 'subcategory' | 'order' | 'order-cancel';
  title: string;
  message: string;
  confirmLabel?: string;
  busyLabel?: string;
  onConfirm: () => Promise<void>;
}

export const AdminPage: React.FC = () => {
  const { user, authReady, isAdmin, authBusy, authError, signInWithGoogle, logout } = useAuth();
  const {
    adminProducts: products,
    adminCategories: categories,
    overridesMap,
    overridesReady,
    deletedBaseCategories,
    ensureActiveProductsSeeded,
    saveProductOverride,
    addProduct,
    deleteProduct,
    resetProductOverride,
    setProductOffline,
    saveCategory,
    deleteCategory,
    restoreCategory,
    renameSubCategory,
    setCategoryOffline,
    showToast,
  } = useStore();

  const [adminTab, setAdminTab] = useState<'products' | 'categories' | 'orders'>('products');
  const [cloudOrders, setCloudOrders] = useState<SavedOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [printOrder, setPrintOrder] = useState<SavedOrder | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategoryId>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<'all' | string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Product Add/Edit Modal State
  const [editing, setEditing] = useState<ProductFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const productFileInputRef = useRef<HTMLInputElement>(null);

  // Category Add/Edit Modal State
  const [editingCategory, setEditingCategory] = useState<CategoryFormState | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);
  const [uploadingCategoryImage, setUploadingCategoryImage] = useState(false);
  const [categoryFormError, setCategoryFormError] = useState<string | null>(null);
  const categoryFileInputRef = useRef<HTMLInputElement>(null);

  // Inline Sub-Category Add / Rename State
  const [inlineSubInputs, setInlineSubInputs] = useState<Record<string, string>>({});
  const [inlineBusyKey, setInlineBusyKey] = useState<string | null>(null);
  const [renamingSub, setRenamingSub] = useState<{
    categorySlug: string;
    oldName: string;
    value: string;
  } | null>(null);

  // Delete confirmation modal
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeleteState | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Online / Offline toggle busy states
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);
  const [togglingCategorySlug, setTogglingCategorySlug] = useState<string | null>(null);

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

  const handleChangeOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    setBusyOrderId(orderId);
    try {
      await updateOrderStatus(orderId, nextStatus);
      setCloudOrders((prev) =>
        prev.map((order) => (order.id === orderId ? { ...order, status: nextStatus } : order))
      );
      showToast(`Order ${orderId} marked as ${nextStatus}`, 'success');
    } catch (error) {
      const msg =
        error instanceof Error && error.message.trim()
          ? error.message
          : `Could not update status for ${orderId}.`;
      showToast(msg, 'error');
    } finally {
      setBusyOrderId(null);
    }
  };

  const requestCancelOrder = (order: SavedOrder) => {
    setConfirmDelete({
      kind: 'order-cancel',
      title: `Cancel order ${order.id}?`,
      message: `Are you sure you want to cancel order ${order.id} for ${order.customer.fullName}?`,
      confirmLabel: 'Cancel Order',
      busyLabel: 'Cancelling...',
      onConfirm: async () => {
        await handleChangeOrderStatus(order.id, 'Cancelled');
      },
    });
  };

  const requestDeleteOrder = (order: SavedOrder) => {
    setConfirmDelete({
      kind: 'order',
      title: `Delete order ${order.id}?`,
      message: 'Are you sure you want to delete this order?',
      confirmLabel: 'Delete',
      busyLabel: 'Deleting...',
      onConfirm: async () => {
        setBusyOrderId(order.id);
        try {
          await deleteOrderFromFirestore(order.id);
          setCloudOrders((prev) => prev.filter((item) => item.id !== order.id));
          showToast(`Order ${order.id} deleted`, 'success');
        } finally {
          setBusyOrderId(null);
        }
      },
    });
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
    (ov) => ov.isEdited !== false && !ov.isDeleted
  ).length;

  const selectedCategoryInfo = useMemo(
    () =>
      selectedCategory === 'all'
        ? undefined
        : categories.find((c) => c.slug === selectedCategory),
    [categories, selectedCategory]
  );

  const selectedCategorySubCategories = useMemo(
    () => selectedCategoryInfo?.subCategories || [],
    [selectedCategoryInfo]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (
        selectedCategory !== 'all' &&
        selectedSubCategory !== 'all' &&
        p.subCategory !== selectedSubCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.serving.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        (p.subCategory || '').toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, selectedSubCategory, searchQuery]);

  const openAddProduct = () => {
    const defaultCategory =
      selectedCategory !== 'all'
        ? selectedCategory
        : categories.find((c) => !c.comingSoon)?.slug || categories[0]?.slug || 'ready-to-eat';
    setFormError(null);
    setEditing({
      mode: 'add',
      productId: '',
      name: '',
      serving: '',
      price: '',
      compareAtPrice: '',
      category: defaultCategory,
      subCategory:
        selectedCategory !== 'all' && selectedSubCategory !== 'all'
          ? selectedSubCategory
          : '',
      prepTime: '20 min',
      badge: '',
      description: '',
      image: '',
      inStock: true,
      isOffline: false,
    });
  };

  const openEditor = (product: Product) => {
    setFormError(null);
    setEditing({
      mode: 'edit',
      productId: product.id,
      name: product.name,
      serving: product.serving,
      price: String(product.price),
      compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
      category: product.category,
      subCategory: product.subCategory || '',
      prepTime: product.prepTime || '20 min',
      badge: product.badge || '',
      description: product.description,
      image: product.image,
      inStock: product.inStock,
      isOffline: Boolean(product.isOffline),
    });
  };

  const handleProductFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    setFormError(null);
    setUploadingImage(true);
    try {
      const compressed = await compressImageFile(file);
      setEditing((prev) => (prev ? { ...prev, image: compressed } : prev));
      showToast('Photo ready — click Save to publish live', 'info');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Could not process image.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCategoryFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingCategory) return;
    setCategoryFormError(null);
    setUploadingCategoryImage(true);
    try {
      const compressed = await compressImageFile(file);
      setEditingCategory((prev) => (prev ? { ...prev, image: compressed } : prev));
      showToast('Category photo ready — click Save to publish live', 'info');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Could not process image.';
      setCategoryFormError(msg);
      showToast(msg, 'error');
    } finally {
      setUploadingCategoryImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError(null);

    const parsedPrice = Math.round(Number(editing.price));
    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice < PRODUCT_LIMITS.priceMin ||
      parsedPrice > PRODUCT_LIMITS.priceMax
    ) {
      setFormError(
        `Please enter a valid price between Rs. ${PRODUCT_LIMITS.priceMin} and Rs. ${PRODUCT_LIMITS.priceMax}.`
      );
      return;
    }

    const parsedCompare =
      editing.compareAtPrice.trim() === '' ? 0 : Math.round(Number(editing.compareAtPrice));
    if (
      !Number.isFinite(parsedCompare) ||
      parsedCompare < 0 ||
      parsedCompare > PRODUCT_LIMITS.priceMax
    ) {
      setFormError('Old / compare-at price must be 0 or a valid amount.');
      return;
    }

    if (editing.name.trim().length < PRODUCT_LIMITS.nameMinLength) {
      setFormError('Product name must be at least 2 characters.');
      return;
    }
    if (editing.serving.trim().length < PRODUCT_LIMITS.servingMinLength) {
      setFormError('Size / serving is required (e.g., 210ml Bottle or Single Plate).');
      return;
    }
    if (!editing.category) {
      setFormError('Please select a category.');
      return;
    }
    if (editing.description.trim().length < PRODUCT_LIMITS.descriptionMinLength) {
      setFormError('Description must be at least 5 characters.');
      return;
    }
    if (!isValidImageValue(editing.image)) {
      setFormError('Please upload a product picture or enter a valid image URL/path.');
      return;
    }

    setSaving(true);
    try {
      const targetCat = categories.find((c) => c.slug === editing.category);
      const trimmedSub = editing.subCategory.trim();

      if (editing.mode === 'add') {
        await addProduct({
          name: editing.name,
          serving: editing.serving,
          price: parsedPrice,
          compareAtPrice: parsedCompare,
          category: editing.category,
          categoryLabel: targetCat?.name || editing.category,
          subCategory: trimmedSub,
          prepTime: editing.prepTime,
          badge: editing.badge,
          description: editing.description,
          image: editing.image,
          inStock: editing.inStock,
          isOffline: editing.isOffline,
        });
      } else {
        await saveProductOverride({
          productId: editing.productId,
          name: editing.name,
          serving: editing.serving,
          price: parsedPrice,
          compareAtPrice: parsedCompare,
          category: editing.category,
          categoryLabel: targetCat?.name || editing.category,
          subCategory: trimmedSub,
          prepTime: editing.prepTime,
          badge: editing.badge,
          description: editing.description,
          image: editing.image,
          inStock: editing.inStock,
          isOffline: editing.isOffline,
        });
      }

      // Automatically register a newly typed sub-category inside the selected category
      if (trimmedSub && targetCat) {
        const exists = (targetCat.subCategories || []).some(
          (s) => s.toLowerCase() === trimmedSub.toLowerCase()
        );
        if (!exists) {
          try {
            await saveCategory({
              slug: targetCat.slug,
              name: targetCat.name,
              shortName: targetCat.shortName,
              tagline: targetCat.tagline,
              description: targetCat.description,
              image: targetCat.image,
              subCategories: [...(targetCat.subCategories || []), trimmedSub],
              sortOrder: targetCat.sortOrder,
              isCustom: targetCat.isCustom,
              isOffline: Boolean(targetCat.isOffline),
            });
          } catch {
            // Product already saved; avoid blocking close
          }
        }
      }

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

  const requestDeleteProduct = (product: Product) => {
    setConfirmDelete({
      kind: 'product',
      title: `Delete "${product.name}"?`,
      message: overridesMap[product.id]?.isCustom
        ? 'This product will be permanently removed from your live store for all customers.'
        : 'This product will be hidden from your live store for all customers.',
      onConfirm: async () => {
        await deleteProduct(product.id);
      },
    });
  };

  const handleToggleProductOffline = async (product: Product, offline: boolean) => {
    if (Boolean(product.isOffline) === offline) return;
    setTogglingProductId(product.id);
    try {
      await setProductOffline(product.id, offline);
    } catch (error) {
      const msg =
        error instanceof Error && error.message.trim()
          ? error.message
          : 'Could not update product visibility.';
      showToast(msg, 'error');
    } finally {
      setTogglingProductId(null);
    }
  };

  const handleToggleCategoryOffline = async (cat: CategoryInfo, offline: boolean) => {
    if (Boolean(cat.isOffline) === offline) return;
    setTogglingCategorySlug(cat.slug);
    try {
      await setCategoryOffline(cat.slug, offline);
    } catch (error) {
      const msg =
        error instanceof Error && error.message.trim()
          ? error.message
          : 'Could not update category visibility.';
      showToast(msg, 'error');
    } finally {
      setTogglingCategorySlug(null);
    }
  };

  // Category Handlers
  const openAddCategory = () => {
    setCategoryFormError(null);
    setEditingCategory({
      mode: 'add',
      slug: '',
      name: '',
      shortName: '',
      tagline: '',
      description: '',
      image: '',
      subCategories: [],
      newSubInput: '',
      isCustom: true,
      isOffline: false,
    });
  };

  const openEditCategory = (cat: CategoryInfo) => {
    setCategoryFormError(null);
    setEditingCategory({
      mode: 'edit',
      slug: cat.slug,
      name: cat.name,
      shortName: cat.shortName,
      tagline: cat.tagline,
      description: cat.description,
      image: cat.image,
      subCategories: [...(cat.subCategories || [])],
      newSubInput: '',
      isCustom: Boolean(cat.isCustom),
      isOffline: Boolean(cat.isOffline),
      sortOrder: cat.sortOrder,
    });
  };

  const handleAddSubInModal = () => {
    if (!editingCategory) return;
    const trimmed = editingCategory.newSubInput.trim();
    if (!trimmed) return;
    const exists = editingCategory.subCategories.some(
      (s) => s.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setCategoryFormError(`"${trimmed}" is already in this list.`);
      return;
    }
    setCategoryFormError(null);
    setEditingCategory({
      ...editingCategory,
      subCategories: [...editingCategory.subCategories, trimmed],
      newSubInput: '',
    });
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setCategoryFormError(null);

    if (editingCategory.name.trim().length < 2) {
      setCategoryFormError('Category name must be at least 2 characters.');
      return;
    }
    const imageToSave = editingCategory.image.trim() || '/assets/hero-banner.webp';
    if (!isValidImageValue(imageToSave)) {
      setCategoryFormError('Please upload a valid photo or enter a valid image URL/path.');
      return;
    }

    const pendingSub = editingCategory.newSubInput.trim();
    const finalSubs = [...editingCategory.subCategories];
    if (pendingSub && !finalSubs.some((s) => s.toLowerCase() === pendingSub.toLowerCase())) {
      finalSubs.push(pendingSub);
    }

    setSavingCategory(true);
    try {
      await saveCategory({
        slug: editingCategory.mode === 'edit' ? editingCategory.slug : undefined,
        name: editingCategory.name,
        shortName: editingCategory.shortName || editingCategory.name,
        tagline: editingCategory.tagline,
        description: editingCategory.description,
        image: imageToSave,
        subCategories: finalSubs,
        sortOrder: editingCategory.sortOrder,
        isCustom: editingCategory.isCustom,
        isOffline: editingCategory.isOffline,
      });
      setEditingCategory(null);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Could not save category.';
      setCategoryFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSavingCategory(false);
    }
  };

  const requestDeleteCategory = (cat: CategoryInfo) => {
    setConfirmDelete({
      kind: 'category',
      title: `Delete category "${cat.name}"?`,
      message: cat.isCustom
        ? 'This category will be permanently deleted from the live website.'
        : 'This category will be hidden from the live website. You can restore it later from Hidden Categories.',
      onConfirm: async () => {
        await deleteCategory(cat.slug);
        if (selectedCategory === cat.slug) {
          setSelectedCategory('all');
        }
      },
    });
  };

  const handleQuickAddSubCategory = async (cat: CategoryInfo) => {
    const raw = (inlineSubInputs[cat.slug] || '').trim();
    if (!raw) return;
    if ((cat.subCategories || []).some((s) => s.toLowerCase() === raw.toLowerCase())) {
      showToast(`"${raw}" already exists in ${cat.name}`, 'error');
      return;
    }
    setInlineBusyKey(`add-${cat.slug}`);
    try {
      await saveCategory({
        slug: cat.slug,
        name: cat.name,
        shortName: cat.shortName,
        tagline: cat.tagline,
        description: cat.description,
        image: cat.image,
        subCategories: [...(cat.subCategories || []), raw],
        sortOrder: cat.sortOrder,
        isCustom: cat.isCustom,
      });
      setInlineSubInputs((prev) => ({ ...prev, [cat.slug]: '' }));
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not add sub-category.', 'error');
    } finally {
      setInlineBusyKey(null);
    }
  };

  const handleCommitRenameSubCategory = async () => {
    if (!renamingSub) return;
    const trimmed = renamingSub.value.trim();
    if (!trimmed) {
      showToast('Sub-category name cannot be empty.', 'error');
      return;
    }
    if (trimmed === renamingSub.oldName) {
      setRenamingSub(null);
      return;
    }
    setInlineBusyKey(`rename-${renamingSub.categorySlug}-${renamingSub.oldName}`);
    try {
      await renameSubCategory(renamingSub.categorySlug, renamingSub.oldName, trimmed);
      setRenamingSub(null);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not rename sub-category.', 'error');
    } finally {
      setInlineBusyKey(null);
    }
  };

  const requestDeleteSubCategory = (cat: CategoryInfo, subName: string) => {
    setConfirmDelete({
      kind: 'subcategory',
      title: `Delete sub-category "${subName}"?`,
      message: `Removes "${subName}" from ${cat.name} filters live for all customers. Products remain saved in ${cat.name}.`,
      onConfirm: async () => {
        await saveCategory({
          slug: cat.slug,
          name: cat.name,
          shortName: cat.shortName,
          tagline: cat.tagline,
          description: cat.description,
          image: cat.image,
          subCategories: (cat.subCategories || []).filter((s) => s !== subName),
          sortOrder: cat.sortOrder,
          isCustom: cat.isCustom,
        });
      },
    });
  };

  const handleExecuteDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await confirmDelete.onConfirm();
      setConfirmDelete(null);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not delete item.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const activeCategoryForProductForm = editing
    ? categories.find((c) => c.slug === editing.category)
    : undefined;
  const availableSubsForProductForm = activeCategoryForProductForm?.subCategories || [];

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
                Manage live products, categories, or view and print customer orders.
              </p>
            </div>
          </div>

          {/* Top Tab Switcher — always visible side-by-side on mobile without scrolling */}
          <div
            className="grid grid-cols-3 gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-[#F3EFE8] border border-[#EFE7DC] mb-6"
            role="tablist"
            aria-label="Admin panel sections"
          >
            <button
              type="button"
              role="tab"
              aria-selected={adminTab === 'products'}
              onClick={() => setAdminTab('products')}
              className={`w-full py-2.5 sm:py-3 px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer ${
                adminTab === 'products'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-[#334155] hover:bg-white/70'
              }`}
            >
              <span>Products</span>
              <span
                className={`text-[11px] font-bold tabular-nums px-1.5 sm:px-2 py-0.5 rounded-full ${
                  adminTab === 'products' ? 'bg-white/20 text-white' : 'bg-white text-[#0F172A]'
                }`}
              >
                {products.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={adminTab === 'categories'}
              onClick={() => setAdminTab('categories')}
              className={`w-full py-2.5 sm:py-3 px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer ${
                adminTab === 'categories'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-[#334155] hover:bg-white/70'
              }`}
            >
              <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 hidden sm:inline" />
              <span>Categories</span>
              <span
                className={`text-[11px] font-bold tabular-nums px-1.5 sm:px-2 py-0.5 rounded-full ${
                  adminTab === 'categories' ? 'bg-white/20 text-white' : 'bg-white text-[#0F172A]'
                }`}
              >
                {categories.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={adminTab === 'orders'}
              onClick={() => setAdminTab('orders')}
              className={`w-full py-2.5 sm:py-3 px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1 sm:gap-2 transition-all cursor-pointer ${
                adminTab === 'orders'
                  ? 'bg-[#0F172A] text-white shadow-xs'
                  : 'text-[#334155] hover:bg-white/70'
              }`}
            >
              <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 hidden sm:inline" />
              <span>Orders</span>
              <span
                className={`text-[11px] font-bold tabular-nums px-1.5 sm:px-2 py-0.5 rounded-full ${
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
                {cloudOrders.map((order) => {
                  const status = normalizeOrderStatus(order.status);
                  const isBusy = busyOrderId === order.id;
                  return (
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
                            <span
                              className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${ORDER_STATUS_BADGE_CLASSES[status]}`}
                            >
                              {status}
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

                      {/* Order Status Selector & Action Buttons */}
                      <div className="pt-3 border-t border-[#F3EFE8] flex flex-wrap items-center justify-between gap-2.5">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#334155]">
                          <span>Status:</span>
                          <select
                            aria-label={`Order status for ${order.id}`}
                            value={status}
                            disabled={isBusy}
                            onChange={(e) =>
                              void handleChangeOrderStatus(order.id, e.target.value as OrderStatus)
                            }
                            className="px-3 py-1.5 rounded-full bg-[#FFFDF9] border border-[#E2E8F0] text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#EA580C] cursor-pointer disabled:opacity-60"
                          >
                            {ORDER_STATUSES.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </label>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy || status === 'Delivered'}
                            onClick={() => void handleChangeOrderStatus(order.id, 'Delivered')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Check className="w-3.5 h-3.5" />
                            {status === 'Delivered' ? 'Delivered' : 'Mark as Delivered'}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy || status === 'Cancelled'}
                            onClick={() => requestCancelOrder(order)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF6EC] border border-[#FED7AA] hover:bg-[#FEE2E2] hover:border-[#FECACA] text-[#9A3412] hover:text-[#DC2626] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Cancel Order
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => requestDeleteOrder(order)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FEE2E2] hover:bg-[#DC2626] text-[#DC2626] hover:text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : adminTab === 'categories' ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                    Categories &amp; Sub-Categories
                  </h2>
                  <p className="text-xs sm:text-sm text-[#64748B]">
                    Add, edit, or delete categories and sub-categories. Changes update live for all customers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddCategory}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] hover:from-[#15803D] hover:to-[#16A34A] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  <FolderPlus className="w-4 h-4" />
                  Add Category
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {categories.map((cat) => {
                  const subList = cat.subCategories || [];
                  const isOffline = Boolean(cat.isOffline);
                  const isToggling = togglingCategorySlug === cat.slug;
                  return (
                    <div
                      key={cat.slug}
                      className={`p-5 rounded-2xl border flex flex-col gap-4 transition-colors ${
                        isOffline
                          ? 'bg-[#FFFDFD] border-[#FCA5A5]'
                          : 'bg-white border-[#EFE7DC]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#FFF6EC] shrink-0">
                          <SmartImage
                            src={cat.image}
                            alt={cat.name}
                            className={`w-full h-full object-cover transition-opacity ${
                              isOffline ? 'opacity-55 grayscale-[35%]' : ''
                            }`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="font-display text-lg font-bold text-[#0F172A] truncate">
                              {cat.name}
                            </h3>
                            {isOffline && (
                              <span className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] text-[10px] font-extrabold">
                                Offline
                              </span>
                            )}
                            {cat.isCustom && (
                              <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-extrabold">
                                Custom
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#64748B] truncate mt-0.5">
                            /{cat.slug} · {cat.itemCount} items · {subList.length} sub-categories
                          </p>
                          {cat.tagline && (
                            <p className="text-xs text-[#52525B] line-clamp-1 mt-0.5">
                              {cat.tagline}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditCategory(cat)}
                            title={`Edit ${cat.name}`}
                            aria-label={`Edit ${cat.name}`}
                            className="w-9 h-9 rounded-full bg-[#FFF6EC] hover:bg-[#EA580C] text-[#EA580C] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteCategory(cat)}
                            title={`Delete ${cat.name}`}
                            aria-label={`Delete ${cat.name}`}
                            className="w-9 h-9 rounded-full bg-[#F8F5F0] hover:bg-[#FEE2E2] text-[#475569] hover:text-[#DC2626] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Online / Offline Visibility Toggle */}
                      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#F3EFE8]">
                        <button
                          type="button"
                          aria-pressed={!isOffline}
                          disabled={isToggling}
                          onClick={() => void handleToggleCategoryOffline(cat, false)}
                          className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                            !isOffline
                              ? 'bg-[#16A34A] text-white shadow-xs'
                              : 'bg-[#F8F5F0] border border-[#E2E8F0] text-[#475569] hover:border-[#16A34A] hover:text-[#16A34A]'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Online
                        </button>
                        <button
                          type="button"
                          aria-pressed={isOffline}
                          disabled={isToggling}
                          onClick={() => void handleToggleCategoryOffline(cat, true)}
                          className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                            isOffline
                              ? 'bg-[#DC2626] text-white shadow-xs'
                              : 'bg-[#F8F5F0] border border-[#E2E8F0] text-[#475569] hover:border-[#DC2626] hover:text-[#DC2626]'
                          }`}
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          Offline
                        </button>
                      </div>

                      {/* Sub-Categories List */}
                      <div className="pt-3 border-t border-[#F3EFE8] space-y-2.5">
                        <p className="text-xs font-bold text-[#0F172A]">Sub-Categories</p>
                        {subList.length === 0 ? (
                          <p className="text-xs text-[#94A3B8]">
                            No sub-categories yet. Add one below.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {subList.map((sub) => {
                              const isRenaming =
                                renamingSub?.categorySlug === cat.slug &&
                                renamingSub?.oldName === sub;
                              if (isRenaming) {
                                return (
                                  <div
                                    key={sub}
                                    className="inline-flex items-center gap-1 bg-[#FFF6EC] border border-[#EA580C] rounded-full px-2 py-1"
                                  >
                                    <input
                                      type="text"
                                      value={renamingSub.value}
                                      maxLength={PRODUCT_LIMITS.subCategoryMaxLength}
                                      onChange={(e) =>
                                        setRenamingSub({ ...renamingSub, value: e.target.value })
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          void handleCommitRenameSubCategory();
                                        } else if (e.key === 'Escape') {
                                          setRenamingSub(null);
                                        }
                                      }}
                                      autoFocus
                                      className="w-28 bg-transparent text-xs font-semibold text-[#0F172A] focus:outline-none px-1"
                                    />
                                    <button
                                      type="button"
                                      disabled={
                                        inlineBusyKey === `rename-${cat.slug}-${sub}`
                                      }
                                      onClick={() => void handleCommitRenameSubCategory()}
                                      aria-label="Save sub-category name"
                                      className="w-6 h-6 rounded-full bg-[#16A34A] text-white flex items-center justify-center cursor-pointer disabled:opacity-50"
                                    >
                                      <Check className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setRenamingSub(null)}
                                      aria-label="Cancel rename"
                                      className="w-6 h-6 rounded-full bg-white text-[#475569] flex items-center justify-center cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                );
                              }
                              const subItemCount = products.filter(
                                (p) => p.category === cat.slug && p.subCategory === sub
                              ).length;
                              return (
                                <span
                                  key={sub}
                                  className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-[#F8F5F0] border border-[#EFE7DC] text-xs font-semibold text-[#0F172A]"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedCategory(cat.slug);
                                      setSelectedSubCategory(sub);
                                      setAdminTab('products');
                                    }}
                                    title={`View ${sub} items`}
                                    className="inline-flex items-center gap-1 hover:text-[#EA580C] transition-colors cursor-pointer"
                                  >
                                    <span>{sub}</span>
                                    <span className="text-[11px] font-bold text-[#64748B] tabular-nums">
                                      ({subItemCount})
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRenamingSub({
                                        categorySlug: cat.slug,
                                        oldName: sub,
                                        value: sub,
                                      })
                                    }
                                    title={`Rename ${sub}`}
                                    aria-label={`Rename ${sub}`}
                                    className="w-5 h-5 rounded-full hover:bg-white text-[#64748B] hover:text-[#EA580C] flex items-center justify-center cursor-pointer"
                                  >
                                    <Edit3 className="w-2.5 h-2.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => requestDeleteSubCategory(cat, sub)}
                                    title={`Delete ${sub}`}
                                    aria-label={`Delete ${sub}`}
                                    className="w-5 h-5 rounded-full hover:bg-[#FEE2E2] text-[#64748B] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {/* Quick add sub-category row */}
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            maxLength={PRODUCT_LIMITS.subCategoryMaxLength}
                            value={inlineSubInputs[cat.slug] || ''}
                            onChange={(e) =>
                              setInlineSubInputs((prev) => ({
                                ...prev,
                                [cat.slug]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleQuickAddSubCategory(cat);
                              }
                            }}
                            placeholder={`New sub-category in ${cat.shortName}...`}
                            className="flex-1 px-3.5 py-2 rounded-full bg-[#FFFDF9] border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#EA580C]"
                          />
                          <button
                            type="button"
                            disabled={
                              inlineBusyKey === `add-${cat.slug}` ||
                              !(inlineSubInputs[cat.slug] || '').trim()
                            }
                            onClick={() => void handleQuickAddSubCategory(cat)}
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#0F172A] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {deletedBaseCategories.length > 0 && (
                <div className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#EFE7DC]">
                  <p className="text-xs font-bold text-[#64748B] mb-2.5">Hidden Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {deletedBaseCategories.map((cat) => (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => void restoreCategory(cat.slug)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#EFE7DC] hover:border-[#16A34A] text-xs font-semibold text-[#0F172A] hover:text-[#16A34A] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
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

              {/* Filter, Search & Add Product Toolbar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-6 border-b border-[#EFE7DC]">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSelectedSubCategory('all');
                    }}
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
                      onClick={() => {
                        setSelectedCategory(cat.slug);
                        setSelectedSubCategory('all');
                      }}
                      className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        selectedCategory === cat.slug
                          ? 'bg-[#0F172A] text-white'
                          : 'bg-white border border-[#EFE7DC] text-[#334155] hover:border-[#0F172A]'
                      }`}
                    >
                      {cat.shortName} ({cat.itemCount}){cat.isOffline ? ' · Off' : ''}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                  <div className="relative flex-1 lg:w-64">
                    <Search className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search product name or size..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#EFE7DC] text-sm focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={openAddProduct}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] hover:from-[#15803D] hover:to-[#16A34A] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Add Product
                  </button>
                </div>
              </div>

              {selectedCategory !== 'all' && selectedCategorySubCategories.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="text-xs font-semibold text-[#64748B] shrink-0 mr-0.5">
                    Sub-Category:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSubCategory('all')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedSubCategory === 'all'
                        ? 'bg-[#EA580C] text-white'
                        : 'bg-[#FFF6EC] text-[#334155] hover:bg-[#FFEDD5]'
                    }`}
                  >
                    All ({products.filter((p) => p.category === selectedCategory).length})
                  </button>
                  {selectedCategorySubCategories.map((sub) => {
                    const count = products.filter(
                      (p) => p.category === selectedCategory && p.subCategory === sub
                    ).length;
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setSelectedSubCategory(sub)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          selectedSubCategory === sub
                            ? 'bg-[#EA580C] text-white'
                            : 'bg-[#FFF6EC] text-[#334155] hover:bg-[#FFEDD5]'
                        }`}
                      >
                        {sub} ({count})
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Product Management Grid */}
              {!overridesReady && Object.keys(overridesMap).length === 0 ? (
                <div className="py-16 text-center bg-white rounded-2xl border border-[#EFE7DC]">
                  <p className="font-display text-xl font-bold text-[#0F172A] mb-1">
                    Loading saved products...
                  </p>
                  <p className="text-sm text-[#52525B]">
                    Fetching latest saved prices and details from the database.
                  </p>
                </div>
              ) : filteredProducts.length === 0 ? (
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
                    const isCustom = Boolean(override?.isCustom);
                    const isOffline = Boolean(product.isOffline);
                    const isToggling = togglingProductId === product.id;
                    return (
                      <div
                        key={product.id}
                        className={`flex flex-col justify-between p-4 rounded-2xl border transition-all ${
                          isOffline
                            ? 'bg-[#FFFDFD] border-[#FCA5A5]'
                            : isEdited
                              ? 'bg-white border-[#16A34A]/50 shadow-xs'
                              : 'bg-white border-[#EFE7DC]'
                        }`}
                      >
                        <div className="flex items-start gap-3.5 mb-3">
                          <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#FFF6EC] shrink-0">
                            <SmartImage
                              src={product.image}
                              alt={product.name}
                              className={`w-full h-full object-cover transition-opacity ${
                                isOffline ? 'opacity-55 grayscale-[35%]' : ''
                              }`}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="text-[10px] font-bold text-[#64748B]">
                                {product.subCategory || product.categoryLabel}
                              </span>
                              {isOffline && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] text-[10px] font-extrabold">
                                  Offline
                                </span>
                              )}
                              {isCustom && (
                                <span className="px-2 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-[10px] font-extrabold">
                                  New
                                </span>
                              )}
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

                        {/* Online / Offline Visibility Toggle */}
                        <div className="grid grid-cols-2 gap-2 py-2.5 border-t border-[#F3EFE8]">
                          <button
                            type="button"
                            aria-pressed={!isOffline}
                            disabled={isToggling}
                            onClick={() => void handleToggleProductOffline(product, false)}
                            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                              !isOffline
                                ? 'bg-[#16A34A] text-white shadow-xs'
                                : 'bg-[#F8F5F0] border border-[#E2E8F0] text-[#475569] hover:border-[#16A34A] hover:text-[#16A34A]'
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Online
                          </button>
                          <button
                            type="button"
                            aria-pressed={isOffline}
                            disabled={isToggling}
                            onClick={() => void handleToggleProductOffline(product, true)}
                            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                              isOffline
                                ? 'bg-[#DC2626] text-white shadow-xs'
                                : 'bg-[#F8F5F0] border border-[#E2E8F0] text-[#475569] hover:border-[#DC2626] hover:text-[#DC2626]'
                            }`}
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            Offline
                          </button>
                        </div>

                        <div className="pt-2.5 border-t border-[#F3EFE8] flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditor(product)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:from-[#EA580C] hover:to-[#DC2626] text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit Product
                          </button>

                          {isEdited && !isCustom && (
                            <button
                              type="button"
                              onClick={() => void handleReset(product)}
                              disabled={resettingId === product.id}
                              title="Reset to default"
                              aria-label={`Reset ${product.name} to default`}
                              className="w-9 h-9 rounded-full bg-[#F8F5F0] hover:bg-[#FFF6EC] text-[#475569] hover:text-[#EA580C] flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => requestDeleteProduct(product)}
                            title={`Delete ${product.name}`}
                            aria-label={`Delete ${product.name}`}
                            className="w-9 h-9 rounded-full bg-[#F8F5F0] hover:bg-[#FEE2E2] text-[#475569] hover:text-[#DC2626] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Add / Edit Product Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4"
          onClick={() => !saving && !uploadingImage && setEditing(null)}
          role="dialog"
          aria-modal="true"
          aria-label={editing.mode === 'add' ? 'Add new product' : 'Edit product details'}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-[#EFE7DC] shadow-2xl animate-fade-rise"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 px-6 py-4 bg-white border-b border-[#EFE7DC] flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  {editing.mode === 'add' ? 'Add New Product' : 'Edit Product'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {activeCategoryForProductForm?.name || editing.category} · Changes go live immediately
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                disabled={saving || uploadingImage}
                aria-label="Close editor"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F8F5F0] text-[#0F172A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form noValidate onSubmit={(e) => void handleSaveProduct(e)} className="p-6 space-y-4">
              {/* Live Thumbnail Preview */}
              <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#FFFDF9] border border-[#EFE7DC]">
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#FFF6EC] shrink-0">
                  <SmartImage
                    src={editing.image}
                    alt={editing.name || 'Product preview'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#0F172A] truncate">
                    {editing.name || 'Product Name'}
                  </p>
                  <p className="text-xs text-[#64748B] truncate">
                    {editing.subCategory || activeCategoryForProductForm?.name || editing.category} ·{' '}
                    {editing.serving || 'Size'}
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
                  placeholder="e.g., Crispy Chicken Wings"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-category"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
                    Category *
                  </label>
                  <select
                    id="edit-category"
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({ ...editing, category: e.target.value as CategoryId })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  >
                    {categories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-subcategory"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
                    Sub-Category
                  </label>
                  <input
                    id="edit-subcategory"
                    type="text"
                    list="admin-subcat-options"
                    maxLength={PRODUCT_LIMITS.subCategoryMaxLength}
                    value={editing.subCategory}
                    onChange={(e) => setEditing({ ...editing, subCategory: e.target.value })}
                    placeholder="Pick or type new..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  />
                  <datalist id="admin-subcat-options">
                    {availableSubsForProductForm.map((sub) => (
                      <option key={sub} value={sub} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-serving"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
                    Size / Serving *
                  </label>
                  <input
                    id="edit-serving"
                    type="text"
                    required
                    maxLength={PRODUCT_LIMITS.servingMaxLength}
                    value={editing.serving}
                    onChange={(e) => setEditing({ ...editing, serving: e.target.value })}
                    placeholder="e.g., 6 Pieces or 500g"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-prep" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    Prep Time (optional)
                  </label>
                  <input
                    id="edit-prep"
                    type="text"
                    maxLength={PRODUCT_LIMITS.prepTimeMaxLength}
                    value={editing.prepTime}
                    onChange={(e) => setEditing({ ...editing, prepTime: e.target.value })}
                    placeholder="e.g., 20 min"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-price"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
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
                  <label
                    htmlFor="edit-compare"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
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
                  <label
                    htmlFor="edit-badge"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
                    Badge Label
                  </label>
                  <select
                    id="edit-badge"
                    value={editing.badge}
                    onChange={(e) =>
                      setEditing({ ...editing, badge: e.target.value as ProductBadge | '' })
                    }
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
                  <label
                    htmlFor="edit-stock"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
                    Stock Status
                  </label>
                  <select
                    id="edit-stock"
                    value={editing.inStock ? 'in_stock' : 'out_of_stock'}
                    onChange={(e) =>
                      setEditing({ ...editing, inStock: e.target.value === 'in_stock' })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>
              </div>

              {/* Customer Visibility Toggle */}
              <div>
                <p className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Customer Visibility
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={!editing.isOffline}
                    onClick={() => setEditing({ ...editing, isOffline: false })}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      !editing.isOffline
                        ? 'bg-[#16A34A] text-white shadow-xs'
                        : 'bg-[#F8F5F0] border border-[#E2E8F0] text-[#475569] hover:border-[#16A34A] hover:text-[#16A34A]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Online
                  </button>
                  <button
                    type="button"
                    aria-pressed={editing.isOffline}
                    onClick={() => setEditing({ ...editing, isOffline: true })}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      editing.isOffline
                        ? 'bg-[#DC2626] text-white shadow-xs'
                        : 'bg-[#F8F5F0] border border-[#E2E8F0] text-[#475569] hover:border-[#DC2626] hover:text-[#DC2626]'
                    }`}
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    Offline
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-description"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  Description *
                </label>
                <textarea
                  id="edit-description"
                  rows={3}
                  required
                  maxLength={PRODUCT_LIMITS.descriptionMaxLength}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder="Short description shown on the menu..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm resize-none focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              {/* Picture Upload + Optional URL */}
              <div className="space-y-2.5 p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#EFE7DC]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-[#0F172A]">
                    Product Picture *
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      ref={productFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleProductFileChange(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => productFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0F172A] hover:bg-[#EA580C] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingImage ? 'Compressing...' : 'Upload Photo'}
                    </button>
                  </div>
                </div>

                {editing.image.startsWith('data:image/') ? (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-xs">
                    <span className="font-semibold text-[#15803D] truncate">
                      Uploaded photo ready ({Math.round(editing.image.length / 1024)} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, image: '' })}
                      className="text-[#DC2626] font-bold hover:underline cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <input
                    id="edit-image"
                    type="text"
                    maxLength={PRODUCT_LIMITS.imageMaxLength}
                    value={editing.image}
                    onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                    placeholder="Or paste image URL / path..."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-mono focus:outline-none focus:border-[#EA580C]"
                  />
                )}
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#F3EFE8]">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  disabled={saving || uploadingImage}
                  className="px-5 py-2.5 rounded-full bg-[#F8F5F0] hover:bg-[#EFE7DC] text-[#0F172A] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] hover:from-[#15803D] hover:to-[#16A34A] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : editing.mode === 'add' ? 'Add Product' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {editingCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4"
          onClick={() => !savingCategory && !uploadingCategoryImage && setEditingCategory(null)}
          role="dialog"
          aria-modal="true"
          aria-label={editingCategory.mode === 'add' ? 'Add category' : 'Edit category'}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-[#EFE7DC] shadow-2xl animate-fade-rise"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 px-6 py-4 bg-white border-b border-[#EFE7DC] flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  {editingCategory.mode === 'add' ? 'Add New Category' : 'Edit Category'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  Updates live across the homepage and menu immediately
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                disabled={savingCategory || uploadingCategoryImage}
                aria-label="Close category editor"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F8F5F0] text-[#0F172A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              noValidate
              onSubmit={(e) => void handleSaveCategory(e)}
              className="p-6 space-y-4"
            >
              {categoryFormError && (
                <p className="text-xs font-semibold text-[#DC2626] bg-[#FEE2E2]/80 rounded-xl px-3.5 py-2.5">
                  {categoryFormError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="cat-name"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
                    Category Name *
                  </label>
                  <input
                    id="cat-name"
                    type="text"
                    required
                    maxLength={PRODUCT_LIMITS.categoryLabelMaxLength}
                    value={editingCategory.name}
                    onChange={(e) =>
                      setEditingCategory({ ...editingCategory, name: e.target.value })
                    }
                    placeholder="e.g., Drinks & Shakes"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cat-short"
                    className="block text-xs font-bold text-[#0F172A] mb-1.5"
                  >
                    Short Name (optional)
                  </label>
                  <input
                    id="cat-short"
                    type="text"
                    maxLength={60}
                    value={editingCategory.shortName}
                    onChange={(e) =>
                      setEditingCategory({ ...editingCategory, shortName: e.target.value })
                    }
                    placeholder="e.g., Drinks"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cat-tagline"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  Short Tagline (optional)
                </label>
                <input
                  id="cat-tagline"
                  type="text"
                  maxLength={PRODUCT_LIMITS.taglineMaxLength}
                  value={editingCategory.tagline}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, tagline: e.target.value })
                  }
                  placeholder="e.g., Cold drinks, shakes & fresh juices"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              <div>
                <label
                  htmlFor="cat-desc"
                  className="block text-xs font-bold text-[#0F172A] mb-1.5"
                >
                  Description (optional)
                </label>
                <textarea
                  id="cat-desc"
                  rows={2}
                  maxLength={PRODUCT_LIMITS.descriptionMaxLength}
                  value={editingCategory.description}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2E8F0] text-sm resize-none focus:outline-none focus:border-[#EA580C]"
                />
              </div>

              {/* Customer Visibility Toggle */}
              <div>
                <p className="block text-xs font-bold text-[#0F172A] mb-1.5">
                  Customer Visibility
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={!editingCategory.isOffline}
                    onClick={() => setEditingCategory({ ...editingCategory, isOffline: false })}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      !editingCategory.isOffline
                        ? 'bg-[#16A34A] text-white shadow-xs'
                        : 'bg-[#F8F5F0] border border-[#E2E8F0] text-[#475569] hover:border-[#16A34A] hover:text-[#16A34A]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Online
                  </button>
                  <button
                    type="button"
                    aria-pressed={editingCategory.isOffline}
                    onClick={() => setEditingCategory({ ...editingCategory, isOffline: true })}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      editingCategory.isOffline
                        ? 'bg-[#DC2626] text-white shadow-xs'
                        : 'bg-[#F8F5F0] border border-[#E2E8F0] text-[#475569] hover:border-[#DC2626] hover:text-[#DC2626]'
                    }`}
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    Offline
                  </button>
                </div>
              </div>

              {/* Sub-Categories Builder */}
              <div className="space-y-2.5 p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#EFE7DC]">
                <label className="block text-xs font-bold text-[#0F172A]">Sub-Categories</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={PRODUCT_LIMITS.subCategoryMaxLength}
                    value={editingCategory.newSubInput}
                    onChange={(e) =>
                      setEditingCategory({ ...editingCategory, newSubInput: e.target.value })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubInModal();
                      }
                    }}
                    placeholder="e.g., Cold Drinks"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs focus:outline-none focus:border-[#EA580C]"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubInModal}
                    className="px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {editingCategory.subCategories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {editingCategory.subCategories.map((sub) => (
                      <span
                        key={sub}
                        className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-white border border-[#EFE7DC] text-xs font-semibold text-[#0F172A]"
                      >
                        {sub}
                        <button
                          type="button"
                          onClick={() =>
                            setEditingCategory({
                              ...editingCategory,
                              subCategories: editingCategory.subCategories.filter((s) => s !== sub),
                            })
                          }
                          aria-label={`Remove ${sub}`}
                          className="w-4 h-4 rounded-full hover:bg-[#FEE2E2] text-[#64748B] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Category Picture Upload + Optional URL */}
              <div className="space-y-2.5 p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#EFE7DC]">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#FFF6EC] shrink-0">
                    <SmartImage
                      src={editingCategory.image || '/assets/hero-banner.webp'}
                      alt={editingCategory.name || 'Category preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#0F172A]">Category Photo</p>
                    <p className="text-[11px] text-[#64748B]">
                      Optional — uses store banner if left empty
                    </p>
                  </div>
                  <input
                    ref={categoryFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleCategoryFileChange(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingCategoryImage}
                    onClick={() => categoryFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0F172A] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingCategoryImage ? 'Compressing...' : 'Upload'}
                  </button>
                </div>

                {editingCategory.image.startsWith('data:image/') ? (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-xs">
                    <span className="font-semibold text-[#15803D] truncate">
                      Uploaded photo ready ({Math.round(editingCategory.image.length / 1024)} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingCategory({ ...editingCategory, image: '' })}
                      className="text-[#DC2626] font-bold hover:underline cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <input
                    type="text"
                    maxLength={PRODUCT_LIMITS.imageMaxLength}
                    value={editingCategory.image}
                    onChange={(e) =>
                      setEditingCategory({ ...editingCategory, image: e.target.value })
                    }
                    placeholder="Or paste image URL / path..."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs font-mono focus:outline-none focus:border-[#EA580C]"
                  />
                )}
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#F3EFE8]">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  disabled={savingCategory || uploadingCategoryImage}
                  className="px-5 py-2.5 rounded-full bg-[#F8F5F0] hover:bg-[#EFE7DC] text-[#0F172A] text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCategory || uploadingCategoryImage}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] hover:from-[#15803D] hover:to-[#16A34A] text-white text-sm font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {savingCategory
                    ? 'Saving...'
                    : editingCategory.mode === 'add'
                      ? 'Add Category'
                      : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-page Confirm Delete Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4"
          onClick={() => !deleting && setConfirmDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-label={confirmDelete.title}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-[#EFE7DC] p-6 shadow-2xl animate-fade-rise"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mb-4">
              {confirmDelete.kind === 'order-cancel' ? (
                <Ban className="w-5 h-5" />
              ) : (
                <Trash2 className="w-5 h-5" />
              )}
            </div>
            <h2 className="font-display text-xl font-bold text-[#0F172A] mb-1.5">
              {confirmDelete.title}
            </h2>
            <p className="text-sm text-[#52525B] leading-relaxed mb-6">
              {confirmDelete.message}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="px-5 py-2.5 rounded-full bg-[#F8F5F0] hover:bg-[#EFE7DC] text-[#0F172A] text-sm font-semibold cursor-pointer"
              >
                {confirmDelete.kind === 'order-cancel' ? 'Keep Order' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => void handleExecuteDelete()}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {confirmDelete.kind === 'order-cancel' ? (
                  <Ban className="w-4 h-4" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                {deleting
                  ? confirmDelete.busyLabel || 'Deleting...'
                  : confirmDelete.confirmLabel || 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
