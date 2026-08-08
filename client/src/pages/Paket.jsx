import { useEffect, useState } from "react";
import Modal from "../components/Modal";
import { api, rupiah } from "../api";

const emptyForm = { name: "", speed_mbps: "", price: "", description: "", active: 1 };

export default function Paket() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);

  const load = () => {
    setLoading(true);
    api.get("/packages").then(setItems).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openNew = () => { setForm(emptyForm); setEditId(null); setModal(true); };
  const openEdit = (p) => {
    setForm({ name: p.name, speed_mbps: p.speed_mbps, price: p.price, description: p.description || "", active: p.active });
    setEditId(p.id); setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, speed_mbps: Number(form.speed_mbps), price: Number(form.price) };
    if (editId) await api.put(`/packages/${editId}`, payload);
    else await api.post("/packages", payload);
    setModal(false); load();
  };

  const remove = async (id) => {
    if (!confirm("Hapus paket ini?")) return;
    await api.del(`/packages/${id}`); load();
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Paket Internet</h2>
          <p>Daftar paket layanan WiFi yang ditawarkan</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>+ Tambah Paket</button>
      </div>

      <div className="card">
        {loading ? <div className="loading">Memuat...</div> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nama Paket</th>
                  <th>Kecepatan</th>
                  <th style={{ textAlign: "right" }}>Harga / Bulan</th>
                  <th>Keterangan</th>
                  <th>Status</th>
                  <th style={{ textAlign: "center" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr><td colSpan={6}><div className="empty"><div className="empty-icon">📶</div>Belum ada paket</div></td></tr>
                ) : items.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td><span className="badge badge-info">{p.speed_mbps} Mbps</span></td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{rupiah(p.price)}</td>
                    <td className="text-muted">{p.description || "-"}</td>
                    <td>
                      <span className={"badge " + (p.active ? "badge-success" : "badge-muted")}>
                        {p.active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                      <button className="btn-icon" onClick={() => openEdit(p)}>✏️</button>
                      <button className="btn-icon danger" onClick={() => remove(p.id)}>🗑️</button>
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
          title={editId ? "Edit Paket" : "Tambah Paket"}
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
              <label>Nama Paket</label>
              <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Paket Standard 10 Mbps" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Kecepatan (Mbps)</label>
                <input className="form-control" type="number" min="0" required value={form.speed_mbps} onChange={(e) => setForm({ ...form, speed_mbps: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Harga / Bulan (Rp)</label>
                <input className="form-control" type="number" min="0" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Keterangan</label>
              <input className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            {editId && (
              <div className="form-group">
                <label>Status</label>
                <select className="form-control" value={form.active} onChange={(e) => setForm({ ...form, active: Number(e.target.value) })}>
                  <option value={1}>Aktif</option>
                  <option value={0}>Nonaktif</option>
                </select>
              </div>
            )}
          </form>
        </Modal>
      )}
    </>
  );
}
