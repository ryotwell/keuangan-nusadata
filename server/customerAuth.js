import crypto from "node:crypto";
import db from "./db.js";

/**
 * Autentikasi Pelanggan (portal) — terpisah dari admin.
 * - Login pakai nomor HP + password.
 * - Password di-hash dengan scrypt (dipakai bersama util admin di auth.js).
 * - Sesi disimpan di tabel `customer_sessions`.
 */

const SESSION_DAYS = 30;

// Normalisasi nomor HP Indonesia agar cocok walau format beda
// (0812.., +62812.., 62812.., 812..) -> "0812.."
export function normalizePhone(phone) {
  if (!phone) return "";
  let d = String(phone).replace(/\D/g, ""); // ambil digit saja
  if (d.startsWith("62")) d = "0" + d.slice(2);
  else if (d.startsWith("8")) d = "0" + d;
  return d;
}

// Cari pelanggan berdasarkan nomor HP (yang sudah punya password portal)
export function findCustomerByPhone(phone) {
  const target = normalizePhone(phone);
  if (!target) return null;
  const rows = db.prepare("SELECT * FROM customers WHERE password IS NOT NULL AND phone IS NOT NULL").all();
  return rows.find((c) => normalizePhone(c.phone) === target) || null;
}

// ===== Sesi / token pelanggan =====
export function createCustomerSession(customerId) {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("INSERT INTO customer_sessions (token, customer_id, expires_at) VALUES (?, ?, ?)").run(token, customerId, expires);
  return { token, expires_at: expires };
}

export function destroyCustomerSession(token) {
  db.prepare("DELETE FROM customer_sessions WHERE token = ?").run(token);
}

export function cleanupCustomerSessions() {
  db.prepare("DELETE FROM customer_sessions WHERE expires_at < ?").run(new Date().toISOString());
}

function getCustomerByToken(token) {
  if (!token) return null;
  const session = db.prepare("SELECT * FROM customer_sessions WHERE token = ?").get(token);
  if (!session) return null;
  if (session.expires_at < new Date().toISOString()) {
    destroyCustomerSession(token);
    return null;
  }
  return db.prepare(`
    SELECT c.id, c.name, c.phone, c.address, c.status, c.package_id, c.join_date,
           p.name AS package_name, p.speed_mbps, p.price AS package_price
    FROM customers c
    LEFT JOIN packages p ON c.package_id = p.id
    WHERE c.id = ?
  `).get(session.customer_id) || null;
}

// ===== Middleware Express =====
export function requireCustomerAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  const customer = getCustomerByToken(token);
  if (!customer) {
    return res.status(401).json({ error: "Sesi berakhir. Silakan login kembali." });
  }
  req.customer = customer;
  req.token = token;
  next();
}
