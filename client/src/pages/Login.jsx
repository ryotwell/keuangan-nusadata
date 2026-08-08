import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/satak_logo.jpeg";

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username.trim(), password);
      // AuthProvider akan set user -> App otomatis menampilkan aplikasi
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
          <h1>PT Nusa Data Koneksi Usaha</h1>
          <span>Sistem Keuangan WiFi · Login Admin</span>
        </div>

        {error && <div className="login-error">{error}</div>}

        <div className="form-group">
          <label>Username</label>
          <input
            className="form-control"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin"
            autoFocus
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

        <p className="login-footer">© 2026 PT Nusa Data Koneksi Usaha · v1.0.0<br />
          <Link to="/portal" className="portal-link">Masuk sebagai Pelanggan →</Link>
        </p>
      </form>
    </div>
  );
}
