import { useState, useRef, useMemo, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { productService } from "../../services/productService";
import { categoryService } from "../../services/categoryService";
import { adminService } from "../../services/adminService";
import { formatCurrency } from "../../utils/format";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import Pagination from "../../components/ui/Pagination";
import type {
  Category,
  PaginatedResponse,
  ProductImageInput,
  ProductListItem,
} from "../../types";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  Upload,
  Image as ImageIcon,
  Star,
  Filter,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";

interface ProductForm {
  category_id: string;
  name: string;
  description: string;
  price: string;
  original_price: string;
  stock: string;
  weight: string;
  is_active: boolean;
  images: ProductImageInput[];
}

const emptyForm: ProductForm = {
  category_id: "",
  name: "",
  description: "",
  price: "",
  original_price: "",
  stock: "",
  weight: "",
  is_active: true,
  images: [{ image_url: "", is_primary: true, sort_order: 0 }],
};

export default function ProductsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [generatingAi, setGeneratingAi] = useState(false);

  const handleGenerateAiDescription = async () => {
    if (!form.name.trim()) {
      toast.error("Isi nama produk terlebih dahulu");
      return;
    }
    setGeneratingAi(true);
    try {
      const catName = categories?.find((c) => c.id === form.category_id)?.name;
      const res = await adminService.generateDescription({
        name: form.name.trim(),
        category: catName,
        existing_description: form.description.trim() || undefined,
      });
      const desc = res.data?.data?.description;
      if (desc) {
        setForm((prev) => ({ ...prev, description: desc }));
        toast.success("Deskripsi produk berhasil dibuat dengan AI!");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Gagal generate deskripsi AI");
    } finally {
      setGeneratingAi(false);
    }
  };
  const [stockFilter, setStockFilter] = useState<
    "all" | "in_stock" | "low_stock" | "out_of_stock"
  >("all");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImg(true);
    try {
      for (const file of Array.from(files)) {
        const res = await productService.uploadImage(file);
        const url = res.data.data.url;
        setForm((prev) => {
          const validImgs = prev.images.filter((i) => i.image_url.trim() !== "");
          return {
            ...prev,
            images: [
              ...validImgs,
              {
                image_url: url,
                is_primary: validImgs.length === 0,
                sort_order: validImgs.length,
              },
            ],
          };
        });
      }
      toast.success("Foto produk berhasil diunggah!");
    } catch {
      toast.error("Gagal mengunggah foto produk");
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const setPrimaryImage = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) => ({
        ...img,
        is_primary: i === idx,
      })),
    }));
  };

  const removeImage = (idx: number) => {
    setForm((prev) => {
      const filtered = prev.images.filter((_, i) => i !== idx);
      // Ensure at least one primary image remains if array not empty
      if (filtered.length > 0 && !filtered.some((img) => img.is_primary)) {
        filtered[0].is_primary = true;
      }
      return {
        ...prev,
        images: filtered.length > 0 ? filtered : [{ image_url: "", is_primary: true, sort_order: 0 }],
      };
    });
  };

  const { data, isLoading } = useQuery<PaginatedResponse<ProductListItem>>({
    queryKey: ["admin-products", { page, search }],
    queryFn: () =>
      productService
        .adminList({ page, per_page: 15, search: search || undefined })
        .then((r) => r.data),
  });

  const { data: categories } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: () => categoryService.list().then((r) => r.data.data),
  });

  const filteredProducts = useMemo(() => {
    if (!data?.data) return [];
    return data.data.filter((p) => {
      if (selectedCategory && p.category_name !== selectedCategory) {
        return false;
      }
      if (stockFilter === "in_stock" && p.stock <= 10) return false;
      if (stockFilter === "low_stock" && (p.stock <= 0 || p.stock > 10)) return false;
      if (stockFilter === "out_of_stock" && p.stock > 0) return false;
      return true;
    });
  }, [data?.data, selectedCategory, stockFilter]);

  const hasFilterActive = selectedCategory !== "" || stockFilter !== "all" || search !== "";

  const resetAdminFilters = () => {
    setSearch("");
    setSelectedCategory("");
    setStockFilter("all");
    setPage(1);
  };

  const openCreate = () => {
    setEditId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = async (id: string) => {
    try {
      const res = await productService.adminGet(id);
      const p = res.data.data;
      setEditId(id);
      setForm({
        category_id: p.category_id,
        name: p.name,
        description: p.description ?? "",
        price: String(p.price),
        original_price: p.original_price ? String(p.original_price) : "",
        stock: String(p.stock),
        weight: p.weight ? String(p.weight) : "",
        is_active: p.is_active,
        images:
          p.images?.length > 0
            ? p.images.map((i) => ({
                image_url: i.image_url,
                is_primary: i.is_primary,
                sort_order: i.sort_order,
              }))
            : [{ image_url: "", is_primary: true, sort_order: 0 }],
      });
      setShowModal(true);
    } catch {
      toast.error("Gagal memuat data produk");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      category_id: form.category_id,
      name: form.name,
      description: form.description || undefined,
      price: parseFloat(form.price),
      original_price: form.original_price ? parseFloat(form.original_price) : undefined,
      stock: parseInt(form.stock),
      weight: form.weight ? parseFloat(form.weight) : undefined,
      is_active: form.is_active,
      images: form.images.filter((i) => i.image_url),
    };
    try {
      if (editId) {
        await productService.update(editId, payload);
        toast.success("Produk diperbarui");
      } else {
        await productService.create(payload);
        toast.success("Produk ditambahkan");
      }
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      setShowModal(false);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Gagal menyimpan";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus produk ini?")) return;
    try {
      await productService.delete(id);
      toast.success("Produk dihapus");
      void queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Gagal menghapus";
      toast.error(msg);
    }
  };

  const updateImage = (idx: number, value: string) => {
    const imgs = [...form.images];
    imgs[idx] = { ...imgs[idx], image_url: value };
    setForm({ ...form, images: imgs });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Manajemen Produk</h1>
        <button
          onClick={openCreate}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={16} /> Tambah Produk
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search */}
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama produk..."
              className="input-field pl-9 text-sm"
            />
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input-field text-sm py-2 px-3 bg-white w-full sm:w-auto"
          >
            <option value="">Semua Kategori</option>
            {categories?.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          {/* Stock Status Filter */}
          <select
            value={stockFilter}
            onChange={(e) =>
              setStockFilter(
                e.target.value as "all" | "in_stock" | "low_stock" | "out_of_stock"
              )
            }
            className="input-field text-sm py-2 px-3 bg-white w-full sm:w-auto"
          >
            <option value="all">Semua Status Stok</option>
            <option value="in_stock">Stok Aman (&gt; 10)</option>
            <option value="low_stock">Stok Menipis (1 - 10)</option>
            <option value="out_of_stock">Stok Habis (0)</option>
          </select>

          {/* Reset Filters */}
          {hasFilterActive && (
            <button
              onClick={resetAdminFilters}
              className="text-xs text-red-600 hover:text-red-700 hover:underline flex items-center gap-1 font-medium px-2 py-1"
            >
              <X size={13} /> Reset Filter
            </button>
          )}
        </div>

        <div className="text-xs text-gray-500 text-right">
          Menampilkan <strong>{filteredProducts.length}</strong> produk
        </div>
      </div>

      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <>
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Produk
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Kategori
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Harga
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Stok
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Status
                  </th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-gray-500 text-sm">
                      Tidak ada produk yang cocok dengan filter yang dipilih.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              p.primary_image ??
                              "https://placehold.co/40x40?text=?"
                            }
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border border-gray-100 shrink-0"
                          />
                          <span className="font-medium text-sm line-clamp-2">{p.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-500">
                        {p.category_name}
                      </td>
                      <td className="px-5 py-3 text-sm font-semibold text-gray-900">
                        {formatCurrency(p.price)}
                      </td>
                      <td className="px-5 py-3 text-sm">
                        {p.stock === 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                            <AlertTriangle size={11} /> Habis
                          </span>
                        ) : p.stock <= 10 ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                            Sisa {p.stock}
                          </span>
                        ) : (
                          <span className="text-gray-700 font-medium">{p.stock}</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                            p.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {p.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEdit(p.id)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="Edit Produk"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(p.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-colors"
                            title="Hapus Produk"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination meta={data?.meta} onPageChange={setPage} />
        </>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 my-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {editId ? "Edit Produk" : "Tambah Produk"}
              </h2>
              <button onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kategori *
                </label>
                <select
                  required
                  value={form.category_id}
                  onChange={(e) =>
                    setForm({ ...form, category_id: e.target.value })
                  }
                  className="input-field"
                >
                  <option value="">Pilih kategori</option>
                  {categories?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nama Produk *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Deskripsi
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateAiDescription}
                    disabled={generatingAi || !form.name.trim()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 disabled:opacity-50 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {generatingAi ? "Membuat..." : "Generate dengan AI"}
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Harga Jual (Rp) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Harga Coret / Asli (Opsional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Contoh: 150000"
                    value={form.original_price}
                    onChange={(e) =>
                      setForm({ ...form, original_price: e.target.value })
                    }
                    className="input-field"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Stok *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Berat (g)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.weight}
                    onChange={(e) =>
                      setForm({ ...form, weight: e.target.value })
                    }
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Foto Produk
                </label>

                {/* Upload Action Button */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={handleFileUpload}
                />

                <div className="flex gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImg}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 text-primary-700 border border-primary-200 rounded-lg text-xs font-semibold hover:bg-primary-100 transition-colors"
                  >
                    <Upload size={14} />
                    {uploadingImg ? "Mengunggah..." : "Upload Foto (File)"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        images: [
                          ...form.images,
                          {
                            image_url: "",
                            is_primary: form.images.length === 0,
                            sort_order: form.images.length,
                          },
                        ],
                      })
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 text-gray-700 border border-gray-200 rounded-lg text-xs font-semibold hover:bg-gray-100 transition-colors"
                  >
                    <Plus size={14} /> Tambah Input URL
                  </button>
                </div>

                {/* Preview Thumbnail Grid */}
                {form.images.some((i) => i.image_url.trim() !== "") && (
                  <div className="grid grid-cols-3 gap-2 mb-3 p-2 bg-gray-50 rounded-lg border">
                    {form.images.map((img, idx) => {
                      if (!img.image_url.trim()) return null;
                      return (
                        <div
                          key={idx}
                          className={`relative group rounded-lg overflow-hidden border-2 bg-white aspect-square ${
                            img.is_primary ? "border-primary-500 shadow-sm" : "border-gray-200"
                          }`}
                        >
                          <img
                            src={img.image_url}
                            alt="preview"
                            className="w-full h-full object-cover"
                          />
                          {img.is_primary && (
                            <span className="absolute top-1 left-1 bg-primary-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow">
                              Utama
                            </span>
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                            {!img.is_primary && (
                              <button
                                type="button"
                                onClick={() => setPrimaryImage(idx)}
                                title="Jadikan foto utama"
                                className="p-1 bg-white text-gray-800 rounded hover:bg-primary-50 hover:text-primary-600 shadow"
                              >
                                <Star size={12} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeImage(idx)}
                              title="Hapus foto"
                              className="p-1 bg-white text-red-600 rounded hover:bg-red-50 shadow"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* URL inputs */}
                {form.images.map((img, idx) => (
                  <div key={idx} className="flex items-center gap-2 mb-1.5">
                    <input
                      value={img.image_url}
                      onChange={(e) => updateImage(idx, e.target.value)}
                      className="input-field text-xs py-1.5 flex-1"
                      placeholder="https://... atau upload di atas"
                    />
                    {form.images.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="prod_active"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm({ ...form, is_active: e.target.checked })
                  }
                />
                <label htmlFor="prod_active" className="text-sm text-gray-700">
                  Aktif
                </label>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary flex-1"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary flex-1"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
