import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { productService } from "../../services/productService";
import ProductCard from "../../components/ui/ProductCard";
import Pagination from "../../components/ui/Pagination";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import type { PaginatedResponse, ProductListItem } from "../../types";
import { Search, ArrowUpDown } from "lucide-react";

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("newest");
  const query = searchParams.get("q") ?? "";
  const [searchInput, setSearchInput] = useState(query);

  useEffect(() => {
    setPage(1);
    setSearchInput(query);
  }, [query]);

  const { data, isLoading } = useQuery<PaginatedResponse<ProductListItem>>({
    queryKey: ["products", { search: query, page, sort }],
    queryFn: () =>
      productService
        .list({ search: query, page, per_page: 12, sort })
        .then((r) => r.data),
    enabled: !!query,
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchInput.trim())}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Search Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Hasil Pencarian: <span className="text-primary-600">"{query}"</span>
          </h1>
          {data && (
            <p className="text-sm text-gray-500 mt-1">
              Menemukan <strong>{data.meta?.total ?? 0}</strong> produk yang cocok
            </p>
          )}
        </div>

        {/* Controls: Search Box & Sort */}
        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-64">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari produk lain..."
              className="input-field text-sm pr-8 py-2"
            />
            <button
              type="submit"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary-600"
            >
              <Search size={16} />
            </button>
          </form>

          {data && data.data && data.data.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <ArrowUpDown size={15} className="text-gray-400 shrink-0" />
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="input-field text-sm py-2 px-3 bg-white"
              >
                <option value="newest">Terbaru</option>
                <option value="best_seller">Paling Laris</option>
                <option value="rating_desc">Rating Tertinggi</option>
                <option value="price_asc">Harga: Rendah ke Tinggi</option>
                <option value="price_desc">Harga: Tinggi ke Rendah</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {!query ? (
        <div className="text-center py-16 text-gray-500 card p-12 max-w-md mx-auto">
          <Search size={48} className="mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-semibold text-gray-700">Mulai Pencarian</h3>
          <p className="text-sm text-gray-400 mt-1">
            Ketik nama barang atau kategori yang Anda inginkan di kotak pencarian.
          </p>
        </div>
      ) : isLoading ? (
        <LoadingSpinner />
      ) : data?.data?.length === 0 ? (
        <div className="text-center py-16 text-gray-500 card p-12 max-w-md mx-auto">
          <Search size={48} className="mx-auto mb-4 text-gray-300" />
          <h3 className="text-lg font-bold text-gray-800">Tidak ada produk ditemukan</h3>
          <p className="text-sm text-gray-500 mt-1">
            Tidak ada produk yang cocok dengan kata kunci "{query}". Coba kata kunci yang lebih umum.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {data?.data?.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pagination meta={data?.meta} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
