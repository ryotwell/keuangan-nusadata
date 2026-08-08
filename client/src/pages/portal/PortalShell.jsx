import { NavLink, Outlet } from "react-router-dom";
import { useCustomerAuth } from "../../context/CustomerAuthContext";
import IsolirGate from "../../components/IsolirGate";
import logo from "../../assets/satak_logo.jpeg";

export default function PortalShell() {
  const { logout } = useCustomerAuth();

  return (
    <div className="portal-app">
      <header className="portal-topbar">
        <img src={logo} alt="SATAK" className="topbar-logo" />
        <span className="topbar-title">Portal SATAK</span>
        <button className="portal-topbar-logout" onClick={logout}>Keluar</button>
      </header>

      {/* IsolirGate: kalau isolir, tampilkan popup paksa bayar, bukan aplikasi */}
      <IsolirGate>
        <main className="portal-main">
          <Outlet />
        </main>
      </IsolirGate>

      <nav className="portal-bottomnav">
        <NavLink to="/portal" end className={({ isActive }) => "portal-bottomnav-item" + (isActive ? " active" : "")}>
          <span className="bottom-nav-icon">🏠</span>
          <span className="bottom-nav-label">Beranda</span>
        </NavLink>
        <NavLink to="/portal/profil" className={({ isActive }) => "portal-bottomnav-item" + (isActive ? " active" : "")}>
          <span className="bottom-nav-icon">👤</span>
          <span className="bottom-nav-label">Profil</span>
        </NavLink>
        <NavLink to="/portal/ganti-password" className={({ isActive }) => "portal-bottomnav-item" + (isActive ? " active" : "")}>
          <span className="bottom-nav-icon">🔑</span>
          <span className="bottom-nav-label">Password</span>
        </NavLink>
        <button className="portal-bottomnav-item" onClick={logout}>
          <span className="bottom-nav-icon">⎋</span>
          <span className="bottom-nav-label">Keluar</span>
        </button>
      </nav>
    </div>
  );
}
