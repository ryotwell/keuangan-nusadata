import logo from "../assets/satak_logo.jpeg";

// Bar atas khusus mobile: tombol menu (buka drawer) + logo
export default function TopBar({ onMenu }) {
  return (
    <header className="mobile-topbar">
      <button className="topbar-menu-btn" onClick={onMenu} aria-label="Buka menu">
        ☰
      </button>
      <img src={logo} alt="SATAK" className="topbar-logo" />
      <span className="topbar-title">SATAK</span>
    </header>
  );
}
