import db from "./db.js";

// Seed data awal
const seedData = () => {
  // Packages
  const packages = [
    { name: "Paket Basic 5 Mbps", speed_mbps: 5, price: 150000, description: "Cocok untuk browsing ringan" },
    { name: "Paket Standard 10 Mbps", speed_mbps: 10, price: 250000, description: "Untuk streaming & kerja" },
    { name: "Paket Premium 20 Mbps", speed_mbps: 20, price: 400000, description: "Untuk gaming & streaming HD" },
    { name: "Paket Ultimate 50 Mbps", speed_mbps: 50, price: 750000, description: "Untuk bisnis & keluarga besar" }
  ];

  const insertPackage = db.prepare(
    "INSERT INTO packages (name, speed_mbps, price, description) VALUES (?, ?, ?, ?)"
  );

  packages.forEach(pkg => {
    insertPackage.run(pkg.name, pkg.speed_mbps, pkg.price, pkg.description);
  });

  // Customers dengan koordinat contoh
  const customers = [
    { name: "Warung Makan Sari", phone: "081234567890", address: "Jl. Merdeka No. 12", lat: -6.2088, lng: 106.8456, package_id: 1, status: "active" },
    { name: "Toko Elektronik Jaya", phone: "081234567891", address: "Jl. Sudirman No. 45", lat: -6.2090, lng: 106.8460, package_id: 2, status: "active" },
    { name: "Rumah Bp. Ahmad", phone: "081234567892", address: "Jl. Gatot Subroto No. 78", lat: -6.2085, lng: 106.8470, package_id: 2, status: "active" },
    { name: "Kantor PT Maju Jaya", phone: "081234567893", address: "Jl. Thamrin No. 99", lat: -6.2095, lng: 106.8450, package_id: 3, status: "active" },
    { name: "Kost Mahasiswa Ceria", phone: "081234567894", address: "Jl. Diponegoro No. 23", lat: -6.2080, lng: 106.8465, package_id: 4, status: "active" }
  ];

  const insertCustomer = db.prepare(
    "INSERT INTO customers (name, phone, address, lat, lng, package_id, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );

  customers.forEach(cust => {
    insertCustomer.run(cust.name, cust.phone, cust.address, cust.lat, cust.lng, cust.package_id, cust.status);
  });

  // Assets
  const assets = [
    { name: "Router MikroTik RB750", category: "Network", quantity: 10, unit_price: 850000, purchase_date: "2024-01-15", condition: "good" },
    { name: "Kabel UTP Cat6 (per roll)", category: "Cable", quantity: 20, unit_price: 450000, purchase_date: "2024-02-10", condition: "good" },
    { name: "Access Point Ubiquiti", category: "Network", quantity: 5, unit_price: 1200000, purchase_date: "2024-03-05", condition: "good" },
    { name: "Tiang Tower 12m", category: "Infrastructure", quantity: 2, unit_price: 8000000, purchase_date: "2023-12-01", condition: "good" }
  ];

  const insertAsset = db.prepare(
    "INSERT INTO assets (name, category, quantity, unit_price, purchase_date, condition) VALUES (?, ?, ?, ?, ?, ?)"
  );

  assets.forEach(asset => {
    insertAsset.run(asset.name, asset.category, asset.quantity, asset.unit_price, asset.purchase_date, asset.condition);
  });

  // Transactions contoh
  const transactions = [
    { type: "income", category: "Pembayaran Tagihan", description: "Pembayaran Jan 2024 - Warung Makan Sari", amount: 150000, date: "2024-01-05" },
    { type: "income", category: "Pembayaran Tagihan", description: "Pembayaran Jan 2024 - Toko Elektronik Jaya", amount: 250000, date: "2024-01-06" },
    { type: "expense", category: "Operasional", description: "Beli kabel UTP", amount: 900000, date: "2024-01-10" },
    { type: "expense", category: "Gaji", description: "Gaji teknisi Januari", amount: 3000000, date: "2024-01-25" },
    { type: "income", category: "Instalasi Baru", description: "Biaya pemasangan - Kost Mahasiswa", amount: 500000, date: "2024-02-01" }
  ];

  const insertTransaction = db.prepare(
    "INSERT INTO transactions (type, category, description, amount, date) VALUES (?, ?, ?, ?, ?)"
  );

  transactions.forEach(trx => {
    insertTransaction.run(trx.type, trx.category, trx.description, trx.amount, trx.date);
  });

  console.log("✓ Seed data berhasil ditambahkan");
};

// Check if database is empty
const count = db.prepare("SELECT COUNT(*) as count FROM packages").get();
if (count.count === 0) {
  seedData();
} else {
  console.log("Database sudah berisi data, skip seeding");
}
