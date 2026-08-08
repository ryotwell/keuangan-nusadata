import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { navLinks } from "../navConfig";

export default function Sidebar({ open = false, onClose }) {
  const { user, logout } = useAuth();

  return (
    <>
      <div
        className={"sidebar-overlay" + (open ? " show" : "")}
        onClick={onClose}
      />
      <aside className={"sidebar" + (open ? " open" : "")}>
        <div className="sidebar-brand">
          <h1>PT Nusa Data<br />Koneksi Usaha</h1>
          <span>Sistem Keuangan WiFi</span>
          <button className="sidebar-close" onClick={onClose} aria-label="Tutup menu">
            ✕
          </button>
        </div>
        <nav className="sidebar-nav">
          {navLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={onClose}
              className={({ isActive }) => "nav-item" + (isActive ? " active" : "")}
            >
              <span className="icon">{l.icon}</span>
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="sidebar-user-info">
            <span className="sidebar-user-avatar">👤</span>
            <div>
              <div className="sidebar-user-name">{user?.name || user?.username}</div>
              <div className="sidebar-user-role">{user?.role}</div>
            </div>
          </div>
          <button className="btn btn-sm btn-ghost" onClick={logout} style={{ width: "100%", justifyContent: "center", marginTop: 10 }}>
            ⎋ Logout
          </button>
        </div>
        <div className="sidebar-footer">
          © 2026 Nusa Data<br />v1.0.0
        </div>
      </aside>
    </>
  );
}
