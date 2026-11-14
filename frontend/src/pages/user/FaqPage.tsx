import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { configService } from "../../services/configService";
import { ChevronDown, ChevronUp, Search, MessageCircle, HelpCircle } from "lucide-react";

interface FaqItem {
  category: "pemesanan" | "pembayaran" | "pengiriman" | "komplain";
  q: string;
  a: string;
}

const CATEGORIES = [
  { id: "all", label: "Semua Kategori" },
  { id: "pemesanan", label: "Pemesanan" },
  { id: "pembayaran", label: "Pembayaran" },
  { id: "pengiriman", label: "Pengiriman" },
  { id: "komplain", label: "Komplain & Garansi" },
];

const faqs: FaqItem[] = [
  {
    category: "pemesanan",
    q: "Bagaimana cara memesan produk di toko ini?",
    a: "Pilih produk yang Anda inginkan dari katalog, tentukan jumlahnya, dan klik 'Tambah ke Keranjang'. Buka halaman keranjang, periksa pesanan Anda, lalu klik 'Lanjut ke Checkout'. Isi alamat lengkap tujuan pengiriman dan pilih metode pembayaran.",
  },
  {
    category: "pemesanan",
    q: "Apakah saya harus membuat akun untuk berbelanja?",
    a: "Ya, Anda perlu membuat akun atau masuk (login) agar dapat menyimpan keranjang, menyimpan alamat pengiriman, memantau status pesanan, dan menggunakan voucher diskon.",
  },
  {
    category: "pemesanan",
    q: "Bagaimana cara menggunakan kupon promo / diskon?",
    a: "Di halaman Checkout, Anda dapat memasukkan kode kupon promo di kolom kupon (atau klik 'Lihat Daftar Kupon Promo') lalu klik 'Pakai'. Diskon akan otomatis memotong total tagihan pesanan Anda.",
  },
  {
    category: "pembayaran",
    q: "Metode pembayaran apa saja yang tersedia?",
    a: "Kami menerima pembayaran via Transfer Bank (BCA, Mandiri, BNI, BRI) serta metode Bayar di Tempat (COD / Cash on Delivery) di mana Anda membayar saat kurir mengantar barang ke rumah.",
  },
  {
    category: "pembayaran",
    q: "Bagaimana cara konfirmasi setelah transfer bank?",
    a: "Setelah melakukan transfer ke rekening resmi toko kami, buka halaman Detail Pesanan dan klik tombol 'Upload Bukti Transfer'. Unggah foto bukti transfer/struk Anda agar pesanan segera diproses oleh admin.",
  },
  {
    category: "pengiriman",
    q: "Berapa lama estimasi pengiriman pesanan?",
    a: "Estimasi pengiriman normal adalah 2-4 hari kerja untuk wilayah Pulau Jawa, dan 3-6 hari kerja untuk luar Pulau Jawa tergantung kurir logistik dan kota tujuan.",
  },
  {
    category: "pengiriman",
    q: "Apakah pesanan bisa dilacak pengirimannya?",
    a: "Tentu! Setelah pesanan dikirim, Anda dapat melihat nomor resi pengiriman kurir serta memantau riwayat perjalanan paket secara real-time di halaman Detail Pesanan Anda.",
  },
  {
    category: "pengiriman",
    q: "Bagaimana cara mendapatkan Bebas Ongkir?",
    a: "Kami menyediakan promo Bebas Ongkir untuk pesanan yang mencapai nominal tertentu (misal di atas Rp 150.000) atau dengan menggunakan kode kupon promo khusus yang sedang aktif.",
  },
  {
    category: "komplain",
    q: "Bagaimana jika produk yang saya terima rusak atau tidak sesuai?",
    a: "Hubungi Customer Service kami dalam waktu maksimal 2x24 jam setelah paket diterima dengan menyertakan foto/video unboxing paket. Tim kami akan segera menindaklanjuti penggantian produk atau pengembalian dana.",
  },
  {
    category: "komplain",
    q: "Apakah pesanan bisa dibatalkan?",
    a: "Pesanan dapat dibatalkan secara mandiri selama statusnya masih 'Menunggu Pembayaran'. Buka halaman Detail Pesanan dan klik tombol 'Batalkan Pesanan' lalu pilih alasan pembatalan Anda.",
  },
];

export default function FaqPage() {
  const [open, setOpen] = useState<number | null>(0);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const { data: config } = useQuery({
    queryKey: ["config"],
    queryFn: () => configService.get().then((r) => r.data.data),
  });

  const rawPhone = config?.whatsapp_number || "08123456789";
  let cleanPhone = rawPhone.replace(/\D/g, "");
  if (cleanPhone.startsWith("0")) {
    cleanPhone = "62" + cleanPhone.slice(1);
  }
  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    "Halo Admin, saya ingin bertanya seputar pesanan/belanja di toko."
  )}`;

  const filteredFaqs = useMemo(() => {
    return faqs.filter((faq) => {
      const matchCategory =
        selectedCategory === "all" || faq.category === selectedCategory;
      const matchSearch =
        search.trim() === "" ||
        faq.q.toLowerCase().includes(search.toLowerCase()) ||
        faq.a.toLowerCase().includes(search.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [search, selectedCategory]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-primary-50 text-primary-600 rounded-2xl mb-3 shadow-2xs">
          <HelpCircle size={26} />
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
          Pertanyaan Sering Diajukan (FAQ)
        </h1>
        <p className="text-gray-500 text-sm mt-2 max-w-lg mx-auto">
          Temukan jawaban cepat seputar pemesanan, pembayaran, pengiriman, dan garansi belanja Anda
        </p>

        {/* Search Bar */}
        <div className="relative max-w-md mx-auto mt-6">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari pertanyaan... (contoh: ongkir, bayar, resi)"
            className="input-field pl-10 pr-4 py-2.5 text-sm bg-white shadow-2xs rounded-xl"
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-8 justify-start sm:justify-center">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
              selectedCategory === cat.id
                ? "bg-primary-600 text-white shadow-2xs font-semibold"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Accordion FAQ List */}
      <div className="space-y-3 mb-12">
        {filteredFaqs.length === 0 ? (
          <div className="card p-12 text-center text-gray-500">
            <p className="font-semibold text-gray-700">Pertanyaan tidak ditemukan</p>
            <p className="text-xs text-gray-400 mt-1">
              Coba kata kunci lain atau pilih kategori Semua.
            </p>
          </div>
        ) : (
          filteredFaqs.map((faq, idx) => {
            const isOpen = open === idx;
            return (
              <div
                key={idx}
                className={`card overflow-hidden border transition-all duration-200 ${
                  isOpen ? "border-primary-200 ring-1 ring-primary-100 shadow-2xs" : "border-gray-200/80"
                }`}
              >
                <button
                  onClick={() => setOpen(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between p-4 text-left gap-4"
                >
                  <span className={`font-semibold text-sm ${isOpen ? "text-primary-700" : "text-gray-900"}`}>
                    {faq.q}
                  </span>
                  <div className={`p-1 rounded-full transition-colors ${isOpen ? "bg-primary-50 text-primary-600" : "text-gray-400"}`}>
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-gray-600 text-sm border-t border-gray-100 pt-3 leading-relaxed bg-gray-50/50">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* CS WhatsApp Callout Box */}
      <div className="card p-6 bg-gradient-to-r from-emerald-50 via-teal-50 to-primary-50 border border-emerald-200/80 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div>
          <h3 className="font-bold text-gray-900 text-base">
            Masih butuh bantuan seputar pesanan Anda?
          </h3>
          <p className="text-gray-600 text-xs mt-1">
            Tim layanan pelanggan kami siap membantu pertanyaan dan kendala Anda setiap hari.
          </p>
        </div>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors shadow-xs shrink-0"
        >
          <MessageCircle size={16} />
          Hubungi CS via WhatsApp
        </a>
      </div>
    </div>
  );
}
