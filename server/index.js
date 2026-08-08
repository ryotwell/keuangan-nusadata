import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import "./seed.js";
import { runIsolationCheck } from "./isolation.js";
import { requireAuth, seedDefaultAdmin, cleanupSessions } from "./auth.js";
import { cleanupCustomerSessions } from "./customerAuth.js";

import authRouter from "./routes/auth.js";
import portalRouter from "./routes/portal.js";
import packagesRouter from "./routes/packages.js";
import customersRouter from "./routes/customers.js";
import transactionsRouter from "./routes/transactions.js";
import assetsRouter from "./routes/assets.js";
import invoicesRouter from "./routes/invoices.js";
import paymentsRouter from "./routes/payments.js";
import reportsRouter from "./routes/reports.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Pastikan ada admin default & bersihkan sesi kadaluarsa
seedDefaultAdmin();
cleanupSessions();
cleanupCustomerSessions();

// Auth (publik: login)
app.use("/api/auth", authRouter);
// Portal pelanggan (publik: login; endpoint lain diproteksi di dalam router)
app.use("/api/portal", portalRouter);

// Routes (butuh login admin)
app.use("/api/packages", requireAuth, packagesRouter);
app.use("/api/customers", requireAuth, customersRouter);
app.use("/api/transactions", requireAuth, transactionsRouter);
app.use("/api/assets", requireAuth, assetsRouter);
app.use("/api/invoices", requireAuth, invoicesRouter);
app.use("/api/payments", requireAuth, paymentsRouter);
app.use("/api/reports", requireAuth, reportsRouter);

// ===== Sajikan frontend hasil build (produksi / Docker) =====
// Saat di-build ke image, hasil `vite build` disalin ke folder ./public.
// Kalau folder itu ada, Express melayani file statis + fallback SPA di origin yang sama
// sehingga panggilan /api tidak perlu CORS/proxy. Di mode dev (tanpa ./public) lewati saja.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.join(__dirname, "public");

if (fs.existsSync(path.join(clientDir, "index.html"))) {
  app.use(express.static(clientDir));
  // Semua route non-/api dikembalikan ke index.html (React Router yang menangani)
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(clientDir, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.json({ message: "API Keuangan PT Nusa Data Koneksi Usaha" });
  });
}

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);

  // Auto-isolir: cek saat start, lalu setiap 1 jam
  const check = () => {
    try {
      const r = runIsolationCheck();
      if (r.isolated > 0 || r.reactivated > 0) {
        console.log(`🔒 Auto-isolir: ${r.isolated} diisolir, ${r.reactivated} direaktivasi (menunggak: ${r.overdue_total})`);
      }
    } catch (e) {
      console.error("Isolation check error:", e.message);
    }
  };
  check();
  setInterval(check, 60 * 60 * 1000); // tiap 1 jam
});
