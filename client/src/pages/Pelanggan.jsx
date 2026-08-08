import { useEffect, useState } from "react";
import Modal from "../components/Modal";
import { api, rupiah } from "../api";

const emptyForm = {
  name: "", phone: "", address: "", lat: "", lng: "", package_id: "", status: "active"
};

export default function Pelanggan() {
  const [items, setItems] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [portalTarget, setPortalTarget] = useState(null);
  const [portalPassword, setPortalPassword] = useState("");
  const [portalMsg, setPortalMsg] = useState(null);
  const [portalBusy, setPortalBusy] = useState(false);

  const load = () => {
    setLoading(true);
    // Jalankan cek auto-isolir dulu, lalu ambil data terbaru
    api.post("/customers/check-isolation", {}).catch(() => {})
      .finally(() => {
        Promise.all([api.get("/customers"), api.get("/packages")])
          .then(([c, p]) => { setItems(c); setPackages(p); })
          .finally(() => setLoading(false));
      });
  };
  useEffect(load, []);

  const openNew = () => {
    setForm({ ...emptyForm, package_id: packages[0]?.id || "" });
    setEditId(null); setModal(true);
  };
  const openEdit = (c) => {
    setForm({
      name: c.name, phone: c.phone || "", address: c.address || "",
      lat: c.lat ?? "", lng: c.lng ?? "", package_id: c.package_id || "", status: c.status
    });
    setEditId(c.id); setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      lat: form.lat === "" ? null : Number(form.lat),
      lng: form.lng === "" ? null : Number(form.lng),
      package_id: form.package_id === "" ? null : Number(form.package_id)
    };
    if (editId) await api.put(`/customers/${editId}`, payload);
    else await api.post("/customers", payload);
    setModal(false); load();
  };

  const remove = async (id) => {
    if (!confirm("Hapus pelanggan ini? Semua tagihannya juga akan terhapus.")) return;
    await api.del(`/customers/${id}`); load();
  };

  const doSetPassword = async () => {
    setPortalMsg(null);
    if (portalPassword.length < 6) return setPortalMsg({ type: "error", text: "Password minimal 6 karakter" });
    setPortalBusy(true);
    try {
      await api.post(`/customers/${portalTarget.id}/set-password`, { password: portalPassword });
      setPortalMsg({ type: "success", text: "Password portal berhasil diatur. Pelanggan kini bisa login lewat portal." });
      setPortalPassword("");
      load();
    } catch (err) {
      setPortalMsg({ type: "error", text: err.message || "Gagal mengatur password" });
    } finally {
      setPortalBusy(false);
    }
  };

  const doRevokePortal = async () => {
    if (!confirm(`Cabut akses portal ${portalTarget.name}? Pelanggan tidak bisa login lagi & sesi aktifnya dihapus.`)) return;
    setPortalBusy(true);
    try {
      await api.post(`/customers/${portalTarget.id}/revoke-portal`, {});
      setPortalMsg({ type: "success", text: "Akses portal dicabut." });
      load();
    } catch (err) {
      setPortalMsg({ type: "error", text: err.message || "Gagal mencabut akses" });
    } finally {
      setPortalBusy(false);
    }
  };

  const filtered = items.filter((c) => {
    const matchSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.address || "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const isolirCount = items.filter((c) => c.status === "isolir").length;
  const pendingCount = items.filter((c) => c.status === "pending").length;

  const statusBadge = (status) => {
    if (status === "active") return <span className="badge badge-success">Aktif</span>;
    if (status === "isolir") return <span className="badge badge-danger">🔒 Isolir</span>;
    if (status === "pending") return <span className="badge badge-warning">⏳ Menunggu</span>;
    return <span className="badge badge-muted">Nonaktif</span>;
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Pelanggan</h2>
          <p>Kelola data pelanggan WiFi</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>+ Tambah Pelanggan</button>
      </div>

      {isolirCount > 0 && (
        <div className="card" style={{ marginBottom: 16, borderLeft: "4px solid var(--danger)", background: "#fef2f2" }}>
          <strong className="text-danger">🔒 {isolirCount} pelanggan terisolir</strong>
          <span className="text-muted"> — akses diputus otomatis karena menunggak. Akan aktif kembali setelah tagihan lunas.</span>
        </div>
      )}

      {pendingCount > 0 && (
        <div className="card" style={{ marginBottom: 16, borderLeft: "4px solid var(--warning, #f59e0b)", background: "#fffbeb" }}>
          <strong style={{ color: "#b45309" }}>⏳ {pendingCount} pendaftar baru menunggu verifikasi</strong>
          <span className="text-muted"> — mendaftar lewat portal. Periksa datanya, lalu ubah status menjadi <b>Aktif</b> untuk mengaktifkan.</span>
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <input className="form-control" style={{ maxWidth: 260 }} placeholder="🔍 Cari nama / alamat..."
            value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className={"btn btn-sm " + (statusFilter === "all" ? "btn-primary" : "btn-ghost")} onClick={() => setStatusFilter("all")}>Semua</button>
          <button className={"btn btn-sm " + (statusFilter === "active" ? "btn-success" : "btn-ghost")} onClick={() => setStatusFilter("active")}>Aktif</button>
          <button className={"btn btn-sm " + (statusFilter === "pending" ? "btn-warning" : "btn-ghost")} onClick={() => setStatusFilter("pending")}>
            Menunggu{pendingCount > 0 ? ` (${pendingCount})` : ""}
          </button>
          <button className={"btn btn-sm " + (statusFilter === "isolir" ? "btn-danger" : "btn-ghost")} onClick={() => setStatusFilter("isolir")}>Isolir</button>
          <button className={"btn btn-sm " + (statusFilter === "inactive" ? "btn-primary" : "btn-ghost")} onClick={() => setStatusFilter("inactive")}>Nonaktif</button>
          <div className="spacer" />
          <span className="text-muted">{filtered.length} pelanggan</span>
        </div>

        {loading ? <div className="loading">Memuat...</div> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Telepon</th>
                  <th>Alamat</th>
                  <th>Paket</th>
                  <th style={{ textAlign: "right" }}>Tarif</th>
                  <th>Status</th>
                  <th style={{ textAlign: "center" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7}><div className="empty"><div className="empty-icon">👥</div>Belum ada pelanggan</div></td></tr>
                ) : filtered.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td>{c.phone || "-"}</td>
                    <td className="text-muted">{c.address || "-"}</td>
                    <td>{c.package_name ? <span className="badge badge-info">{c.package_name}</span> : <span className="text-muted">-</span>}</td>
                    <td style={{ textAlign: "right" }}>{c.package_price ? rupiah(c.package_price) : "-"}</td>
                    <td>
                      {statusBadge(c.status)}
                    </td>
                    <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                      <button className="btn-icon" title="Akses Portal Pelanggan"
                        onClick={() => { setPortalTarget(c); setPortalPassword(""); setPortalMsg(null); }}>
                        {c.has_portal ? "🔓" : "🔒"}
                      </button>
                      <button className="btn-icon" title="Edit" onClick={() => openEdit(c)}>✏️</button>
                      <button className="btn-icon danger" title="Hapus" onClick={() => remove(c.id)}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <Modal
          title={editId ? "Edit Pelanggan" : "Tambah Pelanggan"}
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Batal</button>
              <button className="btn btn-primary" onClick={save}>Simpan</button>
            </>
          }
        >
          <form onSubmit={save}>
            <div className="form-group">
              <label>Nama Pelanggan</label>
              <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Telepon</label>
                <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0812xxxx" />
              </div>
              <div className="form-group">
                <label>Paket</label>
                <select className="form-control" value={form.package_id} onChange={(e) => setForm({ ...form, package_id: e.target.value })}>
                  <option value="">- Pilih Paket -</option>
                  {packages.map((p) => <option key={p.id} value={p.id}>{p.name} ({rupiah(p.price)})</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Alamat</label>
              <input className="form-control" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Latitude (untuk peta)</label>
                <input className="form-control" type="number" step="any" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} placeholder="-6.2088" />
              </div>
              <div className="form-group">
                <label>Longitude (untuk peta)</label>
                <input className="form-control" type="number" step="any" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} placeholder="106.8456" />
              </div>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select className="form-control" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Aktif</option>
                <option value="pending">Menunggu verifikasi</option>
                <option value="isolir">Isolir (putus akses)</option>
                <option value="inactive">Nonaktif (berhenti langganan)</option>
              </select>
              <p className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>
                🔒 Status <b>Isolir</b> juga diatur otomatis saat pelanggan menunggak lewat jatuh tempo, dan kembali <b>Aktif</b> setelah tagihan lunas.
              </p>
            </div>
            <p className="text-muted" style={{ fontSize: 12 }}>
              💡 Koordinat bisa didapat dari Google Maps: klik kanan lokasi → salin angka lat, lng.
            </p>
          </form>
        </Modal>
      )}

      {portalTarget && (
        <Modal
          title="Akses Portal Pelanggan"
          onClose={() => setPortalTarget(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setPortalTarget(null)}>Tutup</button>
              {portalTarget.has_portal && (
                <button className="btn btn-danger" onClick={doRevokePortal} disabled={portalBusy}>Cabut Akses</button>
              )}
              <button className="btn btn-primary" onClick={doSetPassword} disabled={portalBusy}>
                {portalTarget.has_portal ? "Reset Password" : "Aktifkan Portal"}
              </button>
            </>
          }
        >
          <div style={{ marginBottom: 12 }}>
            <b>{portalTarget.name}</b>
            <div className="text-muted" style={{ fontSize: 13 }}>
              Login portal: No. HP <b>{portalTarget.phone || "(belum ada)"}</b>
            </div>
          </div>

          {portalMsg && (
            <div className={portalMsg.type === "error" ? "login-error" : "portal-success"} style={{ marginBottom: 12 }}>
              {portalMsg.text}
            </div>
          )}

          {!portalTarget.phone ? (
            <p className="text-muted">
              Pelanggan ini belum punya nomor HP. Tambahkan nomor HP lewat tombol Edit dulu, karena login portal memakai nomor HP.
            </p>
          ) : (
            <>
              <div className="card" style={{ marginBottom: 12, background: portalTarget.has_portal ? "#f0fdf4" : "#f8fafc" }}>
                {portalTarget.has_portal
                  ? <span className="text-success">🔓 Portal AKTIF — pelanggan bisa login. Isi kolom di bawah untuk mereset password.</span>
                  : <span className="text-muted">🔒 Portal belum aktif. Buat password untuk mengaktifkan.</span>}
              </div>
              <div className="form-group">
                <label>{portalTarget.has_portal ? "Password Baru" : "Password Portal"}</label>
                <input className="form-control" type="text" value={portalPassword}
                  onChange={(e) => setPortalPassword(e.target.value)}
                  placeholder="Minimal 6 karakter" autoFocus />
                <p className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>
                  💡 Sampaikan No. HP + password ini ke pelanggan agar bisa login di <b>/portal</b>.
                </p>
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
