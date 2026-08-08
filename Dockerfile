# syntax=docker/dockerfile:1

# ============================================================
# Aplikasi Keuangan PT Nusa Data Koneksi Usaha
# Satu image: frontend (React/Vite) di-build lalu disajikan
# oleh backend (Express + node:sqlite) di port 3001.
# ============================================================

# ---------- Stage 1: build frontend ----------
FROM node:24-slim AS client-build
WORKDIR /app/client

# Install dependency dulu (biar cache layer efektif)
COPY client/package.json client/package-lock.json ./
RUN npm ci

# Build produksi -> menghasilkan /app/client/dist
COPY client/ ./
RUN npm run build

# ---------- Stage 2: runtime backend ----------
FROM node:24-slim AS runtime
ENV NODE_ENV=production
# Lokasi database SQLite (di-mount sebagai volume agar data tidak hilang)
ENV DB_PATH=/data/nusadata.db
ENV PORT=3001
# Kredensial admin pertama (dipakai hanya saat DB masih kosong / run pertama).
# Timpa saat runtime, mis: docker run -e ADMIN_PASSWORD=rahasia123 ...
ENV ADMIN_USERNAME=admin
ENV ADMIN_PASSWORD=admin123
WORKDIR /app/server

# Hanya dependency produksi backend
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

# Kode backend
COPY server/ ./

# Salin hasil build frontend ke ./public (dilayani express.static)
COPY --from=client-build /app/client/dist ./public

# Folder data untuk file SQLite; jalankan sebagai user non-root bawaan image "node"
RUN mkdir -p /data && chown -R node:node /data /app
USER node

EXPOSE 3001
VOLUME ["/data"]

# Healthcheck sederhana lewat endpoint publik
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3001)+'/api/portal/packages').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "index.js"]
