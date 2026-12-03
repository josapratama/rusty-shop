import { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { productService } from "../../services/productService";
import { cartService } from "../../services/cartService";
import { wishlistService } from "../../services/wishlistService";
import { reviewService } from "../../services/reviewService";
import { aiService } from "../../services/aiService";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";
import { formatCurrency, formatDateTime } from "../../utils/format";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ProductCard from "../../components/ui/ProductCard";
import type { ProductDetail, ProductListItem, Review } from "../../types";
import {
  ShoppingCart,
  Minus,
  Plus,
  ChevronRight,
  Heart,
  Star,
  ShieldCheck,
  Share2,
  Maximize2,
  ChevronLeft,
  X,
  Copy,
  Check,
  Eye,
  Trash2,
  Sparkles,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

interface RecentlyViewedItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  original_price?: number | null;
  image_url?: string | null;
  category_name?: string | null;
  rating?: number | null;
}

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [addingToCart, setAddingToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [togglingWishlist, setTogglingWishlist] = useState(false);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);

  useEffect(() => {
    setAiSummary(null);
  }, [slug]);

  // Lightbox & Share State
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Recently Viewed State
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedItem[]>([]);

  const { token } = useAuthStore();
  const { incrementCount } = useCartStore();
  const queryClient = useQueryClient();

  const { data: product, isLoading } = useQuery<ProductDetail>({
    queryKey: ["product", slug],
    queryFn: () => productService.getBySlug(slug!).then((r) => r.data.data),
    enabled: !!slug,
  });

  const { data: reviews } = useQuery<Review[]>({
    queryKey: ["reviews", product?.id],
    queryFn: () => reviewService.getProductReviews(product!.id).then((r) => r.data.data),
    enabled: !!product?.id,
  });

  const reviewStats = useMemo(() => {
    if (!reviews || reviews.length === 0) {
      return { avgRating: "0.0", counts: [0, 0, 0, 0, 0, 0], total: 0 };
    }
    const total = reviews.length;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const avgRating = (sum / total).toFixed(1);
    const counts = [0, 0, 0, 0, 0, 0];
    for (const r of reviews) {
      if (r.rating >= 1 && r.rating <= 5) counts[r.rating]++;
    }
    return { avgRating, counts, total };
  }, [reviews]);

  const displayedReviews = useMemo(() => {
    if (!reviews) return [];
    if (starFilter === null) return reviews;
    return reviews.filter((r) => r.rating === starFilter);
  }, [reviews, starFilter]);

  const { data: relatedProducts } = useQuery<ProductListItem[]>({
    queryKey: ["related-products", slug],
    queryFn: () => productService.getRelated(slug!).then((r) => r.data.data),
    enabled: !!slug,
  });

  const { data: wishlistIds } = useQuery<string[]>({
    queryKey: ["wishlist-ids"],
    queryFn: () => wishlistService.getIds().then((r) => r.data.data),
    enabled: !!token,
  });

  useEffect(() => {
    if (product && wishlistIds) {
      setIsWishlisted(wishlistIds.includes(product.id));
    }
  }, [product, wishlistIds]);

  // Manage Recently Viewed in localStorage
  useEffect(() => {
    if (!product) return;

    try {
      const stored = localStorage.getItem("rusty_recently_viewed");
      const list: RecentlyViewedItem[] = stored ? JSON.parse(stored) : [];

      // Filter out other views of the currently viewed product
      const others = list.filter((item) => item.id !== product.id);
      setRecentlyViewed(others);

      // Create record for current item
      const currentItem: RecentlyViewedItem = {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        original_price: product.original_price,
        image_url: product.images?.[0]?.image_url ?? null,
        category_name: product.category_name,
        rating: product.rating,
      };

      // Keep up to 8 recent items
      const updated = [currentItem, ...others].slice(0, 8);
      localStorage.setItem("rusty_recently_viewed", JSON.stringify(updated));
    } catch {
      // ignore localStorage errors
    }
  }, [product]);

  const clearRecentlyViewed = () => {
    try {
      localStorage.removeItem("rusty_recently_viewed");
      setRecentlyViewed([]);
      toast.success("Riwayat produk terakhir dilihat dibersihkan");
    } catch { }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      toast.success("Tautan produk berhasil disalin ke clipboard!");
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      toast.error("Gagal menyalin tautan");
    }
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      const totalImgs = product?.images?.length || 1;
      if (e.key === "ArrowLeft") {
        setSelectedImage((prev) => (prev > 0 ? prev - 1 : totalImgs - 1));
      }
      if (e.key === "ArrowRight") {
        setSelectedImage((prev) => (prev < totalImgs - 1 ? prev + 1 : 0));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, product?.images?.length]);

  const handleAddToCart = async () => {
    if (!token) {
      toast.error("Silakan login terlebih dahulu");
      return;
    }
    if (!product) return;
    setAddingToCart(true);
    try {
      await cartService.addItem({ product_id: product.id, quantity });
      incrementCount();
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      toast.success("Produk ditambahkan ke keranjang");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Gagal menambahkan ke keranjang";
      toast.error(msg);
    } finally {
      setAddingToCart(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!token) {
      toast.error("Silakan login untuk menyimpan wishlist");
      return;
    }
    if (!product) return;
    setTogglingWishlist(true);
    try {
      const res = await wishlistService.toggle(product.id);
      const newState = res.data.data.in_wishlist;
      setIsWishlisted(newState);
      toast.success(newState ? "Ditambahkan ke Wishlist" : "Dihapus dari Wishlist");
      void queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      void queryClient.invalidateQueries({ queryKey: ["wishlist-ids"] });
    } catch {
      toast.error("Gagal memperbarui wishlist");
    } finally {
      setTogglingWishlist(false);
    }
  };

  if (isLoading) return <LoadingSpinner />;

  if (!product)
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">Produk tidak ditemukan</p>
        <Link to="/catalog" className="text-primary-600 hover:underline mt-2 block">
          Kembali ke katalog
        </Link>
      </div>
    );

  const images =
    product.images?.length > 0
      ? product.images
      : [
        {
          id: "0",
          image_url: "https://placehold.co/600x600?text=No+Image",
          is_primary: true,
          sort_order: 0,
        },
      ];

  const hasDiscount =
    product.original_price != null && product.original_price > product.price;

  const discountPercent = hasDiscount
    ? Math.round(
      ((Number(product.original_price) - Number(product.price)) /
        Number(product.original_price)) *
      100
    )
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link to="/" className="hover:text-primary-600">Home</Link>
        <ChevronRight size={14} />
        <Link to="/catalog" className="hover:text-primary-600">Katalog</Link>
        <ChevronRight size={14} />
        <Link to={`/category/${product.category_slug}`} className="hover:text-primary-600">
          {product.category_name}
        </Link>
        <ChevronRight size={14} />
        <span className="text-gray-900 truncate max-w-xs">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Images */}
        <div>
          <div
            onClick={() => setLightboxOpen(true)}
            className="aspect-square rounded-xl overflow-hidden bg-gray-100 mb-3 relative cursor-zoom-in group"
            title="Klik untuk memperbesar gambar penuh"
          >
            <img
              src={images[selectedImage]?.image_url}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            {hasDiscount && (
              <span className="absolute top-4 left-4 bg-red-500 text-white font-bold text-sm px-3 py-1 rounded-full shadow">
                Diskon {discountPercent}%
              </span>
            )}
            <div className="absolute bottom-3 right-3 bg-black/60 hover:bg-black/80 text-white py-1.5 px-2.5 rounded-lg backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 text-xs font-medium">
              <Maximize2 size={13} />
              <span>Perbesar Foto</span>
            </div>
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(idx)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 transition-colors ${selectedImage === idx ? "border-primary-500 ring-2 ring-primary-200" : "border-gray-200 hover:border-gray-300"
                    }`}
                >
                  <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <Link
            to={`/category/${product.category_slug}`}
            className="text-sm text-primary-600 hover:underline font-medium"
          >
            {product.category_name}
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-1 mb-2">
            {product.name}
          </h1>

          {/* Rating */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center text-amber-500 font-semibold text-sm">
              <Star size={16} fill="currentColor" className="mr-1" />
              <span>{product.rating ?? "Baru"}</span>
            </div>
            <span className="text-gray-400">•</span>
            <span className="text-sm text-gray-500">
              {reviews?.length ?? product.review_count ?? 0} Ulasan Pembeli
            </span>
            <span className="text-gray-400">•</span>
            <span className="text-sm text-green-600 flex items-center gap-1">
              <ShieldCheck size={16} /> Original & Terjamin
            </span>
          </div>

          {/* Price & Discount */}
          <div className="mb-4">
            {hasDiscount && (
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm text-gray-400 line-through">
                  {formatCurrency(product.original_price!)}
                </span>
                <span className="text-xs bg-red-100 text-red-600 font-semibold px-2 py-0.5 rounded">
                  Hemat {formatCurrency(Number(product.original_price) - Number(product.price))}
                </span>
              </div>
            )}
            <p className="text-3xl font-bold text-primary-600">
              {formatCurrency(product.price)}
            </p>
          </div>

          <div className="flex items-center gap-2 mb-6">
            <span
              className={`text-sm px-2.5 py-1 rounded-full font-medium ${product.stock > 0
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
                }`}
            >
              {product.stock > 0 ? `Stok: ${product.stock} unit` : "Stok Habis"}
            </span>
            {product.weight && (
              <span className="text-sm text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                Berat: {product.weight}g
              </span>
            )}
          </div>

          {product.stock > 0 && (
            <div className="flex items-center gap-4 mb-6">
              <span className="text-sm font-medium text-gray-700">Jumlah:</span>
              <div className="flex items-center border border-gray-300 rounded-lg">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 hover:bg-gray-50 transition-colors"
                >
                  <Minus size={16} />
                </button>
                <span className="px-4 py-2 font-medium min-w-[3rem] text-center">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="p-2 hover:bg-gray-50 transition-colors"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-3 mb-6">
            <button
              onClick={handleAddToCart}
              disabled={product.stock === 0 || addingToCart}
              className="btn-primary flex-1 py-3 flex items-center justify-center gap-2 text-base font-semibold shadow-xs"
            >
              <ShoppingCart size={20} />
              {addingToCart ? "Menambahkan..." : "Tambah ke Keranjang"}
            </button>
            <button
              onClick={handleToggleWishlist}
              disabled={togglingWishlist}
              className={`p-3 rounded-xl border transition-colors flex items-center justify-center ${isWishlisted
                ? "border-red-500 bg-red-50 text-red-500"
                : "border-gray-300 text-gray-600 hover:text-red-500 hover:border-red-300"
                }`}
              title={isWishlisted ? "Hapus dari Wishlist" : "Tambah ke Wishlist"}
            >
              <Heart size={22} fill={isWishlisted ? "currentColor" : "none"} />
            </button>
            <button
              onClick={() => setShowShareModal(true)}
              className="p-3 rounded-xl border border-gray-300 text-gray-600 hover:text-primary-600 hover:border-primary-300 transition-colors flex items-center justify-center"
              title="Bagikan Produk"
            >
              <Share2 size={22} />
            </button>
          </div>

          {product.description && (
            <div className="mt-8 border-t pt-6">
              <h3 className="font-semibold text-gray-900 mb-2">Deskripsi Produk</h3>
              <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Customer Reviews Section */}
      <div className="mt-12 border-t pt-8">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Star size={22} className="text-amber-500" fill="currentColor" />
          Ulasan Pembeli ({reviewStats.total})
        </h2>

        {reviewStats.total === 0 ? (
          <div className="bg-gray-50 rounded-xl p-8 text-center text-gray-500 text-sm">
            Belum ada ulasan untuk produk ini. Jadilah pembeli pertama yang memberikan ulasan!
          </div>
        ) : (
          <div className="space-y-6">
            {/* AI Review Summary */}
            <div className="bg-primary-50/60 border border-primary-100 rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary-600" />
                  <span className="text-sm font-semibold text-gray-900">
                    Ringkasan Ulasan AI
                  </span>
                </div>
                {!aiSummary && (
                  <button
                    type="button"
                    disabled={aiSummaryLoading}
                    onClick={async () => {
                      if (!product?.id) return;
                      setAiSummaryLoading(true);
                      try {
                        const res = await aiService.summarizeReviews(product.id);
                        setAiSummary(res.data.data.summary ?? "Belum cukup ulasan untuk diringkas.");
                      } catch {
                        toast.error("Gagal merangkum ulasan dengan AI");
                      } finally {
                        setAiSummaryLoading(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60 transition-colors"
                  >
                    {aiSummaryLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Meringkas...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        Ringkas Ulasan
                      </>
                    )}
                  </button>
                )}
              </div>
              {aiSummary && (
                <p className="mt-2.5 text-sm text-gray-700 leading-relaxed">
                  {aiSummary}
                </p>
              )}
            </div>

            {/* Rating Breakdown Card */}
            <div className="bg-gray-50/80 border border-gray-200/80 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Left Score Summary */}
              <div className="md:col-span-4 flex flex-col items-center justify-center text-center border-b md:border-b-0 md:border-r border-gray-200 pb-4 md:pb-0 md:pr-4">
                <div className="text-5xl font-black text-gray-900 mb-2 tracking-tight">
                  {reviewStats.avgRating}
                  <span className="text-xl font-medium text-gray-400">/5</span>
                </div>
                <div className="flex text-amber-500 mb-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={20}
                      fill={i < Math.round(Number(reviewStats.avgRating)) ? "currentColor" : "none"}
                      className={
                        i < Math.round(Number(reviewStats.avgRating))
                          ? "text-amber-500"
                          : "text-gray-300"
                      }
                    />
                  ))}
                </div>
                <p className="text-xs text-gray-500">
                  Berdasarkan {reviewStats.total} ulasan terverifikasi
                </p>
              </div>

              {/* Right Star Breakdown Bars */}
              <div className="md:col-span-8 space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = reviewStats.counts[star];
                  const percentage = reviewStats.total > 0 ? (count / reviewStats.total) * 100 : 0;
                  return (
                    <button
                      key={star}
                      onClick={() => setStarFilter(starFilter === star ? null : star)}
                      className={`w-full flex items-center gap-3 text-xs group hover:bg-white p-1.5 rounded-lg transition-colors text-left ${starFilter === star ? "bg-amber-50 ring-1 ring-amber-300" : ""
                        }`}
                    >
                      <div className="flex items-center gap-1 w-12 text-gray-700 font-medium">
                        <span>{star}</span>
                        <Star size={13} className="text-amber-500" fill="currentColor" />
                      </div>
                      <div className="flex-1 bg-gray-200 rounded-full h-2.5 overflow-hidden">
                        <div
                          className="bg-amber-400 h-2.5 rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-gray-500 font-mono text-[11px]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Star Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-xs font-semibold text-gray-600 mr-1">Filter Bintang:</span>
              <button
                onClick={() => setStarFilter(null)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${starFilter === null
                  ? "bg-primary-600 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
              >
                Semua ({reviewStats.total})
              </button>
              {[5, 4, 3, 2, 1].map((star) => (
                <button
                  key={star}
                  onClick={() => setStarFilter(starFilter === star ? null : star)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1 transition-all ${starFilter === star
                    ? "bg-amber-500 text-white shadow-sm"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                >
                  <span>{star}</span>
                  <Star size={11} fill="currentColor" />
                  <span className="text-[10px] opacity-80">({reviewStats.counts[star]})</span>
                </button>
              ))}
            </div>

            {/* Review List */}
            {displayedReviews.length === 0 ? (
              <div className="bg-gray-50 rounded-xl p-8 text-center text-gray-500 text-sm">
                Tidak ada ulasan dengan {starFilter} bintang.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {displayedReviews.map((rev) => (
                  <div key={rev.id} className="card p-4 space-y-2 border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-gray-900">{rev.user_name}</span>
                      <span className="text-xs text-gray-400">{formatDateTime(rev.created_at)}</span>
                    </div>
                    <div className="flex text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          fill={i < rev.rating ? "currentColor" : "none"}
                          className={i < rev.rating ? "text-amber-500" : "text-gray-300"}
                        />
                      ))}
                    </div>
                    {rev.comment && (
                      <p className="text-sm text-gray-600 mt-1 leading-relaxed">{rev.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Related Products */}
      {relatedProducts && relatedProducts.length > 0 && (
        <div className="mt-14 border-t pt-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Produk Terkait Lainnya</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </div>
      )}

      {/* Recently Viewed Products */}
      {recentlyViewed.length > 0 && (
        <div className="mt-14 border-t pt-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Eye size={22} className="text-primary-600" />
              <h2 className="text-xl font-bold text-gray-900">Terakhir Anda Dilihat</h2>
            </div>
            <button
              onClick={clearRecentlyViewed}
              className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 transition-colors"
              title="Hapus riwayat produk terakhir dilihat"
            >
              <Trash2 size={13} />
              <span>Bersihkan Riwayat</span>
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {recentlyViewed.map((item) => (
              <Link
                key={item.id}
                to={`/products/${item.slug}`}
                className="card overflow-hidden group hover:shadow-md transition-shadow flex flex-col border border-gray-100"
              >
                <div className="aspect-square bg-gray-100 overflow-hidden relative">
                  <img
                    src={item.image_url || "https://placehold.co/400x400?text=No+Image"}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {item.original_price && item.original_price > item.price && (
                    <span className="absolute top-2 left-2 bg-red-500 text-white font-bold text-[10px] px-2 py-0.5 rounded-full shadow-xs">
                      Hemat {Math.round(((item.original_price - item.price) / item.original_price) * 100)}%
                    </span>
                  )}
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div>
                    {item.category_name && (
                      <p className="text-[11px] text-gray-400 mb-0.5">{item.category_name}</p>
                    )}
                    <h3 className="font-medium text-xs sm:text-sm text-gray-900 line-clamp-2 group-hover:text-primary-600 transition-colors">
                      {item.name}
                    </h3>
                  </div>
                  <div className="mt-2">
                    <p className="font-bold text-primary-600 text-sm">
                      {formatCurrency(item.price)}
                    </p>
                    {item.original_price && item.original_price > item.price && (
                      <p className="text-[11px] text-gray-400 line-through">
                        {formatCurrency(item.original_price)}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Lightbox Fullscreen Modal */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-between p-4 backdrop-blur-sm">
          {/* Top Bar */}
          <div className="w-full max-w-5xl flex items-center justify-between text-white py-2 px-4 z-10">
            <div className="text-sm font-medium opacity-80">
              Foto {selectedImage + 1} dari {images.length}
            </div>
            <button
              onClick={() => setLightboxOpen(false)}
              className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
              title="Tutup (Esc)"
            >
              <X size={24} />
            </button>
          </div>

          {/* Main Large Image */}
          <div className="relative w-full flex-1 flex items-center justify-center min-h-0">
            {images.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage((prev) => (prev > 0 ? prev - 1 : images.length - 1));
                }}
                className="absolute left-2 sm:left-6 z-10 p-3 rounded-full bg-black/50 hover:bg-black/80 text-white transition-colors border border-white/10"
                title="Foto Sebelumnya (Panah Kiri)"
              >
                <ChevronLeft size={24} />
              </button>
            )}

            <img
              src={images[selectedImage]?.image_url}
              alt={product.name}
              className="max-h-[75vh] max-w-[88vw] object-contain select-none drop-shadow-2xl rounded-lg"
            />

            {images.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage((prev) => (prev < images.length - 1 ? prev + 1 : 0));
                }}
                className="absolute right-2 sm:right-6 z-10 p-3 rounded-full bg-black/50 hover:bg-black/80 text-white transition-colors border border-white/10"
                title="Foto Berikutnya (Panah Kanan)"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </div>

          {/* Bottom Thumbnails */}
          {images.length > 1 && (
            <div className="flex gap-2 max-w-full overflow-x-auto py-3 px-2 z-10">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(idx)}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 transition-opacity ${selectedImage === idx
                    ? "border-primary-400 opacity-100 ring-2 ring-primary-400"
                    : "border-transparent opacity-50 hover:opacity-80"
                    }`}
                >
                  <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Share Product Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 relative shadow-2xl border border-gray-100">
            <button
              onClick={() => setShowShareModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X size={20} />
            </button>

            <h3 className="font-bold text-lg text-gray-900 mb-1 flex items-center gap-2">
              <Share2 size={20} className="text-primary-600" />
              Bagikan Produk
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Bagikan produk ini ke teman atau keluarga Anda
            </p>

            {/* Product Quick Info */}
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl mb-5 border border-gray-100">
              <img
                src={images[0]?.image_url}
                alt={product.name}
                className="w-12 h-12 rounded-lg object-cover"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{product.name}</p>
                <p className="text-xs font-bold text-primary-600 mt-0.5">{formatCurrency(product.price)}</p>
              </div>
            </div>

            {/* Share Options */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              {/* WhatsApp */}
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Lihat produk ini di toko online: ${product.name} - ${window.location.href}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  WA
                </span>
                <span>WhatsApp</span>
              </a>

              {/* Telegram */}
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(product.name)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0">
                  TG
                </span>
                <span>Telegram</span>
              </a>

              {/* Twitter / X */}
              <a
                href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(`Beli ${product.name} di toko kami`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-3 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-800 text-xs font-semibold transition-colors col-span-2 sm:col-span-1"
              >
                <span className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                  𝕏
                </span>
                <span>Twitter / 𝕏</span>
              </a>

              {/* Copy Link Button */}
              <button
                onClick={handleCopyLink}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold transition-colors col-span-2 sm:col-span-1 ${copiedLink
                  ? "border-green-300 bg-green-50 text-green-700"
                  : "border-primary-200 bg-primary-50 hover:bg-primary-100 text-primary-700"
                  }`}
              >
                <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${copiedLink ? "bg-green-600 text-white" : "bg-primary-600 text-white"}`}>
                  {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                </span>
                <span>{copiedLink ? "Tersalin!" : "Salin Tautan"}</span>
              </button>
            </div>

            {/* URL Display */}
            <div className="flex items-center gap-2 p-2 bg-gray-100 rounded-lg text-xs text-gray-500 font-mono overflow-hidden">
              <span className="truncate flex-1">{window.location.href}</span>
              <button
                onClick={handleCopyLink}
                className="text-primary-600 font-bold hover:underline shrink-0"
              >
                {copiedLink ? "Tersalin" : "Salin"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
