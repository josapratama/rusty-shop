import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { userService } from "../../services/userService";
import { addressService } from "../../services/addressService";
import { orderService } from "../../services/orderService";
import { wishlistService } from "../../services/wishlistService";
import { useAuthStore } from "../../store/authStore";
import { formatDate } from "../../utils/format";
import type {
  Address,
  ChangePasswordRequest,
  UpdateProfileRequest,
} from "../../types";
import toast from "react-hot-toast";
import {
  User,
  MapPin,
  Lock,
  Trash2,
  ShoppingBag,
  Heart,
  ShieldCheck,
  Calendar,
  ChevronRight,
} from "lucide-react";

type Tab = "profile" | "addresses" | "password";

interface TabItem {
  id: Tab;
  label: string;
  icon: React.ElementType;
}

const tabs: TabItem[] = [
  { id: "profile", label: "Profil", icon: User },
  { id: "addresses", label: "Alamat", icon: MapPin },
  { id: "password", label: "Password", icon: Lock },
];

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const { user, setAuth, token } = useAuthStore();
  const queryClient = useQueryClient();

  const [profileForm, setProfileForm] = useState<UpdateProfileRequest>({
    name: user?.name ?? "",
    phone: user?.phone ?? "",
  });
  const [passwordForm, setPasswordForm] = useState<ChangePasswordRequest>({
    current_password: "",
    new_password: "",
  });
  const [saving, setSaving] = useState(false);

  // Address query for addresses tab and overview
  const { data: addresses, refetch: refetchAddresses } = useQuery<Address[]>({
    queryKey: ["addresses"],
    queryFn: () => addressService.list().then((r) => r.data.data),
  });

  // Query order count for activity overview
  const { data: ordersData } = useQuery({
    queryKey: ["user-orders-count"],
    queryFn: () => orderService.list({ per_page: 1 }).then((r) => r.data),
    enabled: !!token,
  });

  // Query wishlist count for activity overview
  const { data: wishlistData } = useQuery({
    queryKey: ["user-wishlist-count"],
    queryFn: () => wishlistService.list().then((r) => r.data.data),
    enabled: !!token,
  });

  const getInitials = (name?: string) => {
    if (!name) return "U";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const handleUpdateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await userService.updateProfile(profileForm);
      if (user && token) {
        setAuth({ ...user, ...res.data.data }, token);
      }
      toast.success("Profil berhasil diperbarui");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Gagal memperbarui profil";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userService.changePassword(passwordForm);
      toast.success("Password berhasil diubah");
      setPasswordForm({ current_password: "", new_password: "" });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Gagal mengubah password";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm("Hapus alamat ini?")) return;
    try {
      await addressService.delete(id);
      toast.success("Alamat dihapus");
      void refetchAddresses();
    } catch {
      toast.error("Gagal menghapus alamat");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* User Header Profile Card */}
      <div className="card p-6 mb-8 bg-gradient-to-r from-gray-900 via-primary-950 to-gray-900 text-white border-0 shadow-md">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-primary-500 to-indigo-500 flex items-center justify-center text-white text-2xl font-black shadow-lg shrink-0">
            {getInitials(user?.name)}
          </div>

          {/* User Info */}
          <div className="flex-1 text-center sm:text-left min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl font-bold text-white truncate">{user?.name}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary-500/30 text-primary-300 border border-primary-500/40 flex items-center gap-1">
                <ShieldCheck size={12} /> {user?.role === "admin" ? "Administrator" : "Member"}
              </span>
            </div>
            <p className="text-gray-400 text-sm mt-0.5 truncate">{user?.email}</p>
            {user?.created_at && (
              <p className="text-gray-400 text-xs mt-2 flex items-center justify-center sm:justify-start gap-1">
                <Calendar size={13} className="text-gray-400" />
                Bergabung sejak {formatDate(user.created_at)}
              </p>
            )}
          </div>
        </div>

        {/* Activity Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/10">
          <Link
            to="/orders"
            className="bg-white/10 hover:bg-white/15 p-3 rounded-xl text-center transition-colors group block"
          >
            <div className="flex items-center justify-center text-amber-400 mb-1">
              <ShoppingBag size={18} />
            </div>
            <p className="text-lg font-bold text-white">
              {ordersData?.meta?.total ?? 0}
            </p>
            <p className="text-xs text-gray-300 group-hover:text-white transition-colors">
              Pesanan
            </p>
          </Link>

          <Link
            to="/wishlist"
            className="bg-white/10 hover:bg-white/15 p-3 rounded-xl text-center transition-colors group block"
          >
            <div className="flex items-center justify-center text-rose-400 mb-1">
              <Heart size={18} fill="currentColor" />
            </div>
            <p className="text-lg font-bold text-white">
              {wishlistData?.length ?? 0}
            </p>
            <p className="text-xs text-gray-300 group-hover:text-white transition-colors">
              Wishlist
            </p>
          </Link>

          <button
            onClick={() => setActiveTab("addresses")}
            className="bg-white/10 hover:bg-white/15 p-3 rounded-xl text-center transition-colors group"
          >
            <div className="flex items-center justify-center text-sky-400 mb-1">
              <MapPin size={18} />
            </div>
            <p className="text-lg font-bold text-white">
              {addresses?.length ?? 0}
            </p>
            <p className="text-xs text-gray-300 group-hover:text-white transition-colors">
              Alamat
            </p>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-6">
        {/* Tabs */}
        <div className="w-full sm:w-48 shrink-0">
          <nav className="flex sm:flex-col gap-1 overflow-x-auto pb-2 sm:pb-0">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  activeTab === id
                    ? "bg-primary-50 text-primary-700 font-bold"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1">
          {activeTab === "profile" && (
            <div className="card p-6">
              <h2 className="font-semibold text-gray-900 mb-4">
                Informasi Profil
              </h2>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    value={profileForm.name ?? ""}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, name: e.target.value })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    value={user?.email ?? ""}
                    disabled
                    className="input-field bg-gray-50 text-gray-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    No. Telepon
                  </label>
                  <input
                    value={profileForm.phone ?? ""}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, phone: e.target.value })
                    }
                    className="input-field"
                    placeholder="08xxxxxxxxxx"
                  />
                </div>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </form>
            </div>
          )}

          {activeTab === "addresses" && (
            <div className="card p-6">
              <h2 className="font-semibold text-gray-900 mb-4">
                Alamat Tersimpan
              </h2>
              {addresses?.length === 0 ? (
                <p className="text-gray-500 text-sm">
                  Belum ada alamat tersimpan
                </p>
              ) : (
                <div className="space-y-3">
                  {addresses?.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-3 border border-gray-200 rounded-lg"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-sm">
                              {addr.recipient_name}
                            </span>
                            <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                              {addr.label}
                            </span>
                            {addr.is_default && (
                              <span className="text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded">
                                Utama
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600">{addr.phone}</p>
                          <p className="text-sm text-gray-600">
                            {addr.address_line}, {addr.city}, {addr.province}{" "}
                            {addr.postal_code}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="text-red-400 hover:text-red-600 p-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "password" && (
            <div className="card p-6">
              <h2 className="font-semibold text-gray-900 mb-4">
                Ubah Password
              </h2>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password Saat Ini
                  </label>
                  <input
                    type="password"
                    required
                    value={passwordForm.current_password}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        current_password: e.target.value,
                      })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password Baru
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.new_password}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        new_password: e.target.value,
                      })
                    }
                    className="input-field"
                    placeholder="Minimal 6 karakter"
                  />
                </div>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Menyimpan..." : "Ubah Password"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
