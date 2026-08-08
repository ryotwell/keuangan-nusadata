import express from "express";
import db from "../db.js";
import { runIsolationCheck } from "../isolation.js";

const router = express.Router();

// Get all invoices (with customer info), optional filter by status/period
router.get("/", (req, res) => {
  try {
    const { status, period } = req.query;
    let query = `
      SELECT i.*, c.name AS customer_name, c.phone AS customer_phone
      FROM invoices i
      JOIN customers c ON i.customer_id = c.id
      WHERE 1=1
    `;
    const params = [];
    if (status) {
      query += " AND i.status = ?";
      params.push(status);
    }
    if (period) {
      query += " AND i.period = ?";
      params.push(period);
    }
    query += " ORDER BY i.period DESC, c.name ASC";

    const invoices = db.prepare(query).all(...params);
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Summary tagihan
router.get("/summary", (req, res) => {
  try {
    const paid = db.prepare("SELECT COALESCE(SUM(amount),0) AS total, COUNT(*) AS count FROM invoices WHERE status = 'paid'").get();
    const unpaid = db.prepare("SELECT COALESCE(SUM(amount),0) AS total, COUNT(*) AS count FROM invoices WHERE status = 'unpaid'").get();
    res.json({
      paid_amount: paid.total,
      paid_count: paid.count,
      unpaid_amount: unpaid.total,
      unpaid_count: unpaid.count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate tagihan bulanan untuk semua pelanggan aktif pada periode tertentu (YYYY-MM)
router.post("/generate", (req, res) => {
  try {
    const { period } = req.body;
    if (!period || !/^\d{4}-\d{2}$/.test(period)) {
      return res.status(400).json({ error: "Periode harus format YYYY-MM" });
    }

    const customers = db.prepare(`
      SELECT c.id, c.name, p.price
      FROM customers c
      JOIN packages p ON c.package_id = p.id
      WHERE c.status = 'active'
    `).all();

    const dueDate = `${period}-10`;
    const insert = db.prepare(`
      INSERT OR IGNORE INTO invoices (customer_id, period, amount, status, due_date)
      VALUES (?, ?, ?, 'unpaid', ?)
    `);

    let created = 0;
    const transaction = db.transaction(() => {
      for (const cust of customers) {
        const result = insert.run(cust.id, period, cust.price, dueDate);
        if (result.changes > 0) created++;
      }
    });
    transaction();

    // Setelah generate, cek pelanggan yang menunggak -> auto isolir
    const iso = runIsolationCheck();

    res.json({ message: `${created} tagihan dibuat untuk periode ${period}`, created, isolation: iso });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Tandai tagihan sebagai lunas -> otomatis buat transaksi pemasukan
router.post("/:id/pay", (req, res) => {
  try {
    const invoice = db.prepare(`
      SELECT i.*, c.name AS customer_name FROM invoices i
      JOIN customers c ON i.customer_id = c.id WHERE i.id = ?
    `).get(req.params.id);

    if (!invoice) return res.status(404).json({ error: "Invoice not found" });
    if (invoice.status === "paid") return res.status(400).json({ error: "Tagihan sudah lunas" });

    const paidDate = new Date().toISOString().slice(0, 10);

    const pay = db.transaction(() => {
      db.prepare("UPDATE invoices SET status = 'paid', paid_date = ? WHERE id = ?").run(paidDate, invoice.id);
      db.prepare(`
        INSERT INTO transactions (type, category, description, amount, date, invoice_id)
        VALUES ('income', 'Pembayaran Tagihan', ?, ?, ?, ?)
      `).run(
        `Tagihan ${invoice.period} - ${invoice.customer_name}`,
        invoice.amount,
        paidDate,
        invoice.id
      );
    });
    pay();

    // Setelah bayar, cek apakah pelanggan bisa direaktivasi dari isolir
    runIsolationCheck();

    const updated = db.prepare("SELECT * FROM invoices WHERE id = ?").get(invoice.id);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete invoice
router.delete("/:id", (req, res) => {
  try {
    db.prepare("DELETE FROM invoices WHERE id = ?").run(req.params.id);
    res.json({ message: "Invoice deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
