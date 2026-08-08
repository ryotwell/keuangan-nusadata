import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { customerApi } from "../api";

const CustomerAuthContext = createContext(null);

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);

  // Cek token tersimpan saat portal dibuka
  useEffect(() => {
    if (!customerApi.getToken()) {
      setLoading(false);
      return;
    }
    customerApi.get("/portal/me")
      .then((res) => setCustomer(res.customer))
      .catch(() => { customerApi.setToken(null); setCustomer(null); })
      .finally(() => setLoading(false));
  }, []);

  // Paksa logout kalau ada request kena 401
  useEffect(() => {
    const onUnauthorized = () => setCustomer(null);
    window.addEventListener("nusadata:customer-unauthorized", onUnauthorized);
    return () => window.removeEventListener("nusadata:customer-unauthorized", onUnauthorized);
  }, []);

  const login = useCallback(async (phone, password) => {
    const res = await customerApi.post("/portal/login", { phone, password });
    customerApi.setToken(res.token);
    setCustomer(res.customer);
    return res.customer;
  }, []);

  const logout = useCallback(async () => {
    try { await customerApi.post("/portal/logout", {}); } catch { /* abaikan */ }
    customerApi.setToken(null);
    setCustomer(null);
  }, []);

  // Muat ulang profil (mis. setelah pembayaran dikonfirmasi -> status berubah)
  const refresh = useCallback(async () => {
    try {
      const res = await customerApi.get("/portal/me");
      setCustomer(res.customer);
      return res.customer;
    } catch {
      return null;
    }
  }, []);

  return (
    <CustomerAuthContext.Provider value={{ customer, loading, login, logout, refresh }}>
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error("useCustomerAuth harus dipakai di dalam CustomerAuthProvider");
  return ctx;
}
