import { useEffect, useState } from "react";
import { authService, type AuthHubConfig } from "../services/authService";
import { ShieldCheck } from "lucide-react";

interface AuthHubButtonProps {
  redirectState?: string;
}

export default function AuthHubButton({ redirectState = "/" }: AuthHubButtonProps) {
  const [config, setConfig] = useState<AuthHubConfig | null>(null);

  useEffect(() => {
    let active = true;
    authService
      .getAuthHubConfig()
      .then((res) => {
        if (active && res.data.data?.enabled) {
          setConfig(res.data.data);
        }
      })
      .catch(() => {
        // Silently hide SSO button if AuthHub config is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  if (!config?.enabled) return null;

  const handleSsoLogin = () => {
    const redirectUri = `${window.location.origin}/auth/callback`;
    const params = new URLSearchParams({
      client_id: config.client_id,
      redirect_uri: redirectUri,
      response_type: "code",
      state: redirectState,
    });
    window.location.href = `${config.authorize_url}?${params.toString()}`;
  };

  return (
    <div className="mt-4">
      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-white px-2 text-gray-400">atau</span>
        </div>
      </div>
      <button
        type="button"
        onClick={handleSsoLogin}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-colors"
      >
        <ShieldCheck className="w-4 h-4 text-primary-600" />
        Masuk dengan AuthHub SSO
      </button>
    </div>
  );
}
