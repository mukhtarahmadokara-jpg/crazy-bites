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
import { CATEGORIES } from './data/menuData';
import { toSubCategorySlug } from './data/grocerySubMenus';

const AppRouter: React.FC = () => {
  const { currentPath } = useStore();

  const renderPage = () => {
    if (currentPath.startsWith('/product/')) {
      const slug = currentPath.replace('/product/', '');
      return <ProductDetailPage slug={slug} />;
    }

    if (currentPath.startsWith('/grocery/')) {
      const subSlug = currentPath.replace('/grocery/', '').replace(/\/+$/, '');
      const grocerySubs = CATEGORIES.find((c) => c.slug === 'grocery')?.subCategories || [];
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
        return <MenuPage initialCategory="ready-to-eat" />;
      case '/ready-to-cook':
        return <MenuPage initialCategory="ready-to-cook" />;
      case '/bakery':
        return <MenuPage initialCategory="bakery" />;
      case '/grocery':
        return <MenuPage initialCategory="grocery" />;
      case '/burgers':
        return <MenuPage initialCategory="ready-to-eat" initialSubCategory="Burgers" />;
      case '/seekh-kebab':
        return <MenuPage initialCategory="ready-to-eat" initialSubCategory="Seekh Kebab" />;
      case '/karahi':
        return <MenuPage initialCategory="ready-to-eat" initialSubCategory="Chicken Karahi" />;
      case '/biryani':
        return <MenuPage initialCategory="ready-to-eat" initialSubCategory="Biryani" />;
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
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#111827]">
      <Header />
      <main className="flex-1 w-full">{renderPage()}</main>
      <Footer />

      <SearchModal />
      <CartDrawer />
      <AccountDrawer />
      <Toast />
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
