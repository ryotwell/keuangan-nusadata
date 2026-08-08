import { useEffect, useState } from "react";
import Modal from "../components/Modal";
import { api, rupiah } from "../api";

const KATEGORI = ["Network", "Cable", "Infrastructure", "Perangkat Pelanggan", "Kantor", "Lainnya"];
const emptyForm = {
  name: "", category: "Network", quantity: 1, unit_price: "",
  purchase_date: new Date().toISOString().slice(0, 10), condition: "good", notes: ""
};

export default function Aset() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);

  const load = () => {
    setLoading(true);
    api.get("/assets").then(setItems).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openNew = () => { setForm(emptyForm); setEditId(null); setModal(true); };
  const openEdit = (a) => {
    setForm({
      name: a.name, category: a.category || "Network", quantity: a.quantity,
      unit_price: a.unit_price, purchase_date: a.purchase_date || "", condition: a.condition || "good", notes: a.notes || ""
    });
    setEditId(a.id); setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, quantity: Number(form.quantity), unit_price: Number(form.unit_price) };
    if (editId) await api.put(`/assets/${editId}`, payload);
    else await api.post("/assets", payload);
    setModal(false); load();
  };

  const remove = async (id) => {
    if (!confirm("Hapus aset ini?")) return;
    await api.del(`/assets/${id}`); load();
  };

  const totalValue = items.reduce((s, a) => s + a.quantity * a.unit_price, 0);
  const conditionBadge = { good: "badge-success", fair: "badge-warning", broken: "badge-danger" };
  const conditionLabel = { good: "Baik", fair: "Cukup", broken: "Rusak" };

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Aset</h2>
          <p>Inventaris perangkat dan infrastruktur</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>+ Tambah Aset</button>
      </div>

      <div className="stat-grid">
        <div className="stat-card" style={{ borderLeft: "4px solid #7c3aed" }}>
          <div className="stat-label">Total Nilai Aset</div>
          <div className="stat-value" style={{ color: "#7c3aed" }}>{rupiah(totalValue)}</div>
          <div className="stat-icon">📦</div>
        </div>
        <div className="stat-card info">
          <div className="stat-label">Jenis Aset</div>
          <div className="stat-value">{items.length}</div>
        </div>
      </div>

      <div className="card">
        {loading ? <div className="loading">Memuat...</div> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nama Aset</th>
                  <th>Kategori</th>
                  <th style={{ textAlign: "center" }}>Jumlah</th>
                  <th style={{ textAlign: "right" }}>Harga Satuan</th>
                  <th style={{ textAlign: "right" }}>Total Nilai</th>
                  <th>Kondisi</th>
                  <th style={{ textAlign: "center" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr><td colSpan={7}><div className="empty"><div className="empty-icon">📦</div>Belum ada aset</div></td></tr>
                ) : items.map((a) => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 600 }}>{a.name}</td>
                    <td><span className="badge badge-muted">{a.category}</span></td>
                    <td style={{ textAlign: "center" }}>{a.quantity}</td>
                    <td style={{ textAlign: "right" }}>{rupiah(a.unit_price)}</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{rupiah(a.quantity * a.unit_price)}</td>
                    <td><span className={"badge " + (conditionBadge[a.condition] || "badge-muted")}>{conditionLabel[a.condition] || a.condition}</span></td>
                    <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                      <button className="btn-icon" onClick={() => openEdit(a)}>✏️</button>
                      <button className="btn-icon danger" onClick={() => remove(a.id)}>🗑️</button>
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
          title={editId ? "Edit Aset" : "Tambah Aset"}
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
              <label>Nama Aset</label>
              <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Router MikroTik RB750" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Kategori</label>
                <select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {KATEGORI.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Kondisi</label>
                <select className="form-control" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
                  <option value="good">Baik</option>
                  <option value="fair">Cukup</option>
                  <option value="broken">Rusak</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Jumlah</label>
                <input className="form-control" type="number" min="1" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Harga Satuan (Rp)</label>
                <input className="form-control" type="number" min="0" required value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Tanggal Pembelian</label>
              <input className="form-control" type="date" value={form.purchase_date} onChange={(e) => setForm({ ...form, purchase_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Catatan</label>
              <input className="form-control" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
