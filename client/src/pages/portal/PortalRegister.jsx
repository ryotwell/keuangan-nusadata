import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { customerApi, rupiah } from "../../api";
import logo from "../../assets/satak_logo.jpeg";

export default function PortalRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    package_id: "",
    password: "",
    confirm: ""
  });
  const [packages, setPackages] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Ambil daftar paket aktif (endpoint publik, tanpa login)
  useEffect(() => {
    customerApi.get("/portal/packages")
      .then(setPackages)
      .catch(() => setPackages([]));
  }, []);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) return setError("Nama wajib diisi");
    if (!form.phone.trim()) return setError("Nomor HP wajib diisi");
    if (form.password.length < 6) return setError("Password minimal 6 karakter");
    if (form.password !== form.confirm) return setError("Konfirmasi password tidak sama");

    setLoading(true);
    try {
      const res = await customerApi.post("/portal/register", {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        package_id: form.package_id || null,
        password: form.password
      });
      setSuccess(res.message || "Pendaftaran berhasil. Menunggu verifikasi admin.");
    } catch (err) {
      setError(err.message || "Gagal mendaftar");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-brand">
            <img src={logo} alt="Logo SATAK" className="login-logo" />
            <h1>Pendaftaran Terkirim</h1>
            <span>Portal Pelanggan SATAK</span>
          </div>
          <div className="login-success">✅ {success}</div>
          <p className="text-muted" style={{ fontSize: 13, textAlign: "center", margin: "4px 0 18px" }}>
            Admin akan memverifikasi data Anda. Setelah akun diaktifkan, login memakai
            <b> nomor HP</b> dan <b>password</b> yang tadi didaftarkan.
          </p>
          <button
            className="btn btn-primary"
            style={{ width: "100%", justifyContent: "center" }}
            onClick={() => navigate("/portal")}
          >
            Ke Halaman Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <img src={logo} alt="Logo SATAK" className="login-logo" />
          <h1>Daftar Pelanggan Baru</h1>
          <span>Portal Pelanggan SATAK</span>
        </div>

        {error && <div className="login-error">{error}</div>}

        <div className="form-group">
          <label>Nama Lengkap</label>
          <input
            className="form-control"
            value={form.name}
            onChange={set("name")}
            placeholder="Nama sesuai KTP"
            autoFocus
            autoComplete="name"
          />
        </div>

        <div className="form-group">
          <label>Nomor HP (WhatsApp)</label>
          <input
            className="form-control"
            value={form.phone}
            onChange={set("phone")}
            placeholder="08xxxxxxxxxx"
            inputMode="tel"
            autoComplete="tel"
          />
        </div>

        <div className="form-group">
          <label>Alamat Pemasangan</label>
          <textarea
            className="form-control"
            value={form.address}
            onChange={set("address")}
            placeholder="Alamat lengkap lokasi pemasangan WiFi"
            rows={2}
          />
        </div>

        <div className="form-group">
          <label>Paket yang Diminati <span className="text-muted">(opsional)</span></label>
          <select className="form-control" value={form.package_id} onChange={set("package_id")}>
            <option value="">Belum tahu / minta rekomendasi admin</option>
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}{p.speed_mbps ? ` — ${p.speed_mbps} Mbps` : ""} · {rupiah(p.price)}/bln
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Password</label>
          <input
            className="form-control"
            type="password"
            value={form.password}
            onChange={set("password")}
            placeholder="Minimal 6 karakter"
            autoComplete="new-password"
          />
        </div>

        <div className="form-group">
          <label>Konfirmasi Password</label>
          <input
            className="form-control"
            type="password"
            value={form.confirm}
            onChange={set("confirm")}
            placeholder="Ulangi password"
            autoComplete="new-password"
          />
        </div>

        <button
          className="btn btn-primary"
          type="submit"
          style={{ width: "100%", justifyContent: "center", marginTop: 6 }}
          disabled={loading}
        >
          {loading ? "Memproses..." : "Daftar Sekarang"}
        </button>

        <p className="login-footer">
          Sudah punya akun?{" "}
          <Link to="/portal" className="portal-link">Masuk di sini →</Link>
        </p>
      </form>
    </div>
  );
}
