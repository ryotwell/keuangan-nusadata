const BASE = "/api";
const ADMIN_TOKEN_KEY = "nusadata_token";
const CUSTOMER_TOKEN_KEY = "nusadata_customer_token";

// Factory: satu klien HTTP per jenis token (admin / pelanggan) agar sesi tidak tercampur.
function makeClient(tokenKey, unauthorizedEvent) {
  const getToken = () => localStorage.getItem(tokenKey);
  const setToken = (t) => {
    if (t) localStorage.setItem(tokenKey, t);
    else localStorage.removeItem(tokenKey);
  };

  async function request(path, options = {}) {
    const token = getToken();
    let res;
    try {
      res = await fetch(BASE + path, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        ...options
      });
    } catch {
      throw new Error("Tidak dapat terhubung ke server. Pastikan server backend berjalan (npm start di folder server).");
    }

    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new Error("Server backend tidak aktif. Jalankan server (npm start di folder server), lalu coba lagi.");
    }

    if (res.status === 401) {
      setToken(null);
      window.dispatchEvent(new Event(unauthorizedEvent));
      const err = await res.json().catch(() => ({ error: "Sesi berakhir" }));
      throw new Error(err.error || "Sesi berakhir, silakan login kembali");
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || "Request failed");
    }
    return res.json();
  }

  return {
    getToken,
    setToken,
    get: (path) => request(path),
    post: (path, body) => request(path, { method: "POST", body: JSON.stringify(body) }),
    put: (path, body) => request(path, { method: "PUT", body: JSON.stringify(body) }),
    del: (path) => request(path, { method: "DELETE" })
  };
}

// Klien admin (perilaku & key sama seperti sebelumnya, tetap kompatibel)
const adminClient = makeClient(ADMIN_TOKEN_KEY, "nusadata:unauthorized");
export const api = adminClient;
export const getToken = adminClient.getToken;
export const setToken = adminClient.setToken;

// Klien portal pelanggan
export const customerApi = makeClient(CUSTOMER_TOKEN_KEY, "nusadata:customer-unauthorized");

// Format rupiah
export const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0
  }).format(n || 0);

// Format tanggal Indonesia
export const formatDate = (d) => {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};
