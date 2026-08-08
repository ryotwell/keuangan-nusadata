import express from "express";
import db from "../db.js";
import {
  verifyPassword,
  hashPassword,
  createSession,
  destroySession,
  requireAuth
} from "../auth.js";

const router = express.Router();

// Login admin
router.post("/login", (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Username dan password wajib diisi" });
    }
    const user = db.prepare("SELECT * FROM admin_users WHERE username = ?").get(String(username).trim().toLowerCase());
    if (!user || !verifyPassword(password, user.password)) {
      return res.status(401).json({ error: "Username atau password salah" });
    }
    const { token, expires_at } = createSession(user.id);
    res.json({
      token,
      expires_at,
      user: { id: user.id, username: user.username, name: user.name, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Info admin yang sedang login
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Logout
router.post("/logout", requireAuth, (req, res) => {
  destroySession(req.token);
  res.json({ message: "Logout berhasil" });
});

// Ganti password
router.post("/change-password", requireAuth, (req, res) => {
  try {
    const { old_password, new_password } = req.body;
    if (!new_password || new_password.length < 6) {
      return res.status(400).json({ error: "Password baru minimal 6 karakter" });
    }
    const user = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(req.user.id);
    if (!verifyPassword(old_password, user.password)) {
      return res.status(400).json({ error: "Password lama salah" });
    }
    db.prepare("UPDATE admin_users SET password = ? WHERE id = ?").run(hashPassword(new_password), user.id);
    res.json({ message: "Password berhasil diubah" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
