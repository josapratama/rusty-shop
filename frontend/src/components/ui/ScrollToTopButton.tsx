import { useState, useEffect } from "react";
import { ChevronUp } from "lucide-react";

export default function ScrollToTopButton() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  if (!isVisible) return null;

  return (
    <button
      onClick={scrollToTop}
      aria-label="Kembali ke atas halaman"
      title="Kembali ke atas"
      className="fixed bottom-24 right-6 z-40 p-3 bg-gray-900/80 hover:bg-gray-900 text-white rounded-full shadow-lg hover:shadow-xl backdrop-blur-xs transition-all duration-300 hover:-translate-y-1 focus:outline-hidden focus:ring-4 focus:ring-primary-300 print:hidden"
    >
      <ChevronUp size={20} />
    </button>
  );
}
