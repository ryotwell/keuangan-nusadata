import express from "express";
import db from "../db.js";
import { hashPassword, verifyPassword } from "../auth.js";
import {
  findCustomerByPhone,
  createCustomerSession,
  destroyCustomerSession,
  requireCustomerAuth,
  normalizePhone
} from "../customerAuth.js";

const router = express.Router();

/**
 * Info tujuan pembayaran yang ditampilkan ke pelanggan.
 * Ubah data rekening/e-wallet di bawah ini sesuai milik perusahaan.
 */
const PAYMENT_INFO = {
  // Nomor WhatsApp admin/CS untuk bantuan pembayaran.
  // Format internasional tanpa tanda "+" dan tanpa 0 di depan.
  // Contoh: 081234567890  ->  6281234567890
  whatsapp: "6281234567890",
  methods: [
    { key: "transfer", label: "Transfer Bank" },
    { key: "ewallet", label: "E-Wallet (OVO/GoPay/DANA)" },
    { key: "qris", label: "QRIS" },
    { key: "cash", label: "Tunai ke Kantor" }
  ],
  accounts: [
    { bank: "BCA", number: "1234567890", holder: "PT Nusa Data Koneksi Usaha" },
    { bank: "DANA / OVO / GoPay", number: "0812-3456-7890", holder: "Nusa Data" }
  ],
  note: "Setelah transfer, isi form konfirmasi pembayaran. Admin akan memverifikasi maksimal 1x24 jam."
};

// ===== Pendaftaran mandiri (publik) =====
// Daftar paket aktif untuk ditampilkan di form registrasi (tanpa perlu login)
router.get("/packages", (req, res) => {
  try {
    const packages = db.prepare(
      "SELECT id, name, speed_mbps, price FROM packages WHERE active = 1 ORDER BY price ASC"
    ).all();
    res.json(packages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Registrasi pelanggan baru (calon pelanggan mendaftar sendiri)
// Akun dibuat dengan status 'pending' -> menunggu verifikasi admin sebelum bisa login.
router.post("/register", (req, res) => {
  try {
    const { name, phone, address, package_id, password } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: "Nama wajib diisi" });
    }
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone) {
      return res.status(400).json({ error: "Nomor HP tidak valid" });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: "Password minimal 6 karakter" });
    }

    // Nomor HP adalah identitas login portal, jadi harus unik antar pelanggan
    const existing = db.prepare("SELECT id, phone FROM customers WHERE phone IS NOT NULL").all();
    if (existing.some((c) => normalizePhone(c.phone) === cleanPhone)) {
      return res.status(409).json({ error: "Nomor HP sudah terdaftar. Silakan login atau hubungi admin." });
    }

    // Validasi paket (opsional): kalau diisi, harus paket yang aktif
    let pkgId = null;
    if (package_id) {
      const pkg = db.prepare("SELECT id FROM packages WHERE id = ? AND active = 1").get(package_id);
      if (!pkg) return res.status(400).json({ error: "Paket yang dipilih tidak tersedia" });
      pkgId = pkg.id;
    }

    const result = db.prepare(`
      INSERT INTO customers (name, phone, address, package_id, status, password)
      VALUES (?, ?, ?, ?, 'pending', ?)
    `).run(
      String(name).trim(),
      cleanPhone,
      address ? String(address).trim() : null,
      pkgId,
      hashPassword(password)
    );

    const customer = db.prepare("SELECT * FROM customers WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json({
      message: "Pendaftaran berhasil. Akun Anda sedang menunggu verifikasi admin.",
      customer: publicCustomer(customer)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== Auth =====
// Login pelanggan (nomor HP + password)
router.post("/login", (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.status(400).json({ error: "Nomor HP dan password wajib diisi" });
    }
    const customer = findCustomerByPhone(phone);
    if (!customer || !customer.password || !verifyPassword(password, customer.password)) {
      return res.status(401).json({ error: "Nomor HP atau password salah" });
    }
    if (customer.status === "pending") {
      return res.status(403).json({ error: "Pendaftaran Anda masih menunggu verifikasi admin. Silakan coba lagi nanti." });
    }
    if (customer.status === "inactive") {
      return res.status(403).json({ error: "Akun Anda nonaktif. Hubungi admin." });
    }
    const { token, expires_at } = createCustomerSession(customer.id);
    res.json({
      token,
      expires_at,
      customer: publicCustomer(customer)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Profil pelanggan yang sedang login
router.get("/me", requireCustomerAuth, (req, res) => {
  res.json({ customer: req.customer });
});

router.post("/logout", requireCustomerAuth, (req, res) => {
  destroyCustomerSession(req.token);
  res.json({ message: "Logout berhasil" });
});

// Ganti password sendiri
router.post("/change-password", requireCustomerAuth, (req, res) => {
  try {
    const { old_password, new_password } = req.body;
    if (!new_password || new_password.length < 6) {
      return res.status(400).json({ error: "Password baru minimal 6 karakter" });
    }
    const row = db.prepare("SELECT password FROM customers WHERE id = ?").get(req.customer.id);
    if (!row.password || !verifyPassword(old_password, row.password)) {
      return res.status(400).json({ error: "Password lama salah" });
    }
    db.prepare("UPDATE customers SET password = ? WHERE id = ?").run(hashPassword(new_password), req.customer.id);
    res.json({ message: "Password berhasil diubah" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== Tagihan & pembayaran =====
// Info rekening tujuan
router.get("/payment-info", requireCustomerAuth, (req, res) => {
  res.json(PAYMENT_INFO);
});

// Daftar tagihan pelanggan + status pembayaran tertunda
router.get("/invoices", requireCustomerAuth, (req, res) => {
  try {
    const invoices = db.prepare(`
      SELECT i.*,
        (SELECT COUNT(*) FROM payments p WHERE p.invoice_id = i.id AND p.status = 'pending') AS pending_count
      FROM invoices i
      WHERE i.customer_id = ?
      ORDER BY i.period DESC
    `).all(req.customer.id);

    const today = new Date().toISOString().slice(0, 10);
    const withFlags = invoices.map((i) => ({
      ...i,
      has_pending: i.pending_count > 0,
      overdue: i.status === "unpaid" && i.due_date && i.due_date < today
    }));
    res.json(withFlags);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Riwayat pembayaran yang diajukan
router.get("/payments", requireCustomerAuth, (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT p.*, i.period
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      WHERE p.customer_id = ?
      ORDER BY p.created_at DESC
    `).all(req.customer.id);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Ajukan pembayaran untuk sebuah tagihan
router.post("/invoices/:id/pay", requireCustomerAuth, (req, res) => {
  try {
    const invoice = db.prepare("SELECT * FROM invoices WHERE id = ? AND customer_id = ?")
      .get(req.params.id, req.customer.id);
    if (!invoice) return res.status(404).json({ error: "Tagihan tidak ditemukan" });
    if (invoice.status === "paid") return res.status(400).json({ error: "Tagihan ini sudah lunas" });

    const existing = db.prepare("SELECT id FROM payments WHERE invoice_id = ? AND status = 'pending'").get(invoice.id);
    if (existing) return res.status(400).json({ error: "Sudah ada pembayaran menunggu konfirmasi untuk tagihan ini" });

    const { method, sender_name, reference, note } = req.body;
    const validMethods = PAYMENT_INFO.methods.map((m) => m.key);
    const payMethod = validMethods.includes(method) ? method : "transfer";

    const result = db.prepare(`
      INSERT INTO payments (invoice_id, customer_id, amount, method, sender_name, reference, note, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
    `).run(
      invoice.id,
      req.customer.id,
      invoice.amount,
      payMethod,
      sender_name || req.customer.name,
      reference || null,
      note || null
    );

    const payment = db.prepare("SELECT * FROM payments WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(payment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

function publicCustomer(c) {
  return {
    id: c.id, name: c.name, phone: c.phone, address: c.address,
    status: c.status, package_id: c.package_id, join_date: c.join_date,
    package_name: c.package_name, speed_mbps: c.speed_mbps, package_price: c.package_price
  };
}

export { normalizePhone };
export default router;
