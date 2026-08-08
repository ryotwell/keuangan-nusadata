import crypto from "node:crypto";
import db from "./db.js";

/**
 * Autentikasi Admin — tanpa dependency eksternal.
 * - Password di-hash dengan scrypt (bawaan node:crypto), disimpan format "salt:hash".
 * - Sesi login memakai token acak yang disimpan di tabel `sessions` dengan masa berlaku.
 */

const SESSION_DAYS = 7;

// ===== Password hashing (scrypt) =====
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const hashBuf = Buffer.from(hash, "hex");
  const testBuf = crypto.scryptSync(password, salt, 64);
  // timingSafeEqual butuh panjang sama
  if (hashBuf.length !== testBuf.length) return false;
  return crypto.timingSafeEqual(hashBuf, testBuf);
}

// ===== Sesi / token =====
export function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(token, userId, expires);
  return { token, expires_at: expires };
}

export function destroySession(token) {
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

// Hapus sesi kadaluarsa (dipanggil sesekali)
export function cleanupSessions() {
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
}

function getUserByToken(token) {
  if (!token) return null;
  const session = db.prepare("SELECT * FROM sessions WHERE token = ?").get(token);
  if (!session) return null;
  if (session.expires_at < new Date().toISOString()) {
    destroySession(token);
    return null;
  }
  const user = db.prepare("SELECT id, username, name, role FROM admin_users WHERE id = ?").get(session.user_id);
  return user || null;
}

// ===== Middleware Express =====
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  const user = getUserByToken(token);
  if (!user) {
    return res.status(401).json({ error: "Tidak terautentikasi. Silakan login kembali." });
  }
  req.user = user;
  req.token = token;
  next();
}

// ===== Seed admin default =====
export function seedDefaultAdmin() {
  const count = db.prepare("SELECT COUNT(*) AS c FROM admin_users").get();
  if (count.c === 0) {
    // Kredensial admin pertama bisa diatur lewat env (mis. di Docker).
    // Default tetap admin / admin123 agar kompatibel kalau env tidak diisi.
    const username = String(process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
    const password = String(process.env.ADMIN_PASSWORD || "admin123");
    db.prepare("INSERT INTO admin_users (username, password, name, role) VALUES (?, ?, ?, ?)").run(
      username,
      hashPassword(password),
      "Administrator",
      "admin"
    );
    const usingDefault = !process.env.ADMIN_PASSWORD;
    console.log(
      `✓ Akun admin default dibuat — username: ${username}` +
      (usingDefault ? " / password: admin123 (segera ganti!)" : " / password: (dari ENV ADMIN_PASSWORD)")
    );
  }
}
