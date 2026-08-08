import express from "express";
import db from "../db.js";
import { runIsolationCheck } from "../isolation.js";
import { hashPassword } from "../auth.js";
import { normalizePhone } from "../customerAuth.js";

const router = express.Router();

// Jalankan pengecekan auto-isolir manual
router.post("/check-isolation", (req, res) => {
  try {
    const result = runIsolationCheck();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all customers (with package info)
router.get("/", (req, res) => {
  try {
    const customers = db.prepare(`
      SELECT c.*, p.name AS package_name, p.speed_mbps, p.price AS package_price
      FROM customers c
      LEFT JOIN packages p ON c.package_id = p.id
      ORDER BY c.name ASC
    `).all();
    res.json(customers.map(stripPassword));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get customer by ID
router.get("/:id", (req, res) => {
  try {
    const customer = db.prepare(`
      SELECT c.*, p.name AS package_name, p.speed_mbps, p.price AS package_price
      FROM customers c
      LEFT JOIN packages p ON c.package_id = p.id
      WHERE c.id = ?
    `).get(req.params.id);
    if (!customer) return res.status(404).json({ error: "Customer not found" });
    res.json(stripPassword(customer));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create customer
router.post("/", (req, res) => {
  try {
    const { name, phone, address, lat, lng, package_id, status } = req.body;
    const result = db.prepare(`
      INSERT INTO customers (name, phone, address, lat, lng, package_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, phone, address, lat, lng, package_id, status || "active");

    const newCustomer = db.prepare("SELECT * FROM customers WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(newCustomer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update customer
router.put("/:id", (req, res) => {
  try {
    const { name, phone, address, lat, lng, package_id, status } = req.body;
    db.prepare(`
      UPDATE customers SET name = ?, phone = ?, address = ?, lat = ?, lng = ?, package_id = ?, status = ?
      WHERE id = ?
    `).run(name, phone, address, lat, lng, package_id, status, req.params.id);

    const updated = db.prepare("SELECT * FROM customers WHERE id = ?").get(req.params.id);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Set / reset password portal pelanggan
router.post("/:id/set-password", (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ error: "Password minimal 6 karakter" });
    }
    const customer = db.prepare("SELECT id, phone FROM customers WHERE id = ?").get(req.params.id);
    if (!customer) return res.status(404).json({ error: "Customer not found" });
    if (!customer.phone || !normalizePhone(customer.phone)) {
      return res.status(400).json({ error: "Pelanggan harus punya nomor HP dulu untuk bisa login portal" });
    }
    // Pastikan tidak ada nomor HP kembar (login portal pakai nomor HP)
    const others = db.prepare("SELECT id, phone FROM customers WHERE id != ? AND phone IS NOT NULL").all(customer.id);
    const clash = others.some((o) => normalizePhone(o.phone) === normalizePhone(customer.phone));
    if (clash) {
      return res.status(400).json({ error: "Nomor HP ini dipakai pelanggan lain. Pastikan nomor HP unik." });
    }

    db.prepare("UPDATE customers SET password = ? WHERE id = ?").run(hashPassword(password), customer.id);
    res.json({ message: "Password portal berhasil diatur" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cabut akses portal (hapus password)
router.post("/:id/revoke-portal", (req, res) => {
  try {
    db.prepare("UPDATE customers SET password = NULL WHERE id = ?").run(req.params.id);
    db.prepare("DELETE FROM customer_sessions WHERE customer_id = ?").run(req.params.id);
    res.json({ message: "Akses portal dicabut" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete customer
router.delete("/:id", (req, res) => {
  try {
    db.prepare("DELETE FROM customers WHERE id = ?").run(req.params.id);
    res.json({ message: "Customer deleted" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Jangan pernah kirim hash password ke klien; ganti dengan flag boolean
function stripPassword(c) {
  const { password, ...rest } = c;
  return { ...rest, has_portal: !!password };
}

export default router;
