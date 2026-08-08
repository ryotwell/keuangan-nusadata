import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation, Navigate, Outlet } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CustomerAuthProvider, useCustomerAuth } from "./context/CustomerAuthContext";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import BottomNav from "./components/BottomNav";
import UnpaidPopup from "./components/UnpaidPopup";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Transaksi from "./pages/Transaksi";
import Pelanggan from "./pages/Pelanggan";
import Tagihan from "./pages/Tagihan";
import Paket from "./pages/Paket";
import Aset from "./pages/Aset";
import Peta from "./pages/Peta";
import Laporan from "./pages/Laporan";
import Pembayaran from "./pages/Pembayaran";
import PortalLogin from "./pages/portal/PortalLogin";
import PortalRegister from "./pages/portal/PortalRegister";
import PortalShell from "./pages/portal/PortalShell";
import PortalDashboard from "./pages/portal/PortalDashboard";
import PortalProfile from "./pages/portal/PortalProfile";
import PortalChangePassword from "./pages/portal/PortalChangePassword";

const centeredLoader = { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" };

/* ===================== ADMIN ===================== */
function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  // Tutup drawer setiap pindah halaman
  useEffect(() => { setDrawerOpen(false); }, [location.pathname]);

  return (
    <div className="app">
      <Sidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <TopBar onMenu={() => setDrawerOpen(true)} />
      <main className="main">
        <Outlet />
      </main>
      <BottomNav onMore={() => setDrawerOpen(true)} />
      <UnpaidPopup />
    </div>
  );
}

function AdminRoot() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading" style={centeredLoader}>Memuat...</div>;
  if (!user) return <Login />;

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="transaksi" element={<Transaksi />} />
        <Route path="pelanggan" element={<Pelanggan />} />
        <Route path="tagihan" element={<Tagihan />} />
        <Route path="pembayaran" element={<Pembayaran />} />
        <Route path="paket" element={<Paket />} />
        <Route path="aset" element={<Aset />} />
        <Route path="peta" element={<Peta />} />
        <Route path="laporan" element={<Laporan />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

/* ===================== PORTAL PELANGGAN ===================== */
function CustomerRoot() {
  const { customer, loading } = useCustomerAuth();
  if (loading) return <div className="loading" style={centeredLoader}>Memuat...</div>;
  if (!customer) {
    return (
      <Routes>
        <Route path="register" element={<PortalRegister />} />
        <Route path="*" element={<PortalLogin />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<PortalShell />}>
        <Route index element={<PortalDashboard />} />
        <Route path="profil" element={<PortalProfile />} />
        <Route path="ganti-password" element={<PortalChangePassword />} />
        <Route path="*" element={<Navigate to="/portal" replace />} />
      </Route>
    </Routes>
  );
}

/* ===================== ROOT ===================== */
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/portal/*"
          element={
            <CustomerAuthProvider>
              <CustomerRoot />
            </CustomerAuthProvider>
          }
        />
        <Route
          path="/*"
          element={
            <AuthProvider>
              <AdminRoot />
            </AuthProvider>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
