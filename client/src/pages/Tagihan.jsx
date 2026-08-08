import { useEffect, useState } from "react";
import { api, rupiah, formatDate } from "../api";

function currentPeriod() {
  return new Date().toISOString().slice(0, 7); // YYYY-MM
}

export default function Tagihan() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [period, setPeriod] = useState(currentPeriod());
  const [msg, setMsg] = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([api.get("/invoices"), api.get("/invoices/summary")])
      .then(([inv, sum]) => { setItems(inv); setSummary(sum); })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const generate = async () => {
    setMsg("");
    try {
      const res = await api.post("/invoices/generate", { period });
      setMsg(res.message);
      load();
    } catch (e) {
      setMsg("Gagal: " + e.message);
    }
  };

  const pay = async (id) => {
    if (!confirm("Tandai tagihan ini sebagai LUNAS? Pemasukan akan dicatat otomatis.")) return;
    await api.post(`/invoices/${id}/pay`, {});
    load();
  };

  const remove = async (id) => {
    if (!confirm("Hapus tagihan ini?")) return;
    await api.del(`/invoices/${id}`);
    load();
  };

  const filtered = items.filter((i) => filter === "all" || i.status === filter);

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Tagihan Pelanggan</h2>
          <p>Kelola tagihan bulanan langganan WiFi</p>
        </div>
      </div>

      {summary && (
        <div className="stat-grid">
          <div className="stat-card income">
            <div className="stat-label">Sudah Dibayar</div>
            <div className="stat-value text-success">{rupiah(summary.paid_amount)}</div>
            <div className="text-muted" style={{ fontSize: 12 }}>{summary.paid_count} tagihan lunas</div>
          </div>
          <div className="stat-card expense">
            <div className="stat-label">Belum Dibayar</div>
            <div className="stat-value text-danger">{rupiah(summary.unpaid_amount)}</div>
            <div className="text-muted" style={{ fontSize: 12 }}>{summary.unpaid_count} tagihan menunggak</div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Buat Tagihan Bulanan</div>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <input className="form-control" style={{ maxWidth: 180 }} type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
          <button className="btn btn-primary" onClick={generate}>Generate Tagihan</button>
          {msg && <span className="text-muted">{msg}</span>}
        </div>
        <p className="text-muted" style={{ fontSize: 12, marginTop: 10 }}>
          Tagihan dibuat otomatis untuk semua pelanggan aktif berdasarkan harga paketnya. Tagihan yang sudah ada tidak akan diduplikasi.
        </p>
      </div>

      <div className="card">
        <div className="toolbar">
          <button className={"btn btn-sm " + (filter === "all" ? "btn-primary" : "btn-ghost")} onClick={() => setFilter("all")}>Semua</button>
          <button className={"btn btn-sm " + (filter === "unpaid" ? "btn-danger" : "btn-ghost")} onClick={() => setFilter("unpaid")}>Belum Bayar</button>
          <button className={"btn btn-sm " + (filter === "paid" ? "btn-success" : "btn-ghost")} onClick={() => setFilter("paid")}>Lunas</button>
        </div>

        {loading ? <div className="loading">Memuat...</div> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pelanggan</th>
                  <th>Periode</th>
                  <th style={{ textAlign: "right" }}>Jumlah</th>
                  <th>Jatuh Tempo</th>
                  <th>Status</th>
                  <th>Tgl Bayar</th>
                  <th style={{ textAlign: "center" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7}><div className="empty"><div className="empty-icon">🧾</div>Belum ada tagihan. Klik "Generate Tagihan" di atas.</div></td></tr>
                ) : filtered.map((i) => (
                  <tr key={i.id}>
                    <td style={{ fontWeight: 600 }}>{i.customer_name}</td>
                    <td>{i.period}</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{rupiah(i.amount)}</td>
                    <td>{formatDate(i.due_date)}</td>
                    <td>
                      <span className={"badge " + (i.status === "paid" ? "badge-success" : "badge-danger")}>
                        {i.status === "paid" ? "Lunas" : "Belum Bayar"}
                      </span>
                    </td>
                    <td>{i.paid_date ? formatDate(i.paid_date) : "-"}</td>
                    <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                      {i.status !== "paid" && <button className="btn btn-success btn-sm" onClick={() => pay(i.id)}>Bayar</button>}
                      <button className="btn-icon danger" onClick={() => remove(i.id)}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
