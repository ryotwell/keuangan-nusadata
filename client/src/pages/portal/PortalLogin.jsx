import { useState } from "react";
import { Link } from "react-router-dom";
import { useCustomerAuth } from "../../context/CustomerAuthContext";
import logo from "../../assets/satak_logo.jpeg";

export default function PortalLogin() {
  const { login } = useCustomerAuth();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(phone.trim(), password);
    } catch (err) {
      setError(err.message || "Gagal login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <img src={logo} alt="Logo SATAK" className="login-logo" />
          <h1>Portal Pelanggan SATAK</h1>
          <span>Cek & Bayar Tagihan WiFi</span>
        </div>

        {error && <div className="login-error">{error}</div>}

        <div className="form-group">
          <label>Nomor HP</label>
          <input
            className="form-control"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="08xxxxxxxxxx"
            autoFocus
            inputMode="tel"
            autoComplete="username"
          />
        </div>

        <div className="form-group">
          <label>Password</label>
          <input
            className="form-control"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </div>

        <button
          className="btn btn-primary"
          type="submit"
          style={{ width: "100%", justifyContent: "center", marginTop: 6 }}
          disabled={loading}
        >
          {loading ? "Memproses..." : "Masuk"}
        </button>

        <p className="login-footer">
          Belum punya akun?{" "}
          <Link to="/portal/register" className="portal-link">Daftar di sini</Link><br />
          <Link to="/" className="portal-link">Masuk sebagai Admin →</Link>
        </p>
      </form>
    </div>
  );
}
