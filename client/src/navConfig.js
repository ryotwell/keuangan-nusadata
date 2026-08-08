// Konfigurasi menu dipakai bersama oleh Sidebar (drawer) & BottomNav (mobile)
export const navLinks = [
  { to: "/", label: "Dashboard", short: "Dashboard", icon: "📊", end: true },
  { to: "/transaksi", label: "Pemasukan & Pengeluaran", short: "Transaksi", icon: "💰" },
  { to: "/pelanggan", label: "Pelanggan", short: "Pelanggan", icon: "👥" },
  { to: "/tagihan", label: "Tagihan", short: "Tagihan", icon: "🧾" },
  { to: "/pembayaran", label: "Konfirmasi Pembayaran", short: "Bayar", icon: "💳" },
  { to: "/paket", label: "Paket Internet", short: "Paket", icon: "📶" },
  { to: "/aset", label: "Aset", short: "Aset", icon: "📦" },
  { to: "/peta", label: "Peta Pelanggan", short: "Peta", icon: "🗺️" },
  { to: "/laporan", label: "Laporan Keuangan", short: "Laporan", icon: "📈" }
];

// Menu utama yang tampil di bottom tab bar (sisanya lewat tombol "Lainnya")
export const primaryPaths = ["/", "/pelanggan", "/tagihan", "/laporan"];
