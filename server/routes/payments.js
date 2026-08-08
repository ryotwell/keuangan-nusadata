import express from "express";
import db from "../db.js";
import { runIsolationCheck } from "../isolation.js";

const router = express.Router();

// Jumlah pembayaran menunggu konfirmasi (untuk badge notifikasi)
router.get("/pending-count", (req, res) => {
  try {
    const row = db.prepare("SELECT COUNT(*) AS c FROM payments WHERE status = 'pending'").get();
    res.json({ count: row.c });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Daftar pembayaran (default: yang menunggu konfirmasi)
router.get("/", (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT p.*, i.period, i.due_date, c.name AS customer_name, c.phone AS customer_phone, c.status AS customer_status
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      JOIN customers c ON p.customer_id = c.id
    `;
    const params = [];
    if (status && status !== "all") {
      query += " WHERE p.status = ?";
      params.push(status);
    }
    query += " ORDER BY CASE p.status WHEN 'pending' THEN 0 ELSE 1 END, p.created_at DESC";
    res.json(db.prepare(query).all(...params));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Konfirmasi pembayaran -> tandai tagihan lunas, catat pemasukan, cek reaktivasi isolir
router.post("/:id/confirm", (req, res) => {
  try {
    const payment = db.prepare(`
      SELECT p.*, i.period, i.status AS invoice_status, c.name AS customer_name
      FROM payments p
      JOIN invoices i ON p.invoice_id = i.id
      JOIN customers c ON p.customer_id = c.id
      WHERE p.id = ?
    `).get(req.params.id);

    if (!payment) return res.status(404).json({ error: "Pembayaran tidak ditemukan" });
    if (payment.status !== "pending") return res.status(400).json({ error: "Pembayaran ini sudah diproses" });

    const now = new Date().toISOString();
    const paidDate = now.slice(0, 10);

    const confirm = db.transaction(() => {
      db.prepare("UPDATE payments SET status = 'confirmed', reviewed_by = ?, reviewed_at = ? WHERE id = ?")
        .run(req.user.id, now, payment.id);

      // Tandai tagihan lunas kalau belum
      if (payment.invoice_status !== "paid") {
        db.prepare("UPDATE invoices SET status = 'paid', paid_date = ? WHERE id = ?").run(paidDate, payment.invoice_id);
        db.prepare(`
          INSERT INTO transactions (type, category, description, amount, date, invoice_id)
          VALUES ('income', 'Pembayaran Tagihan', ?, ?, ?, ?)
        `).run(
          `Tagihan ${payment.period} - ${payment.customer_name} (via portal)`,
          payment.amount,
          paidDate,
          payment.invoice_id
        );
      }
    });
    confirm();

    // Buka isolir otomatis kalau tunggakan sudah lunas
    const iso = runIsolationCheck();

    const updated = db.prepare("SELECT * FROM payments WHERE id = ?").get(payment.id);
    res.json({ payment: updated, isolation: iso });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Tolak pembayaran (mis. dana tidak masuk)
router.post("/:id/reject", (req, res) => {
  try {
    const { reason } = req.body;
    const payment = db.prepare("SELECT * FROM payments WHERE id = ?").get(req.params.id);
    if (!payment) return res.status(404).json({ error: "Pembayaran tidak ditemukan" });
    if (payment.status !== "pending") return res.status(400).json({ error: "Pembayaran ini sudah diproses" });

    db.prepare("UPDATE payments SET status = 'rejected', reject_reason = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?")
      .run(reason || "Pembayaran tidak dapat diverifikasi", req.user.id, new Date().toISOString(), payment.id);

    res.json(db.prepare("SELECT * FROM payments WHERE id = ?").get(payment.id));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
