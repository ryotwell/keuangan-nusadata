# 💰 Sistem Keuangan PT Nusa Data Koneksi Usaha

Aplikasi keuangan lengkap untuk bisnis penyedia layanan WiFi/ISP, dibangun dengan **React + Node.js + SQLite**.

## ✨ Fitur Lengkap

### 🔒 Auto-Isolir Pelanggan Nunggak (NEW!)
- **Deteksi otomatis**: pelanggan dengan tagihan lewat jatuh tempo langsung berubah status → `isolir`
- **Reaktivasi otomatis**: setelah semua tagihan lunas, status kembali → `aktif`
- **Berjalan otomatis**: saat server start, tiap 1 jam, setelah generate tagihan, setelah pembayaran
- **Endpoint manual**: `POST /api/customers/check-isolation` untuk cek kapan saja
- **Visual**: badge merah "🔒 Isolir" di halaman Pelanggan, marker merah di Peta, counter di Dashboard
- **Filter**: tombol filter khusus "Isolir" di halaman Pelanggan

### 📊 Dashboard
- Ringkasan saldo kas, pemasukan, pengeluaran
- Grafik tren bulanan (bar chart & line chart)
- Statistik pelanggan aktif dan tagihan
- Daftar transaksi terbaru

### 💰 Pemasukan & Pengeluaran
- Catat transaksi dengan kategori
- Filter berdasarkan jenis (masuk/keluar)
- Ringkasan total per kategori
- Edit dan hapus transaksi

### 👥 Pelanggan
- Data pelanggan dengan koordinat lokasi (lat/lng)
- Paket langganan per pelanggan
- Status aktif/nonaktif
- Pencarian nama dan alamat

### 🧾 Tagihan Bulanan
- Generate tagihan otomatis untuk semua pelanggan aktif
- Tandai tagihan sebagai lunas (otomatis catat ke pemasukan)
- Filter tagihan lunas/belum bayar
- Ringkasan total tagihan

### 📶 Paket Internet
- CRUD paket layanan WiFi (nama, kecepatan, harga)
- Status aktif/nonaktif per paket

### 📦 Aset
- Inventaris perangkat dan infrastruktur
- Kategori aset (Network, Cable, Infrastructure, dll)
- Kondisi aset (Baik, Cukup, Rusak)
- Total nilai aset perusahaan

### 🗺️ Peta Pelanggan
- Peta interaktif dengan Leaflet + OpenStreetMap (gratis, tanpa API key)
- Marker berwarna per status (hijau: aktif, abu: nonaktif)
- Popup detail pelanggan (nama, paket, tarif)
- Daftar pelanggan tanpa koordinat

### 📈 Laporan Keuangan
- Laba rugi (income vs expense)
- Breakdown per kategori (pie chart)
- Arus kas bulanan (bar chart)
- Filter berdasarkan rentang tanggal
- Ekspor ke CSV
- Cetak laporan

---

## 🚀 Cara Menjalankan

### Prasyarat
- **Node.js** versi 18+ (sudah termasuk `node:sqlite`)
- npm atau yarn

### 1️⃣ Backend (API Server)

```bash
cd server
npm install
npm start
```

Server akan jalan di **http://localhost:3001**

Database SQLite (`nusadata.db`) dibuat otomatis dengan data seed contoh:
- 4 paket internet (5-50 Mbps)
- 5 pelanggan dengan koordinat Jakarta
- Transaksi contoh
- Aset network (router, kabel, AP, tower)

### 2️⃣ Frontend (React App)

Buka terminal baru:

```bash
cd client
npm install
npm run dev
```

Frontend akan jalan di **http://localhost:5173**

Vite proxy otomatis mengarahkan `/api/*` ke backend port 3001.

### 3️⃣ Akses Aplikasi

Buka browser: **http://localhost:5173**

---

## 📁 Struktur Project

```
keuangan nusadata/
├── server/                # Backend Express + SQLite
│   ├── index.js          # Entry point server
│   ├── db.js             # Inisialisasi database & schema
│   ├── seed.js           # Data awal contoh
│   ├── routes/           # API routes
│   │   ├── packages.js   # CRUD paket
│   │   ├── customers.js  # CRUD pelanggan
│   │   ├── transactions.js # CRUD transaksi
│   │   ├── assets.js     # CRUD aset
│   │   ├── invoices.js   # CRUD tagihan & generate
│   │   └── reports.js    # Laporan keuangan
│   ├── package.json
│   └── nusadata.db       # Database SQLite (auto-generated)
│
└── client/               # Frontend React + Vite
    ├── src/
    │   ├── App.jsx       # Routing utama
    │   ├── api.js        # API helper & formatter
    │   ├── index.css     # Global styling
    │   ├── components/
    │   │   ├── Sidebar.jsx  # Navigasi sidebar
    │   │   └── Modal.jsx    # Modal dialog
    │   └── pages/
    │       ├── Dashboard.jsx   # Halaman dashboard
    │       ├── Transaksi.jsx   # Pemasukan & pengeluaran
    │       ├── Pelanggan.jsx   # Data pelanggan
    │       ├── Tagihan.jsx     # Tagihan bulanan
    │       ├── Paket.jsx       # Paket internet
    │       ├── Aset.jsx        # Inventaris aset
    │       ├── Peta.jsx        # Peta pelanggan (Leaflet)
    │       └── Laporan.jsx     # Laporan keuangan
    ├── package.json
    └── vite.config.js    # Config Vite + proxy
```

---

## 🛠️ Teknologi

| Layer | Tech Stack |
|-------|-----------|
| **Backend** | Node.js, Express, node:sqlite (built-in SQLite) |
| **Frontend** | React 18, Vite, React Router |
| **Database** | SQLite (file-based, zero config) |
| **Charts** | Recharts |
| **Maps** | Leaflet + OpenStreetMap |
| **Styling** | Pure CSS (custom design system) |

---

## 📋 API Endpoints

### Paket
- `GET /api/packages` - List semua paket
- `POST /api/packages` - Tambah paket
- `PUT /api/packages/:id` - Edit paket
- `DELETE /api/packages/:id` - Hapus paket

### Pelanggan
- `GET /api/customers` - List semua pelanggan (+ info paket)
- `POST /api/customers` - Tambah pelanggan
- `PUT /api/customers/:id` - Edit pelanggan
- `DELETE /api/customers/:id` - Hapus pelanggan
- `POST /api/customers/check-isolation` - Jalankan cek auto-isolir (isolir yang nunggak, reaktivasi yang lunas)

### Transaksi
- `GET /api/transactions?type=income|expense&from=YYYY-MM-DD&to=YYYY-MM-DD` - List transaksi (filter opsional)
- `GET /api/transactions/summary` - Total income, expense, balance
- `POST /api/transactions` - Tambah transaksi
- `PUT /api/transactions/:id` - Edit transaksi
- `DELETE /api/transactions/:id` - Hapus transaksi

### Tagihan
- `GET /api/invoices?status=paid|unpaid&period=YYYY-MM` - List tagihan (filter opsional)
- `GET /api/invoices/summary` - Ringkasan paid/unpaid
- `POST /api/invoices/generate` - Generate tagihan bulanan `{ "period": "2026-08" }`
- `POST /api/invoices/:id/pay` - Tandai lunas (auto create income transaction)
- `DELETE /api/invoices/:id` - Hapus tagihan

### Aset
- `GET /api/assets` - List semua aset
- `GET /api/assets/summary` - Total nilai aset
- `POST /api/assets` - Tambah aset
- `PUT /api/assets/:id` - Edit aset
- `DELETE /api/assets/:id` - Hapus aset

### Laporan
- `GET /api/reports/profit-loss?from=YYYY-MM-DD&to=YYYY-MM-DD` - Laba rugi per kategori
- `GET /api/reports/monthly` - Data grafik bulanan (income, expense, profit)
- `GET /api/reports/overview` - Dashboard overview (totals + stats)

---

## 💡 Tips Penggunaan

### Generate Tagihan Bulanan
1. Masuk ke halaman **Tagihan**
2. Pilih periode (contoh: 2026-08)
3. Klik **Generate Tagihan**
4. Sistem otomatis membuat tagihan untuk semua pelanggan aktif berdasarkan harga paketnya

### Menandai Tagihan Lunas
- Klik tombol **Bayar** pada tagihan yang sudah dibayar
- Sistem otomatis:
  - Ubah status tagihan jadi "Lunas"
  - Catat transaksi pemasukan dengan kategori "Pembayaran Tagihan"
  - Update saldo kas
  - **Reaktivasi pelanggan** dari status isolir jika semua tunggakannya lunas

### 🔒 Cara Kerja Auto-Isolir
1. Setiap pelanggan aktif yang punya tagihan **belum bayar** dan **sudah lewat jatuh tempo** otomatis diubah ke status **Isolir**.
2. Pengecekan berjalan otomatis: saat server start, setiap 1 jam, setiap generate tagihan, setiap pembayaran, dan setiap membuka halaman Pelanggan/Peta.
3. Begitu semua tunggakannya lunas, pelanggan otomatis kembali **Aktif**.
4. Status **Isolir** menjadi acuan teknisi untuk memutus/menyambung koneksi. Untuk pemutusan koneksi **otomatis penuh**, aplikasi ini perlu diintegrasikan dengan router MikroTik (API) atau server RADIUS — lihat bagian *Pengembangan Lanjutan* di bawah.

> **Catatan penting:** Aplikasi mencatat *status* isolir. Pemutusan akses internet secara fisik saat ini dilakukan manual oleh teknisi berdasarkan status ini, atau bisa dikembangkan lebih lanjut dengan integrasi MikroTik/RADIUS.

### Menambah Pelanggan ke Peta
1. Tambahkan pelanggan di halaman **Pelanggan**
2. Isi **Latitude** dan **Longitude** (bisa didapat dari Google Maps: klik kanan → copy koordinat)
3. Pelanggan otomatis muncul di halaman **Peta**

### Ekspor Laporan
- Masuk ke halaman **Laporan Keuangan**
- Atur filter tanggal jika perlu
- Klik **Ekspor CSV** untuk download file `.csv` (bisa dibuka di Excel)
- Atau klik **Cetak** untuk print/save as PDF

---

## 🔧 Customisasi

### Mengubah Port
**Backend** - Edit `server/index.js`:
```js
const PORT = process.env.PORT || 3001;
```

**Frontend** - Edit `client/vite.config.js`:
```js
server: { port: 5173 }
```

### Menambah Kategori Transaksi
Edit `client/src/pages/Transaksi.jsx`:
```js
const KATEGORI_MASUK = ["...", "Kategori Baru"];
const KATEGORI_KELUAR = ["...", "Kategori Baru"];
```

### Warna & Styling
Edit variabel CSS di `client/src/index.css`:
```css
:root {
  --primary: #2563eb;
  --success: #16a34a;
  --danger: #dc2626;
  /* ... */
}
```

---

## 📸 Screenshot

- **Dashboard**: Ringkasan kas, grafik pemasukan vs pengeluaran, tren laba bersih
- **Transaksi**: CRUD transaksi, filter masuk/keluar, summary
- **Pelanggan**: Daftar pelanggan + paket, pencarian, CRUD
- **Tagihan**: Generate otomatis, tandai lunas, filter
- **Peta**: Leaflet map dengan marker pelanggan (popup detail)
- **Laporan**: Pie chart kategori, bar chart bulanan, ekspor CSV

---

## 🐛 Troubleshooting

**Error: `EADDRINUSE` port 3001**
- Port sudah dipakai. Ubah PORT di `server/index.js` atau matikan proses lain:
  ```bash
  # Windows
  netstat -ano | findstr :3001
  taskkill /PID <PID> /F
  ```

**Frontend tidak bisa akses API**
- Pastikan backend jalan di port 3001
- Cek proxy config di `client/vite.config.js`

**Peta tidak muncul**
- Cek koneksi internet (Leaflet load tiles dari OpenStreetMap)
- Pastikan pelanggan punya koordinat `lat` dan `lng`

**Database kosong setelah restart**
- File `nusadata.db` disimpan permanen di folder `server/`
- Seed data hanya jalan sekali saat pertama kali (cek ada data atau tidak)
- Untuk reset: hapus `nusadata.db`, restart backend

---

## 📝 Lisensi

© 2026 PT Nusa Data Koneksi Usaha. Aplikasi ini dibuat untuk kebutuhan internal.

---

## 🙏 Kontributor

Dibangun dengan ❤️ menggunakan Claude Code.
