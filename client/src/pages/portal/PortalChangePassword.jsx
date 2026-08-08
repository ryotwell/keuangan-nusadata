import { useState } from "react";
import { customerApi } from "../../api";
import { useCustomerAuth } from "../../context/CustomerAuthContext";

export default function PortalChangePassword() {
  const { logout } = useCustomerAuth();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (newPassword.length < 6) return setMsg({ type: "error", text: "Password baru minimal 6 karakter" });
    if (newPassword !== confirm) return setMsg({ type: "error", text: "Konfirmasi password tidak cocok" });

    setSaving(true);
    try {
      await customerApi.post("/portal/change-password", { old_password: oldPassword, new_password: newPassword });
      setMsg({ type: "success", text: "Password berhasil diubah. Silakan login ulang." });
      setOldPassword(""); setNewPassword(""); setConfirm("");
      setTimeout(() => logout(), 1500);
    } catch (err) {
      setMsg({ type: "error", text: err.message || "Gagal mengubah password" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="portal-page">
      <div className="portal-greeting">
        <h2>Ganti Password</h2>
        <p className="text-muted">Amankan akun portal Anda</p>
      </div>

      <div className="card portal-section" style={{ maxWidth: 460 }}>
        {msg && (
          <div className={msg.type === "error" ? "login-error" : "portal-success"}>{msg.text}</div>
        )}
        <form onSubmit={submit}>
          <div className="form-group">
            <label>Password Lama</label>
            <input className="form-control" type="password" value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)} autoComplete="current-password" />
          </div>
          <div className="form-group">
            <label>Password Baru</label>
            <input className="form-control" type="password" value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" placeholder="Minimal 6 karakter" />
          </div>
          <div className="form-group">
            <label>Konfirmasi Password Baru</label>
            <input className="form-control" type="password" value={confirm}
              onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}
            style={{ width: "100%", justifyContent: "center" }}>
            {saving ? "Menyimpan..." : "Ubah Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
