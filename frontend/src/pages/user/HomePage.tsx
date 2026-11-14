import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import ProductCard from "../../components/ui/ProductCard";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import type { Category, PaginatedResponse, ProductListItem } from "../../types";
import { ArrowRight, Flame, Zap } from "lucide-react";

export default function HomePage() {
  const [timeLeft, setTimeLeft] = useState<{ hours: string; minutes: string; seconds: string }>({
    hours: "00",
    minutes: "00",
    seconds: "00",
  });

  useEffect(() => {
    const calculateRemaining = () => {
      const now = new Date();
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);
      const diff = Math.max(0, endOfDay.getTime() - now.getTime());
      const hours = String(Math.floor(diff / (1000 * 60 * 60))).padStart(2, "0");
      const minutes = String(Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))).padStart(2, "0");
      const seconds = String(Math.floor((diff % (1000 * 60)) / 1000)).padStart(2, "0");
      setTimeLeft({ hours, minutes, seconds });
    };

    calculateRemaining();
    const interval = setInterval(calculateRemaining, 1000);
    return () => clearInterval(interval);
  }, []);

  const { data: productsData, isLoading: loadingProducts } = useQuery<
    PaginatedResponse<ProductListItem>
  >({
    queryKey: ["products", { per_page: 8 }],
    queryFn: () => productService.list({ per_page: 8 }).then((r) => r.data),
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: () => categoryService.list().then((r) => r.data.data),
  });

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-700 text-white">
        <div className="max-w-7xl mx-auto px-4 py-20 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Belanja Mudah, Harga Terjangkau
          </h1>
          <p className="text-primary-100 text-lg mb-8 max-w-xl mx-auto">
            Temukan ribuan produk berkualitas dengan pengiriman cepat ke seluruh
            Indonesia.
          </p>
          <Link
            to="/catalog"
            className="bg-white text-primary-600 font-semibold px-8 py-3 rounded-full hover:bg-primary-50 transition-colors inline-flex items-center gap-2"
          >
            Mulai Belanja <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Kategori</h2>
          <Link
            to="/catalog"
            className="text-primary-600 text-sm font-medium hover:underline flex items-center gap-1"
          >
            Lihat semua <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {categories?.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="card p-4 text-center hover:shadow-md transition-shadow group flex flex-col items-center justify-center"
            >
              {cat.image_url ? (
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  className="w-14 h-14 rounded-full object-cover mb-2 border border-gray-100 group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="w-14 h-14 bg-primary-50 rounded-full flex items-center justify-center mb-2 group-hover:bg-primary-100 transition-colors">
                  <span className="text-2xl">🏷️</span>
                </div>
              )}
              <p className="text-sm font-medium text-gray-700 group-hover:text-primary-600 transition-colors">
                {cat.name}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 pb-16">
        {/* Flash Sale / Promo Diskon Section */}
        {productsData?.data?.some(
          (p) => p.original_price && p.original_price > p.price
        ) && (
          <div className="mb-14 bg-gradient-to-r from-red-500/10 via-amber-500/10 to-transparent p-6 rounded-2xl border border-red-200/80">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center text-white shadow-sm">
                  <Flame size={24} className="animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">
                      FLASH SALE HARI INI
                    </h2>
                    <span className="hidden sm:inline-block px-2 py-0.5 bg-red-600 text-white font-extrabold text-[10px] rounded uppercase tracking-wider">
                      Terbatas
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Diskon spesial pilihan terbaik dengan stok terbatas
                  </p>
                </div>
              </div>

              {/* Countdown Timer */}
              <div className="flex items-center gap-2 bg-white/90 backdrop-blur-sm border border-red-200 px-4 py-2 rounded-xl shadow-xs">
                <span className="text-xs font-semibold text-gray-500 flex items-center gap-1">
                  <Zap size={13} className="text-amber-500" fill="currentColor" /> Berakhir dalam:
                </span>
                <div className="flex items-center gap-1 font-mono font-bold text-sm">
                  <span className="bg-gray-900 text-amber-400 px-2 py-1 rounded shadow-xs">
                    {timeLeft.hours}
                  </span>
                  <span className="text-gray-700">:</span>
                  <span className="bg-gray-900 text-amber-400 px-2 py-1 rounded shadow-xs">
                    {timeLeft.minutes}
                  </span>
                  <span className="text-gray-700">:</span>
                  <span className="bg-red-600 text-white px-2 py-1 rounded shadow-xs animate-pulse">
                    {timeLeft.seconds}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {productsData.data
                .filter((p) => p.original_price && p.original_price > p.price)
                .map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Produk Pilihan</h2>
          <Link
            to="/catalog"
            className="text-primary-600 text-sm font-medium hover:underline flex items-center gap-1"
          >
            Lihat semua <ArrowRight size={14} />
          </Link>
        </div>

        {loadingProducts ? (
          <LoadingSpinner />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {productsData?.data?.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Banner */}
      <section className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Pembayaran Mudah & Aman</h2>
          <p className="text-gray-400 mb-8">
            Transfer bank atau bayar di tempat. Proses cepat dan terpercaya.
          </p>
          <div className="flex justify-center gap-8 flex-wrap">
            {[
              "🏦 Transfer Bank",
              "🚚 COD",
              "📦 Pengiriman Cepat",
              "🔒 Transaksi Aman",
            ].map((item) => (
              <div key={item} className="text-center">
                <p className="text-lg">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
