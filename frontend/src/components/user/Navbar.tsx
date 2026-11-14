import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, User, Search, Menu, X, LogOut, Heart } from "lucide-react";
import { useState, useRef, useEffect, type FormEvent } from "react";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";
import { useQuery } from "@tanstack/react-query";
import { cartService } from "../../services/cartService";
import { productService } from "../../services/productService";
import { configService } from "../../services/configService";
import { formatCurrency } from "../../utils/format";
import type { Cart } from "../../types";
import toast from "react-hot-toast";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const { user, token, logout } = useAuthStore();
  const { itemCount, setItemCount } = useCartStore();
  const navigate = useNavigate();
  const userMenuRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const { data: config } = useQuery({
    queryKey: ["config"],
    queryFn: () => configService.get().then((r) => r.data.data),
  });

  const shopName = config?.shop_name || "Online Shop";

  // Live autocomplete results
  const { data: searchResults, isFetching: searchingProducts } = useQuery({
    queryKey: ["search-autocomplete", searchQuery.trim()],
    queryFn: () =>
      productService
        .list({ search: searchQuery.trim(), per_page: 5 })
        .then((r) => r.data.data),
    enabled: searchQuery.trim().length >= 2,
  });

  const { data: cartData } = useQuery<Cart>({
    queryKey: ["cart"],
    queryFn: () => cartService.get().then((r) => r.data.data),
    enabled: !!token,
  });

  useEffect(() => {
    if (cartData) {
      const totalQty =
        cartData.items?.reduce((acc, i) => acc + i.quantity, 0) ?? 0;
      setItemCount(totalQty);
    }
  }, [cartData, setItemCount]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowSearchDropdown(false);
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  const handleLogout = () => {
    logout();
    toast.success("Berhasil logout");
    navigate("/");
  };

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="text-xl font-bold text-primary-600 flex items-center gap-1.5 shrink-0">
            <span>🛍️</span>
            <span>{shopName}</span>
          </Link>

          {/* Search - desktop */}
          <div ref={searchContainerRef} className="hidden md:flex flex-1 max-w-md mx-6 relative">
            <form onSubmit={handleSearch} className="w-full">
              <div className="relative w-full">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSearchDropdown(true);
                  }}
                  onFocus={() => setShowSearchDropdown(true)}
                  placeholder="Cari produk..."
                  className="w-full pl-4 pr-10 py-2 border border-gray-300 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-gray-50 focus:bg-white transition-all"
                />
                <button
                  type="submit"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary-600"
                >
                  <Search size={16} />
                </button>
              </div>
            </form>

            {/* Live Autocomplete Dropdown */}
            {showSearchDropdown && searchQuery.trim().length >= 2 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                <div className="p-2 border-b border-gray-50 text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Hasil Pencarian Cepat</span>
                  {searchingProducts && <span className="text-primary-500 animate-pulse">Mencari...</span>}
                </div>
                {searchResults && searchResults.length > 0 ? (
                  <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
                    {searchResults.map((item) => (
                      <Link
                        key={item.id}
                        to={`/products/${item.slug}`}
                        onClick={() => {
                          setShowSearchDropdown(false);
                          setSearchQuery("");
                        }}
                        className="flex items-center gap-3 p-2.5 hover:bg-gray-50 transition-colors group"
                      >
                        <img
                          src={item.primary_image || "https://placehold.co/48x48?text=No+Img"}
                          alt={item.name}
                          className="w-10 h-10 object-cover rounded-md shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-gray-900 group-hover:text-primary-600 truncate">
                            {item.name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs font-bold text-primary-600">
                              {formatCurrency(item.price)}
                            </span>
                            <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                              {item.category_name}
                            </span>
                            {item.stock === 0 && (
                              <span className="text-[10px] text-red-500 font-semibold">
                                Habis
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))}
                    <button
                      onClick={handleSearch}
                      className="w-full text-center py-2 text-xs text-primary-600 font-medium hover:bg-primary-50 transition-colors block border-t border-gray-100"
                    >
                      Lihat Semua Hasil untuk "{searchQuery}" →
                    </button>
                  </div>
                ) : !searchingProducts ? (
                  <div className="p-4 text-center text-xs text-gray-500">
                    Tidak ditemukan produk dengan kata kunci "{searchQuery}"
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            {/* Wishlist */}
            <Link
              to="/wishlist"
              className="p-2 text-gray-600 hover:text-red-500 transition-colors"
              title="Wishlist Saya"
            >
              <Heart size={21} />
            </Link>

            {/* Cart */}
            <Link
              to="/cart"
              className="relative p-2 text-gray-600 hover:text-primary-600"
            >
              <ShoppingCart size={22} />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {itemCount > 9 ? "9+" : itemCount}
                </span>
              )}
            </Link>

            {/* User menu */}
            {token ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 text-gray-600 hover:text-primary-600"
                >
                  <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                    <User size={16} className="text-primary-600" />
                  </div>
                  <span className="hidden md:block text-sm font-medium">
                    {user?.name?.split(" ")[0]}
                  </span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
                    <Link
                      to="/profile"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      Akun Saya
                    </Link>
                    <Link
                      to="/orders"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      Pesanan Saya
                    </Link>
                    <Link
                      to="/wishlist"
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      Wishlist Saya
                    </Link>
                    <hr className="my-1" />
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                    >
                      <LogOut size={14} />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn-primary text-sm py-1.5 px-4">
                Masuk
              </Link>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden text-gray-600"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile search */}
        {menuOpen && (
          <div className="md:hidden pb-3 space-y-3">
            <form onSubmit={handleSearch}>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari produk..."
                  className="w-full pl-4 pr-10 py-2 border border-gray-300 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <button
                  type="submit"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  <Search size={16} />
                </button>
              </div>
            </form>
            <div className="flex flex-col gap-1">
              <Link
                to="/catalog"
                className="px-2 py-1.5 text-sm text-gray-700 hover:text-primary-600"
                onClick={() => setMenuOpen(false)}
              >
                Katalog
              </Link>
              <Link
                to="/about"
                className="px-2 py-1.5 text-sm text-gray-700 hover:text-primary-600"
                onClick={() => setMenuOpen(false)}
              >
                Tentang Kami
              </Link>
              <Link
                to="/contact"
                className="px-2 py-1.5 text-sm text-gray-700 hover:text-primary-600"
                onClick={() => setMenuOpen(false)}
              >
                Kontak
              </Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
