import { NavLink, useLocation } from "react-router-dom";
import { navLinks, primaryPaths } from "../navConfig";

// Tab bar bawah khusus mobile: menu utama + tombol "Lainnya" (buka drawer)
export default function BottomNav({ onMore }) {
  const location = useLocation();
  const primary = navLinks.filter((l) => primaryPaths.includes(l.to));
  const onOtherPage = !primaryPaths.includes(location.pathname);

  return (
    <nav className="bottom-nav">
      {primary.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          end={l.end}
          className={({ isActive }) => "bottom-nav-item" + (isActive ? " active" : "")}
        >
          <span className="bottom-nav-icon">{l.icon}</span>
          <span className="bottom-nav-label">{l.short}</span>
        </NavLink>
      ))}
      <button
        className={"bottom-nav-item" + (onOtherPage ? " active" : "")}
        onClick={onMore}
      >
        <span className="bottom-nav-icon">☰</span>
        <span className="bottom-nav-label">Lainnya</span>
      </button>
    </nav>
  );
}
