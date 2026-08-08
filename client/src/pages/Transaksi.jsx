import { useEffect, useState } from "react";
import Modal from "../components/Modal";
import { api, rupiah } from "../api";

const KATEGORI_MASUK = ["Pembayaran Tagihan", "Instalasi Baru", "Pendapatan Lain"];
const KATEGORI_KELUAR = ["Operasional", "Gaji", "Pembelian Alat", "Sewa", "Listrik & Internet", "Lain-lain"];

const emptyForm = {
  type: "income",
  category: "Pembayaran Tagihan",
  description: "",
  amount: "",
  date: new Date().toISOString().slice(0, 10)
};

export default function Transaksi() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);

  const load = () => {
    setLoading(true);
    api.get("/transactions").then(setItems).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openNew = () => {
    setForm(emptyForm);
    setEditId(null);
    setModal(true);
  };

  const openEdit = (t) => {
    setForm({ type: t.type, category: t.category || "", description: t.description || "", amount: t.amount, date: t.date });
    setEditId(t.id);
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const payload = { ...form, amount: Number(form.amount) };
    if (editId) await api.put(`/transactions/${editId}`, payload);
    else await api.post("/transactions", payload);
    setModal(false);
    load();
  };

  const remove = async (id) => {
    if (!confirm("Hapus transaksi ini?")) return;
    await api.del(`/transactions/${id}`);
    load();
  };

  const filtered = items.filter((t) => filter === "all" || t.type === filter);
  const totalMasuk = items.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalKeluar = items.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);

  const kategoriOptions = form.type === "income" ? KATEGORI_MASUK : KATEGORI_KELUAR;

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Pemasukan & Pengeluaran</h2>
          <p>Catat semua transaksi keuangan perusahaan</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>+ Tambah Transaksi</button>
      </div>

      <div className="stat-grid">
        <div className="stat-card income">
          <div className="stat-label">Total Pemasukan</div>
          <div className="stat-value text-success">{rupiah(totalMasuk)}</div>
        </div>
        <div className="stat-card expense">
          <div className="stat-label">Total Pengeluaran</div>
          <div className="stat-value text-danger">{rupiah(totalKeluar)}</div>
        </div>
        <div className="stat-card balance">
          <div className="stat-label">Selisih</div>
          <div className="stat-value">{rupiah(totalMasuk - totalKeluar)}</div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <button className={"btn btn-sm " + (filter === "all" ? "btn-primary" : "btn-ghost")} onClick={() => setFilter("all")}>Semua</button>
          <button className={"btn btn-sm " + (filter === "income" ? "btn-success" : "btn-ghost")} onClick={() => setFilter("income")}>Pemasukan</button>
          <button className={"btn btn-sm " + (filter === "expense" ? "btn-danger" : "btn-ghost")} onClick={() => setFilter("expense")}>Pengeluaran</button>
        </div>

        {loading ? <div className="loading">Memuat...</div> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Kategori</th>
                  <th>Keterangan</th>
                  <th>Jenis</th>
                  <th style={{ textAlign: "right" }}>Jumlah</th>
                  <th style={{ textAlign: "center" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6}><div className="empty"><div className="empty-icon">💰</div>Belum ada transaksi</div></td></tr>
                ) : filtered.map((t) => (
                  <tr key={t.id}>
                    <td>{t.date}</td>
                    <td>{t.category || "-"}</td>
                    <td>{t.description || "-"}</td>
                    <td>
                      <span className={"badge " + (t.type === "income" ? "badge-success" : "badge-danger")}>
                        {t.type === "income" ? "Masuk" : "Keluar"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 600 }} className={t.type === "income" ? "text-success" : "text-danger"}>
                      {t.type === "income" ? "+" : "-"} {rupiah(t.amount)}
                    </td>
                    <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                      <button className="btn-icon" onClick={() => openEdit(t)}>✏️</button>
                      <button className="btn-icon danger" onClick={() => remove(t.id)}>🗑️</button>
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
          title={editId ? "Edit Transaksi" : "Tambah Transaksi"}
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
              <label>Jenis Transaksi</label>
              <select className="form-control" value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value, category: e.target.value === "income" ? KATEGORI_MASUK[0] : KATEGORI_KELUAR[0] })}>
                <option value="income">Pemasukan</option>
                <option value="expense">Pengeluaran</option>
              </select>
            </div>
            <div className="form-group">
              <label>Kategori</label>
              <select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {kategoriOptions.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Keterangan</label>
              <input className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Contoh: Pembayaran tagihan pelanggan" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Jumlah (Rp)</label>
                <input className="form-control" type="number" min="0" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Tanggal</label>
                <input className="form-control" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
