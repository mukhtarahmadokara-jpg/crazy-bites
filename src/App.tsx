import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { CartDrawer } from './components/CartDrawer';
import { AccountDrawer } from './components/AccountDrawer';
import { Toast } from './components/Toast';
import { OfflineIndicator } from './components/OfflineIndicator';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { WishlistPage } from './pages/WishlistPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { LegalPage } from './pages/LegalPage';
import { AdminPage } from './pages/AdminPage';
import { ArrowLeft, Clock, Home } from 'lucide-react';
import { CATEGORIES } from './data/menuData';
import { toSubCategorySlug } from './data/grocerySubMenus';
import { isCategoryComingSoon } from './utils/availability';

const ComingSoonPage: React.FC<{ title: string }> = ({ title }) => {
  const { navigate } = useStore();
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[#FEF9C3] text-[#B45309] flex items-center justify-center mx-auto mb-5">
        <Clock className="w-8 h-8" />
      </div>
      <span className="inline-block px-3.5 py-1 rounded-full bg-[#0F172A] text-[#FACC15] text-xs font-extrabold tracking-wide mb-3">
        Coming Soon
      </span>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] mb-3">
        {title}
      </h1>
      <p className="text-sm text-[#52525B] leading-relaxed mb-7">
        This section is temporarily unavailable while we prepare it. Ready to Eat, Ready to Cook, and Bakery Items are open for ordering.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-6 py-3 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold cursor-pointer transition-colors"
        >
          Back to Home
        </button>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="px-6 py-3 rounded-full bg-white border border-[#EFE7DC] hover:border-[#0F172A] text-[#0F172A] text-sm font-bold cursor-pointer transition-colors"
        >
          Browse Menu
        </button>
      </div>
    </div>
  );
};

const NAV_PILL_CLASS =
  'inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#EFE7DC] hover:border-[#EA580C] text-[#0F172A] hover:text-[#EA580C] text-xs font-bold shadow-2xs transition-colors cursor-pointer';

const AppRouter: React.FC = () => {
  const { currentPath, navigate, goBack, categories } = useStore();

  const renderPage = () => {
    if (currentPath.startsWith('/product/')) {
      const slug = currentPath.replace('/product/', '');
      return <ProductDetailPage slug={slug} />;
    }

    if (currentPath.startsWith('/grocery/')) {
      if (isCategoryComingSoon('grocery')) {
        return <ComingSoonPage title="Grocery" />;
      }
      const subSlug = currentPath.replace('/grocery/', '').replace(/\/+$/, '');
      const grocerySubs =
        categories.find((c) => c.slug === 'grocery')?.subCategories ||
        CATEGORIES.find((c) => c.slug === 'grocery')?.subCategories ||
        [];
      const matchedSub = grocerySubs.find((s) => toSubCategorySlug(s) === subSlug);
      if (matchedSub) {
        return <MenuPage initialCategory="grocery" initialSubCategory={matchedSub} />;
      }
      return <MenuPage initialCategory="grocery" />;
    }

    switch (currentPath) {
      case '/':
        return <HomePage />;
      case '/admin':
        return <AdminPage />;
      case '/menu':
        return <MenuPage initialCategory="all" />;
      case '/ready-to-eat':
        return categories.some((c) => c.slug === 'ready-to-eat') ? (
          <MenuPage initialCategory="ready-to-eat" />
        ) : (
          <ComingSoonPage title="Ready to Eat" />
        );
      case '/ready-to-cook':
        return categories.some((c) => c.slug === 'ready-to-cook') ? (
          <MenuPage initialCategory="ready-to-cook" />
        ) : (
          <ComingSoonPage title="Ready to Cook" />
        );
      case '/bakery':
        return categories.some((c) => c.slug === 'bakery') ? (
          <MenuPage initialCategory="bakery" />
        ) : (
          <ComingSoonPage title="Bakery Items" />
        );
      case '/grocery':
        return isCategoryComingSoon('grocery') || !categories.some((c) => c.slug === 'grocery') ? (
          <ComingSoonPage title="Grocery" />
        ) : (
          <MenuPage initialCategory="grocery" />
        );
      case '/burgers':
        return categories.some((c) => c.slug === 'ready-to-eat') ? (
          <MenuPage initialCategory="ready-to-eat" initialSubCategory="Burgers" />
        ) : (
          <ComingSoonPage title="Ready to Eat" />
        );
      case '/seekh-kebab':
        return categories.some((c) => c.slug === 'ready-to-eat') ? (
          <MenuPage initialCategory="ready-to-eat" initialSubCategory="Seekh Kebab" />
        ) : (
          <ComingSoonPage title="Ready to Eat" />
        );
      case '/karahi':
        return categories.some((c) => c.slug === 'ready-to-eat') ? (
          <MenuPage initialCategory="ready-to-eat" initialSubCategory="Chicken Karahi" />
        ) : (
          <ComingSoonPage title="Ready to Eat" />
        );
      case '/biryani':
        return categories.some((c) => c.slug === 'ready-to-eat') ? (
          <MenuPage initialCategory="ready-to-eat" initialSubCategory="Biryani" />
        ) : (
          <ComingSoonPage title="Ready to Eat" />
        );
      case '/about':
        return <AboutPage />;
      case '/contact':
        return <ContactPage />;
      case '/cart':
        return <CartPage />;
      case '/checkout':
        return <CheckoutPage />;
      case '/order-confirmation':
        return <OrderConfirmationPage />;
      case '/wishlist':
        return <WishlistPage />;
      case '/privacy':
        return <LegalPage type="privacy" />;
      case '/terms':
        return <LegalPage type="terms" />;
      default: {
        const customSlug = currentPath.replace(/^\/+/, '').replace(/\/+$/, '');
        const matchedCategory = categories.find((c) => c.slug === customSlug);
        if (matchedCategory && !matchedCategory.comingSoon) {
          return <MenuPage initialCategory={matchedCategory.slug} />;
        }
        return <HomePage />;
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#111827]">
      <Header />
      <main className="flex-1 w-full">
        {currentPath !== '/' && (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-0.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={goBack}
                className={NAV_PILL_CLASS}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className={NAV_PILL_CLASS}
              >
                <Home className="w-3.5 h-3.5" />
                Back to Home
              </button>
            </div>
          </div>
        )}
        {renderPage()}
      </main>
      <Footer />

      <SearchModal />
      <CartDrawer />
      <AccountDrawer />
      <Toast />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StoreProvider>
          <AppRouter />
        </StoreProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
