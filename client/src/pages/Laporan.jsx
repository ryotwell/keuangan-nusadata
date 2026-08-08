import { useEffect, useState } from "react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";
import { api, rupiah } from "../api";

const COLORS_IN = ["#16a34a", "#22c55e", "#4ade80", "#86efac"];
const COLORS_OUT = ["#dc2626", "#ef4444", "#f87171", "#fca5a5", "#fecaca", "#b91c1c"];

export default function Laporan() {
  const [pl, setPl] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const qs = [];
    if (from) qs.push(`from=${from}`);
    if (to) qs.push(`to=${to}`);
    const q = qs.length ? "?" + qs.join("&") : "";
    Promise.all([api.get("/reports/profit-loss" + q), api.get("/reports/monthly")])
      .then(([plData, mo]) => {
        setPl(plData);
        setMonthly(mo.map((m) => ({ ...m, label: formatMonth(m.month) })));
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const exportCSV = () => {
    if (!pl) return;
    const rows = [["LAPORAN KEUANGAN - PT NUSA DATA KONEKSI USAHA"], [], ["PEMASUKAN"], ["Kategori", "Jumlah"]];
    pl.income.forEach((r) => rows.push([r.category || "Tanpa Kategori", r.total]));
    rows.push(["Total Pemasukan", pl.total_income], [], ["PENGELUARAN"], ["Kategori", "Jumlah"]);
    pl.expense.forEach((r) => rows.push([r.category || "Tanpa Kategori", r.total]));
    rows.push(["Total Pengeluaran", pl.total_expense], [], ["LABA BERSIH", pl.net_profit]);

    const csv = rows.map((r) => r.join(";")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-keuangan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !pl) return <div className="loading">Memuat laporan...</div>;

  const incomeData = pl.income.map((r) => ({ name: r.category || "Lainnya", value: r.total }));
  const expenseData = pl.expense.map((r) => ({ name: r.category || "Lainnya", value: r.total }));

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Laporan Keuangan</h2>
          <p>Laba rugi & arus kas PT Nusa Data Koneksi Usaha</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-ghost" onClick={() => window.print()}>🖨️ Cetak</button>
          <button className="btn btn-primary" onClick={exportCSV}>⬇️ Ekspor CSV</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <label>Dari:</label>
          <input className="form-control" style={{ maxWidth: 170 }} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <label>Sampai:</label>
          <input className="form-control" style={{ maxWidth: 170 }} type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <button className="btn btn-primary btn-sm" onClick={load}>Terapkan</button>
          <button className="btn btn-ghost btn-sm" onClick={() => { setFrom(""); setTo(""); setTimeout(load, 0); }}>Reset</button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card income">
          <div className="stat-label">Total Pemasukan</div>
          <div className="stat-value text-success">{rupiah(pl.total_income)}</div>
        </div>
        <div className="stat-card expense">
          <div className="stat-label">Total Pengeluaran</div>
          <div className="stat-value text-danger">{rupiah(pl.total_expense)}</div>
        </div>
        <div className="stat-card balance">
          <div className="stat-label">Laba Bersih</div>
          <div className="stat-value" style={{ color: pl.net_profit >= 0 ? "var(--success)" : "var(--danger)" }}>
            {rupiah(pl.net_profit)}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Rincian Pemasukan per Kategori</div>
          {incomeData.length === 0 ? <div className="empty">Tidak ada data</div> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={incomeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                  {incomeData.map((_, i) => <Cell key={i} fill={COLORS_IN[i % COLORS_IN.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => rupiah(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <div className="card-title">Rincian Pengeluaran per Kategori</div>
          {expenseData.length === 0 ? <div className="empty">Tidak ada data</div> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={expenseData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                  {expenseData.map((_, i) => <Cell key={i} fill={COLORS_OUT[i % COLORS_OUT.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => rupiah(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-title">Arus Kas Bulanan</div>
        {monthly.length === 0 ? <div className="empty">Belum ada data</div> : (
          <ResponsiveContainer width="100%" height={300}>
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

      <div className="grid-2" style={{ marginTop: 20 }}>
        <div className="card">
          <div className="card-title">Tabel Pemasukan</div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Kategori</th><th style={{ textAlign: "right" }}>Jumlah</th></tr></thead>
              <tbody>
                {pl.income.map((r, i) => (
                  <tr key={i}><td>{r.category || "Lainnya"}</td><td style={{ textAlign: "right" }} className="text-success">{rupiah(r.total)}</td></tr>
                ))}
                <tr style={{ fontWeight: 700 }}><td>TOTAL</td><td style={{ textAlign: "right" }} className="text-success">{rupiah(pl.total_income)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Tabel Pengeluaran</div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Kategori</th><th style={{ textAlign: "right" }}>Jumlah</th></tr></thead>
              <tbody>
                {pl.expense.map((r, i) => (
                  <tr key={i}><td>{r.category || "Lainnya"}</td><td style={{ textAlign: "right" }} className="text-danger">{rupiah(r.total)}</td></tr>
                ))}
                <tr style={{ fontWeight: 700 }}><td>TOTAL</td><td style={{ textAlign: "right" }} className="text-danger">{rupiah(pl.total_expense)}</td></tr>
              </tbody>
            </table>
          </div>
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
