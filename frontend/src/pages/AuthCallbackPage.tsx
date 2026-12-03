import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { authService } from "../services/authService";
import { useAuthStore } from "../store/authStore";

export default function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const code = searchParams.get("code");
    const state = searchParams.get("state") ?? "/";
    const error = searchParams.get("error");

    if (error) {
      toast.error(`Login SSO dibatalkan: ${error}`);
      navigate(state === "admin" ? "/admin/login" : "/login", { replace: true });
      return;
    }

    if (!code) {
      toast.error("Kode otorisasi SSO tidak ditemukan");
      navigate("/login", { replace: true });
      return;
    }

    const redirectUri = `${window.location.origin}/auth/callback`;
    authService
      .authHubCallback(code, redirectUri)
      .then((res) => {
        const { token, user } = res.data.data;
        setAuth(user, token);
        toast.success(`Selamat datang, ${user.name}!`);

        if (state === "admin") {
          if (user.role === "admin") {
            navigate("/admin", { replace: true });
          } else {
            toast.error("Akun Anda bukan admin, diarahkan ke beranda.");
            navigate("/", { replace: true });
          }
          return;
        }

        const safeTarget = state.startsWith("/") ? state : "/";
        navigate(safeTarget, { replace: true });
      })
      .catch((err: unknown) => {
        const msg =
          (err as { response?: { data?: { message?: string } } })?.response
            ?.data?.message ?? "Gagal memverifikasi login AuthHub SSO";
        toast.error(msg);
        navigate(state === "admin" ? "/admin/login" : "/login", {
          replace: true,
        });
      });
  }, [searchParams, navigate, setAuth]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600 font-medium">
          Memverifikasi sesi AuthHub SSO...
        </p>
      </div>
    </div>
  );
}
