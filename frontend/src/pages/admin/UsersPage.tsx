import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { userService } from "../../services/userService";
import { formatDate } from "../../utils/format";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import Pagination from "../../components/ui/Pagination";
import type { AdminUser, PaginatedResponse } from "../../types";
import { Search, ToggleLeft, ToggleRight, Download, X } from "lucide-react";
import toast from "react-hot-toast";

export default function UsersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "user" | "admin">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<PaginatedResponse<AdminUser>>({
    queryKey: ["admin-users", { page, search }],
    queryFn: () =>
      userService
        .adminList({ page, per_page: 15, search: search || undefined })
        .then((r) => r.data),
  });

  const filteredUsers = useMemo(() => {
    if (!data?.data) return [];
    return data.data.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter === "active" && !u.is_active) return false;
      if (statusFilter === "inactive" && u.is_active) return false;
      return true;
    });
  }, [data?.data, roleFilter, statusFilter]);

  const hasFilterActive = roleFilter !== "all" || statusFilter !== "all" || search !== "";

  const resetFilters = () => {
    setSearch("");
    setRoleFilter("all");
    setStatusFilter("all");
    setPage(1);
  };

  const exportUsersCSV = () => {
    if (!filteredUsers || filteredUsers.length === 0) {
      toast.error("Tidak ada data pengguna untuk diekspor");
      return;
    }
    const headers = ["Nama", "Email", "Role", "Status", "Tanggal Bergabung"];
    const rows = filteredUsers.map((u) => [
      `"${u.name.replace(/"/g, '""')}"`,
      `"${u.email.replace(/"/g, '""')}"`,
      u.role === "admin" ? "Administrator" : "Member",
      u.is_active ? "Aktif" : "Nonaktif",
      formatDate(u.created_at),
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `data-pengguna-rusty-shop-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Data pengguna berhasil diekspor ke CSV!");
  };

  const handleToggle = async (id: string) => {
    try {
      await userService.toggleStatus(id);
      toast.success("Status pengguna diperbarui");
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    } catch {
      toast.error("Gagal mengubah status");
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Manajemen Pengguna
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Kelola data akun pelanggan dan administrator toko
          </p>
        </div>
        <button
          onClick={exportUsersCSV}
          className="flex items-center gap-1.5 px-3.5 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 bg-white transition-colors shadow-2xs font-medium shrink-0"
        >
          <Download size={15} /> Ekspor Data Pengguna (CSV)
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
              placeholder="Cari nama atau email..."
              className="input-field pl-9 text-sm"
            />
          </div>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as "all" | "user" | "admin")}
            className="input-field text-sm py-2 px-3 bg-white w-full sm:w-auto"
          >
            <option value="all">Semua Role</option>
            <option value="user">Member (Pelanggan)</option>
            <option value="admin">Administrator</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "inactive")}
            className="input-field text-sm py-2 px-3 bg-white w-full sm:w-auto"
          >
            <option value="all">Semua Status Akun</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>

          {/* Reset Filters */}
          {hasFilterActive && (
            <button
              onClick={resetFilters}
              className="text-xs text-red-600 hover:text-red-700 hover:underline flex items-center gap-1 font-medium px-2 py-1"
            >
              <X size={13} /> Reset Filter
            </button>
          )}
        </div>

        <div className="text-xs text-gray-500 text-right">
          Total <strong>{filteredUsers.length}</strong> pengguna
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
                    Nama
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Email
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Role
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Status
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Bergabung
                  </th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 uppercase">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-gray-500 text-sm">
                      Tidak ada pengguna yang cocok dengan kriteria pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 font-semibold text-sm text-gray-900">
                        {user.name}
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600">
                        {user.email}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                            user.role === "admin"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {user.role === "admin" ? "Admin" : "Member"}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                            user.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-600"
                          }`}
                        >
                          {user.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-500">
                        {formatDate(user.created_at)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          onClick={() => handleToggle(user.id)}
                          className={`p-1.5 rounded transition-colors ${
                            user.is_active
                              ? "text-green-600 hover:bg-green-50"
                              : "text-gray-400 hover:bg-gray-100"
                          }`}
                          title={
                            user.is_active
                              ? "Nonaktifkan akun"
                              : "Aktifkan akun"
                          }
                        >
                          {user.is_active ? (
                            <ToggleRight size={22} />
                          ) : (
                            <ToggleLeft size={22} />
                          )}
                        </button>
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
    </div>
  );
}
