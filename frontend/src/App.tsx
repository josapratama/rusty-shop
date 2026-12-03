import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Layouts
import UserLayout from "./layouts/UserLayout";
import AdminLayout from "./layouts/AdminLayout";

// Guards
import PrivateRoute from "./components/guards/PrivateRoute";
import AdminRoute from "./components/guards/AdminRoute";

// User Pages
import HomePage from "./pages/user/HomePage";
import CatalogPage from "./pages/user/CatalogPage";
import ProductDetailPage from "./pages/user/ProductDetailPage";
import CategoryPage from "./pages/user/CategoryPage";
import SearchPage from "./pages/user/SearchPage";
import CartPage from "./pages/user/CartPage";
import CheckoutPage from "./pages/user/CheckoutPage";
import LoginPage from "./pages/user/LoginPage";
import RegisterPage from "./pages/user/RegisterPage";
import ProfilePage from "./pages/user/ProfilePage";
import OrderHistoryPage from "./pages/user/OrderHistoryPage";
import OrderDetailPage from "./pages/user/OrderDetailPage";
import WishlistPage from "./pages/user/WishlistPage";
import AboutPage from "./pages/user/AboutPage";
import ContactPage from "./pages/user/ContactPage";
import FaqPage from "./pages/user/FaqPage";
import PrivacyPage from "./pages/user/PrivacyPage";
import TermsPage from "./pages/user/TermsPage";

// Admin Pages (lazy-loaded to keep storefront bundle fast)
const AdminDashboard = lazy(() => import("./pages/admin/DashboardPage"));
const AdminCategories = lazy(() => import("./pages/admin/CategoriesPage"));
const AdminProducts = lazy(() => import("./pages/admin/ProductsPage"));
const AdminUsers = lazy(() => import("./pages/admin/UsersPage"));
const AdminOrders = lazy(() => import("./pages/admin/OrdersPage"));
const AdminCoupons = lazy(() => import("./pages/admin/CouponsPage"));
const AdminReports = lazy(() => import("./pages/admin/ReportsPage"));
const AdminSettings = lazy(() => import("./pages/admin/SettingsPage"));
const AdminLoginPage = lazy(() => import("./pages/admin/LoginPage"));
import AuthCallbackPage from "./pages/AuthCallbackPage";

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ScrollToTop />
      <Routes>
        {/* Admin Login & SSO Callback */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />

        {/* Admin Routes */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* User Routes */}
        <Route path="/" element={<UserLayout />}>
          <Route index element={<HomePage />} />
          <Route path="catalog" element={<CatalogPage />} />
          <Route path="products/:slug" element={<ProductDetailPage />} />
          <Route path="category/:slug" element={<CategoryPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="terms" element={<TermsPage />} />

          {/* Protected user routes */}
          <Route
            path="cart"
            element={
              <PrivateRoute>
                <CartPage />
              </PrivateRoute>
            }
          />
          <Route
            path="checkout"
            element={
              <PrivateRoute>
                <CheckoutPage />
              </PrivateRoute>
            }
          />
          <Route
            path="profile"
            element={
              <PrivateRoute>
                <ProfilePage />
              </PrivateRoute>
            }
          />
          <Route
            path="orders"
            element={
              <PrivateRoute>
                <OrderHistoryPage />
              </PrivateRoute>
            }
          />
          <Route
            path="orders/:id"
            element={
              <PrivateRoute>
                <OrderDetailPage />
              </PrivateRoute>
            }
          />
          <Route
            path="wishlist"
            element={
              <PrivateRoute>
                <WishlistPage />
              </PrivateRoute>
            }
          />
        </Route>
      </Routes>
    </Suspense>
  );
}
