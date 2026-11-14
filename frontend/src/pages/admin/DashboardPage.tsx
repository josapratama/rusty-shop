import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { adminService } from "../../services/adminService";
import { formatCurrency, formatDateTime } from "../../utils/format";
import StatusBadge from "../../components/ui/StatusBadge";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import type { DashboardStats } from "../../types";
import { Users, Package, ShoppingBag, TrendingUp, Clock, AlertTriangle, ArrowRight } from "lucide-react";

interface StatCard {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
}

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["admin-dashboard"],
    queryFn: () => adminService.getDashboard().then((r) => r.data.data),
  });

  if (isLoading) return <LoadingSpinner />;

  const cards: StatCard[] = [
    {
      label: "Total Pengguna",
      value: stats?.total_users ?? 0,
      icon: Users,
      color: "bg-blue-500",
    },
    {
      label: "Total Produk",
      value: stats?.total_products ?? 0,
      icon: Package,
      color: "bg-green-500",
    },
    {
      label: "Total Pesanan",
      value: stats?.total_orders ?? 0,
      icon: ShoppingBag,
      color: "bg-purple-500",
    },
    {
      label: "Total Pendapatan",
      value: formatCurrency(stats?.total_revenue ?? 0),
      icon: TrendingUp,
      color: "bg-orange-500",
    },
    {
      label: "Stok Kritis (≤ 5)",
      value: stats?.low_stock_count ?? 0,
      icon: AlertTriangle,
      color: (stats?.low_stock_count ?? 0) > 0 ? "bg-amber-500" : "bg-gray-400",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
              </div>
              <div
                className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center`}
              >
                <Icon size={22} className="text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Alerts Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Pending orders alert */}
        {(stats?.pending_orders ?? 0) > 0 ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Clock size={20} className="text-yellow-600 shrink-0" />
              <p className="text-sm text-yellow-800">
                Ada <strong>{stats?.pending_orders}</strong> pesanan menunggu konfirmasi pembayaran
              </p>
            </div>
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-yellow-700 hover:underline shrink-0 flex items-center gap-1"
            >
              Lihat <ArrowRight size={14} />
            </Link>
          </div>
        ) : null}

        {/* Low stock alert */}
        {(stats?.low_stock_count ?? 0) > 0 ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} className="text-amber-600 shrink-0" />
              <p className="text-sm text-amber-800">
                Perhatian: <strong>{stats?.low_stock_count}</strong> produk memiliki stok menipis (≤ 5 unit)
              </p>
            </div>
            <Link
              to="/admin/products"
              className="text-xs font-semibold text-amber-700 hover:underline shrink-0 flex items-center gap-1"
            >
              Restock <ArrowRight size={14} />
            </Link>
          </div>
        ) : null}
      </div>

      {/* Low Stock Products Section (if any) */}
      {(stats?.low_stock_products?.length ?? 0) > 0 && (
        <div className="card mb-8 border-amber-200 bg-amber-50/30">
          <div className="p-4 border-b border-amber-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
              <AlertTriangle size={18} className="text-amber-600" />
              Daftar Produk Perlu Restock Cepat
            </div>
            <Link
              to="/admin/products"
              className="text-xs text-amber-700 hover:underline font-medium flex items-center gap-1"
            >
              Kelola Semua Produk <ArrowRight size={13} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-amber-100/50 text-xs text-amber-900 uppercase">
                <tr>
                  <th className="text-left px-5 py-2.5">Nama Produk</th>
                  <th className="text-left px-5 py-2.5">Harga</th>
                  <th className="text-left px-5 py-2.5">Sisa Stok</th>
                  <th className="text-right px-5 py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-200/50">
                {stats?.low_stock_products?.map((p) => (
                  <tr key={p.id} className="hover:bg-amber-100/30">
                    <td className="px-5 py-2.5 font-medium text-gray-900">{p.name}</td>
                    <td className="px-5 py-2.5 text-gray-600">{formatCurrency(p.price)}</td>
                    <td className="px-5 py-2.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          p.stock === 0
                            ? "bg-red-100 text-red-700 border border-red-300"
                            : "bg-amber-100 text-amber-800 border border-amber-300"
                        }`}
                      >
                        {p.stock === 0 ? "Habis (0)" : `Sisa ${p.stock}`}
                      </span>
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <Link
                        to="/admin/products"
                        className="text-xs bg-white border border-gray-300 hover:bg-gray-50 px-2.5 py-1 rounded-md text-gray-700 font-medium inline-block shadow-2xs"
                      >
                        Edit Stok
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent orders */}
      <div className="card">
        <div className="p-5 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Pesanan Terbaru</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                  No. Pesanan
                </th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                  Pelanggan
                </th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                  Total
                </th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                  Tanggal
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stats?.recent_orders?.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 text-sm font-medium">
                    {order.order_number}
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-600">
                    {order.user_name}
                  </td>
                  <td className="px-5 py-3 text-sm font-medium">
                    {formatCurrency(order.total)}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-500">
                    {formatDateTime(order.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
