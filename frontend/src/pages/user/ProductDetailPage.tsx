import { useState, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { productService } from "../../services/productService";
import { cartService } from "../../services/cartService";
import { wishlistService } from "../../services/wishlistService";
import { reviewService } from "../../services/reviewService";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";
import { formatCurrency, formatDateTime } from "../../utils/format";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ProductCard from "../../components/ui/ProductCard";
import type { ProductDetail, ProductListItem, Review } from "../../types";
import { ShoppingCart, Minus, Plus, ChevronRight, Heart, Star, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [addingToCart, setAddingToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [togglingWishlist, setTogglingWishlist] = useState(false);
  const [starFilter, setStarFilter] = useState<number | null>(null);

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
          <div className="aspect-square rounded-xl overflow-hidden bg-gray-100 mb-3 relative">
            <img
              src={images[selectedImage]?.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {hasDiscount && (
              <span className="absolute top-4 left-4 bg-red-500 text-white font-bold text-sm px-3 py-1 rounded-full shadow">
                Diskon {discountPercent}%
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(idx)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                    selectedImage === idx ? "border-primary-500" : "border-gray-200"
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
              className={`text-sm px-2.5 py-1 rounded-full font-medium ${
                product.stock > 0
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
              className="btn-primary flex-1 py-3 flex items-center justify-center gap-2 text-base font-semibold"
            >
              <ShoppingCart size={20} />
              {addingToCart ? "Menambahkan..." : "Tambah ke Keranjang"}
            </button>
            <button
              onClick={handleToggleWishlist}
              disabled={togglingWishlist}
              className={`p-3 rounded-xl border transition-colors flex items-center justify-center ${
                isWishlisted
                  ? "border-red-500 bg-red-50 text-red-500"
                  : "border-gray-300 text-gray-600 hover:text-red-500 hover:border-red-300"
              }`}
              title="Tambah ke Wishlist"
            >
              <Heart size={22} fill={isWishlisted ? "currentColor" : "none"} />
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
                      className={`w-full flex items-center gap-3 text-xs group hover:bg-white p-1.5 rounded-lg transition-colors text-left ${
                        starFilter === star ? "bg-amber-50 ring-1 ring-amber-300" : ""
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
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  starFilter === null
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
                  className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1 transition-all ${
                    starFilter === star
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
    </div>
  );
}
