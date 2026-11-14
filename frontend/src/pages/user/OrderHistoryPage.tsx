import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { orderService } from "../../services/orderService";
import { cartService } from "../../services/cartService";
import { formatCurrency, formatDate } from "../../utils/format";
import StatusBadge from "../../components/ui/StatusBadge";
import Pagination from "../../components/ui/Pagination";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import type {
  OrderListItem,
  OrderStatus,
  PaginatedResponse,
} from "../../types";
import { Package, RotateCcw, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";

interface StatusFilter {
  value: OrderStatus | "";
  label: string;
}

const STATUS_FILTERS: StatusFilter[] = [
  { value: "", label: "Semua" },
  { value: "pending", label: "Menunggu" },
  { value: "paid", label: "Dibayar" },
  { value: "processing", label: "Diproses" },
  { value: "shipped", label: "Dikirim" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

export default function OrderHistoryPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<PaginatedResponse<OrderListItem>>({
    queryKey: ["orders", { page, status }],
    queryFn: () =>
      orderService
        .list({ page, per_page: 10, status: status || undefined })
        .then((r) => r.data),
  });

  const handleReorder = async (e: React.MouseEvent, orderId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setReorderingId(orderId);
    try {
      const res = await orderService.get(orderId);
      const order = res.data.data;
      if (!order.items || order.items.length === 0) {
        toast.error("Tidak ada produk dalam pesanan ini");
        return;
      }

      let successCount = 0;
      for (const item of order.items) {
        try {
          await cartService.addItem({
            product_id: item.product_id,
            quantity: item.quantity,
          });
          successCount++;
        } catch {
          // ignore individual failures
        }
      }

      if (successCount > 0) {
        void queryClient.invalidateQueries({ queryKey: ["cart"] });
        toast.success(`${successCount} produk dimasukkan ke keranjang!`);
        navigate("/cart");
      } else {
        toast.error("Produk pada pesanan ini mungkin sedang tidak tersedia.");
      }
    } catch {
      toast.error("Gagal memproses Beli Lagi");
    } finally {
      setReorderingId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Riwayat Pesanan</h1>

      {/* Status filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => {
              setStatus(f.value);
              setPage(1);
            }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              status === f.value
                ? "bg-primary-600 text-white shadow-xs"
                : "bg-white border border-gray-300 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSpinner />
      ) : data?.data?.length === 0 ? (
        <div className="text-center py-20">
          <Package size={64} className="mx-auto mb-4 text-gray-300" />
          <p className="text-xl text-gray-500 mb-2">Belum ada pesanan</p>
          <Link to="/catalog" className="btn-primary mt-4 inline-block">
            Mulai Belanja
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {data?.data?.map((order) => (
              <div
                key={order.id}
                className="card p-5 hover:shadow-md transition-shadow border border-gray-200/80"
              >
                <div className="flex items-start justify-between mb-3 border-b border-gray-100 pb-3">
                  <div>
                    <Link
                      to={`/orders/${order.id}`}
                      className="font-bold text-gray-900 hover:text-primary-600 transition-colors flex items-center gap-1.5"
                    >
                      {order.order_number}
                      <ChevronRight size={16} className="text-gray-400" />
                    </Link>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {formatDate(order.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div>
                    <span className="text-xs text-gray-500 block">Metode Pembayaran</span>
                    <span className="text-sm font-medium text-gray-700">
                      {order.payment_method === "bank_transfer"
                        ? "Transfer Bank"
                        : "Bayar di Tempat (COD)"}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-gray-500 block">Total Belanja</span>
                    <span className="font-extrabold text-primary-600 text-base">
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </div>

                {/* Quick Action Footer */}
                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                  {order.status !== "pending" && (
                    <button
                      onClick={(e) => handleReorder(e, order.id)}
                      disabled={reorderingId === order.id}
                      className="px-3.5 py-1.5 bg-primary-50 text-primary-700 hover:bg-primary-100 border border-primary-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <RotateCcw
                        size={13}
                        className={reorderingId === order.id ? "animate-spin" : ""}
                      />
                      {reorderingId === order.id ? "Menambahkan..." : "Beli Lagi"}
                    </button>
                  )}
                  <Link
                    to={`/orders/${order.id}`}
                    className="px-3.5 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-lg text-xs font-medium transition-colors"
                  >
                    Rincian Pesanan
                  </Link>
                </div>
              </div>
            ))}
          </div>
          <Pagination meta={data?.meta} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
