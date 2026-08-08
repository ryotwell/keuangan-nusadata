import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true
      }
    }
  },
  // `npm run preview` = build produksi (service worker aktif). host:true agar
  // bisa diakses dari HP di jaringan yang sama; proxy /api ke server backend.
  preview: {
    port: 4173,
    host: true,
    // Izinkan akses lewat tunnel HTTPS (cloudflared) untuk uji/install PWA di HP.
    allowedHosts: [".trycloudflare.com"],
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true
      }
    }
  }
})
