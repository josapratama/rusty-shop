import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import ProductCard from "../../components/ui/ProductCard";
import Pagination from "../../components/ui/Pagination";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import type {
  Category,
  PaginatedResponse,
  ProductListItem,
  ProductQueryParams,
} from "../../types";
import { Filter, X, Check } from "lucide-react";

interface Filters {
  category: string;
  search: string;
  min_price: string;
  max_price: string;
  sort: string;
  in_stock_only: boolean;
}

const emptyFilters: Filters = {
  category: "",
  search: "",
  min_price: "",
  max_price: "",
  sort: "newest",
  in_stock_only: false,
};

const PRICE_PRESETS = [
  { label: "< Rp 50rb", min: "", max: "50000" },
  { label: "Rp 50rb - 100rb", min: "50000", max: "100000" },
  { label: "Rp 100rb - 250rb", min: "100000", max: "250000" },
  { label: "> Rp 250rb", min: "250000", max: "" },
];

export default function CatalogPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [showFilters, setShowFilters] = useState(false);

  const queryParams: ProductQueryParams = {
    page,
    per_page: 12,
    ...(filters.category && { category: filters.category }),
    ...(filters.search && { search: filters.search }),
    ...(filters.min_price && { min_price: Number(filters.min_price) }),
    ...(filters.max_price && { max_price: Number(filters.max_price) }),
    ...(filters.sort && { sort: filters.sort }),
  };

  const { data, isLoading } = useQuery<PaginatedResponse<ProductListItem>>({
    queryKey: ["products", queryParams],
    queryFn: () => productService.list(queryParams).then((r) => r.data),
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: () => categoryService.list().then((r) => r.data.data),
  });

  const handleFilterChange = (key: keyof Filters, value: string | boolean) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const setPricePreset = (min: string, max: string) => {
    setFilters((prev) => ({ ...prev, min_price: min, max_price: max }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters(emptyFilters);
    setPage(1);
  };

  const hasActiveFilters =
    filters.category !== "" ||
    filters.search !== "" ||
    filters.min_price !== "" ||
    filters.max_price !== "" ||
    filters.in_stock_only;

  const displayedProducts = useMemo(() => {
    if (!data?.data) return [];
    if (!filters.in_stock_only) return data.data;
    return data.data.filter((p) => p.stock > 0);
  }, [data?.data, filters.in_stock_only]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Katalog Produk</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className="hidden sm:inline">Urutkan:</span>
            <select
              value={filters.sort}
              onChange={(e) => handleFilterChange("sort", e.target.value)}
              className="input-field text-sm py-1.5 px-3 bg-white"
            >
              <option value="newest">Terbaru</option>
              <option value="best_seller">Paling Banyak Terjual</option>
              <option value="rating_desc">Rating Tertinggi</option>
              <option value="price_asc">Harga: Rendah ke Tinggi</option>
              <option value="price_desc">Harga: Tinggi ke Rendah</option>
              <option value="name_asc">Nama (A - Z)</option>
            </select>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 btn-secondary md:hidden py-1.5"
          >
            <Filter size={16} />
            Filter
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Filters */}
        <aside
          className={`w-64 shrink-0 space-y-6 ${showFilters ? "block" : "hidden"} md:block`}
        >
          <div className="card p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Filter</h3>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="text-xs text-red-500 flex items-center gap-1"
                >
                  <X size={12} /> Reset
                </button>
              )}
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kategori
              </label>
              <select
                value={filters.category}
                onChange={(e) => handleFilterChange("category", e.target.value)}
                className="input-field text-sm"
              >
                <option value="">Semua Kategori</option>
                {categories?.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rentang Harga
              </label>
              <div className="space-y-2 mb-3">
                <input
                  type="number"
                  placeholder="Harga minimum (Rp)"
                  value={filters.min_price}
                  onChange={(e) =>
                    handleFilterChange("min_price", e.target.value)
                  }
                  className="input-field text-sm"
                />
                <input
                  type="number"
                  placeholder="Harga maksimum (Rp)"
                  value={filters.max_price}
                  onChange={(e) =>
                    handleFilterChange("max_price", e.target.value)
                  }
                  className="input-field text-sm"
                />
              </div>

              {/* Price Presets */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {PRICE_PRESETS.map((preset) => {
                  const isSelected =
                    filters.min_price === preset.min && filters.max_price === preset.max;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setPricePreset(preset.min, preset.max)}
                      className={`text-[11px] font-medium py-1 px-2 rounded-lg border text-center transition-colors truncate ${
                        isSelected
                          ? "bg-primary-50 border-primary-400 text-primary-700 font-bold"
                          : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* In Stock Only Checkbox */}
            <div className="pt-3 border-t border-gray-100">
              <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700 font-medium select-none">
                <input
                  type="checkbox"
                  checked={filters.in_stock_only}
                  onChange={(e) => handleFilterChange("in_stock_only", e.target.checked)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 w-4 h-4 cursor-pointer"
                />
                <span>Hanya Ready Stock</span>
              </label>
            </div>
          </div>
        </aside>

        {/* Products */}
        <div className="flex-1">
          {isLoading ? (
            <LoadingSpinner />
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-gray-500">
                  {filters.in_stock_only
                    ? `${displayedProducts.length} produk siap kirim (Ready Stock)`
                    : `${data?.meta?.total ?? 0} produk ditemukan`}
                </p>
                {filters.in_stock_only && (
                  <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-medium">
                    Stok Tersedia
                  </span>
                )}
              </div>

              {displayedProducts.length === 0 ? (
                <div className="text-center py-16 text-gray-500 card p-8">
                  <p className="text-lg font-semibold text-gray-700">Tidak ada produk yang cocok</p>
                  <p className="text-sm text-gray-500 mt-1">
                    Coba sesuaikan filter atau reset pencarian Anda.
                  </p>
                  <button
                    onClick={clearFilters}
                    className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {displayedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
              <Pagination meta={data?.meta} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
