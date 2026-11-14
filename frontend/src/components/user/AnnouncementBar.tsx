import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Zap, X, ArrowRight } from "lucide-react";

export default function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const isDismissed = sessionStorage.getItem("rusty_announcement_dismissed");
    if (!isDismissed) {
      setDismissed(false);
    }
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem("rusty_announcement_dismissed", "true");
  };

  if (dismissed) return null;

  return (
    <div className="bg-gradient-to-r from-primary-700 via-primary-600 to-indigo-700 text-white text-xs py-2 px-4 relative z-30 transition-all print:hidden shadow-xs">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="flex-1 flex items-center justify-center gap-2 text-center flex-wrap">
          <span className="inline-flex items-center gap-1 font-extrabold uppercase tracking-wider bg-white/20 text-white px-2 py-0.5 rounded text-[10px]">
            <Zap size={11} fill="currentColor" /> Promo Toko
          </span>
          <span className="font-medium text-white/95">
            Bebas Ongkir s.d Rp 150rb & Ekstra Diskon dengan kode voucher{" "}
            <strong className="underline underline-offset-2 tracking-wider">DISKON10</strong>
          </span>
          <Link
            to="/catalog"
            className="hidden sm:inline-flex items-center gap-1 font-bold underline hover:text-primary-200 transition-colors ml-1"
          >
            Belanja Sekarang <ArrowRight size={12} />
          </Link>
        </div>

        <button
          onClick={handleDismiss}
          aria-label="Tutup pengumuman"
          title="Tutup banner promo"
          className="p-1 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors shrink-0"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
