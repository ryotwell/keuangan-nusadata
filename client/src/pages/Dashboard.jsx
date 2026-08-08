import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  LineChart, Line
} from "recharts";
import { api, rupiah } from "../api";
import logo from "../assets/satak_logo.jpeg";

export default function Dashboard() {
  const [overview, setOverview] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/reports/overview"),
      api.get("/reports/monthly"),
      api.get("/transactions")
    ])
      .then(([ov, mo, tr]) => {
        setOverview(ov);
        setMonthly(mo.map((m) => ({ ...m, label: formatMonth(m.month) })));
        setRecent(tr.slice(0, 6));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Memuat data...</div>;

  return (
    <>
      <div className="page-header">
        <div className="page-header-brand">
          <img src={logo} alt="Logo SATAK" className="dashboard-logo" />
          <div>
            <h2>Dashboard</h2>
            <p>Ringkasan keuangan PT Nusa Data Koneksi</p>
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card income">
          <div className="stat-label">Total Pemasukan</div>
          <div className="stat-value text-success">{rupiah(overview.total_income)}</div>
          <div className="stat-icon">💰</div>
        </div>
        <div className="stat-card expense">
          <div className="stat-label">Total Pengeluaran</div>
          <div className="stat-value text-danger">{rupiah(overview.total_expense)}</div>
          <div className="stat-icon">💸</div>
        </div>
        <div className="stat-card balance">
          <div className="stat-label">Saldo Kas</div>
          <div className="stat-value" style={{ color: overview.balance >= 0 ? "var(--primary)" : "var(--danger)" }}>
            {rupiah(overview.balance)}
          </div>
          <div className="stat-icon">🏦</div>
        </div>
        <div className="stat-card info">
          <div className="stat-label">Pelanggan Aktif</div>
          <div className="stat-value">{overview.active_customers}</div>
          <div className="stat-icon">👥</div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card" style={{ borderLeft: "4px solid var(--warning)" }}>
          <div className="stat-label">Tagihan Belum Dibayar</div>
          <div className="stat-value text-danger">{rupiah(overview.unpaid_amount)}</div>
          <div className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>{overview.unpaid_count} tagihan</div>
        </div>
        <div className="stat-card" style={{ borderLeft: "4px solid var(--danger)" }}>
          <div className="stat-label">Pelanggan Isolir</div>
          <div className="stat-value text-danger">{overview.isolated_customers ?? 0}</div>
          <div className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>diputus karena menunggak</div>
          <div className="stat-icon">🔒</div>
        </div>
        <div className="stat-card" style={{ borderLeft: "4px solid #7c3aed" }}>
          <div className="stat-label">Nilai Aset</div>
          <div className="stat-value" style={{ color: "#7c3aed" }}>{rupiah(overview.asset_value)}</div>
          <div className="stat-icon">📦</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 4 }}>
        <div className="card">
          <div className="card-title">Pemasukan vs Pengeluaran (per Bulan)</div>
          {monthly.length === 0 ? (
            <div className="empty">Belum ada data transaksi</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" fontSize={12} />
                <YAxis fontSize={11} tickFormatter={(v) => (v / 1000000) + "jt"} />
                <Tooltip formatter={(v) => rupiah(v)} />
                <Legend />
                <Bar dataKey="income" name="Pemasukan" fill="#16a34a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Pengeluaran" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <div className="card-title">Tren Laba Bersih</div>
          {monthly.length === 0 ? (
            <div className="empty">Belum ada data transaksi</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" fontSize={12} />
                <YAxis fontSize={11} tickFormatter={(v) => (v / 1000000) + "jt"} />
                <Tooltip formatter={(v) => rupiah(v)} />
                <Line type="monotone" dataKey="profit" name="Laba Bersih" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-title">Transaksi Terbaru</div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Kategori</th>
                <th>Keterangan</th>
                <th>Jenis</th>
                <th style={{ textAlign: "right" }}>Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr><td colSpan={5} className="text-muted" style={{ textAlign: "center" }}>Belum ada transaksi</td></tr>
              ) : recent.map((t) => (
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function formatMonth(ym) {
  const [y, m] = ym.split("-");
  const names = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"];
  return `${names[parseInt(m) - 1]} ${y}`;
}
