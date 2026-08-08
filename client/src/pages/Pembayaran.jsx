import { useCallback, useEffect, useState } from "react";
import Modal from "../components/Modal";
import { api, rupiah, formatDate } from "../api";

const methodLabel = {
  transfer: "Transfer Bank",
  ewallet: "E-Wallet",
  qris: "QRIS",
  cash: "Tunai"
};

export default function Pembayaran() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("pending");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/payments?status=${filter}`)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [filter]);
  useEffect(load, [load]);

  const confirm = async (p) => {
    if (!window.confirm(`Konfirmasi pembayaran ${rupiah(p.amount)} dari ${p.customer_name}?\nTagihan akan ditandai lunas & isolir otomatis dibuka.`)) return;
    setBusy(p.id);
    try {
      const res = await api.post(`/payments/${p.id}/confirm`, {});
      if (res.isolation?.reactivated > 0) {
        alert(`Pembayaran dikonfirmasi. ${res.isolation.reactivated} pelanggan diaktifkan kembali dari isolir.`);
      }
      load();
    } catch (err) {
      alert(err.message || "Gagal konfirmasi");
    } finally {
      setBusy(null);
    }
  };

  const doReject = async () => {
    setBusy(rejectTarget.id);
    try {
      await api.post(`/payments/${rejectTarget.id}/reject`, { reason: rejectReason.trim() });
      setRejectTarget(null); setRejectReason("");
      load();
    } catch (err) {
      alert(err.message || "Gagal menolak");
    } finally {
      setBusy(null);
    }
  };

  const statusBadge = (s) => {
    if (s === "pending") return <span className="badge badge-warning">Menunggu</span>;
    if (s === "confirmed") return <span className="badge badge-success">Dikonfirmasi</span>;
    if (s === "rejected") return <span className="badge badge-danger">Ditolak</span>;
    return <span className="badge badge-muted">{s}</span>;
  };

  const pendingCount = items.filter((p) => p.status === "pending").length;

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Konfirmasi Pembayaran</h2>
          <p>Verifikasi pembayaran yang diajukan pelanggan lewat portal</p>
        </div>
      </div>

      {filter === "pending" && pendingCount > 0 && (
        <div className="card" style={{ marginBottom: 16, borderLeft: "4px solid var(--warning)", background: "#fffbeb" }}>
          <strong style={{ color: "var(--warning)" }}>⏳ {pendingCount} pembayaran menunggu konfirmasi</strong>
          <span className="text-muted"> — verifikasi agar tagihan lunas & pelanggan aktif kembali.</span>
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <button className={"btn btn-sm " + (filter === "pending" ? "btn-primary" : "btn-ghost")} onClick={() => setFilter("pending")}>Menunggu</button>
          <button className={"btn btn-sm " + (filter === "confirmed" ? "btn-success" : "btn-ghost")} onClick={() => setFilter("confirmed")}>Dikonfirmasi</button>
          <button className={"btn btn-sm " + (filter === "rejected" ? "btn-danger" : "btn-ghost")} onClick={() => setFilter("rejected")}>Ditolak</button>
          <button className={"btn btn-sm " + (filter === "all" ? "btn-primary" : "btn-ghost")} onClick={() => setFilter("all")}>Semua</button>
          <div className="spacer" />
          <span className="text-muted">{items.length} data</span>
        </div>

        {loading ? <div className="loading">Memuat...</div> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Pelanggan</th>
                  <th>Periode</th>
                  <th>Metode</th>
                  <th>Pengirim / Ref</th>
                  <th style={{ textAlign: "right" }}>Jumlah</th>
                  <th>Status</th>
                  <th style={{ textAlign: "center" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr><td colSpan={8}><div className="empty"><div className="empty-icon">💳</div>Tidak ada data</div></td></tr>
                ) : items.map((p) => (
                  <tr key={p.id}>
                    <td className="text-muted" style={{ whiteSpace: "nowrap" }}>{formatDate(p.created_at)}</td>
                    <td style={{ fontWeight: 600 }}>
                      {p.customer_name}
                      {p.customer_status === "isolir" && <span className="badge badge-danger" style={{ marginLeft: 6 }}>🔒</span>}
                      <div className="text-muted" style={{ fontSize: 12, fontWeight: 400 }}>{p.customer_phone || "-"}</div>
                    </td>
                    <td>{p.period}</td>
                    <td>{methodLabel[p.method] || p.method}</td>
                    <td>
                      <div>{p.sender_name || "-"}</div>
                      {p.reference && <div className="text-muted" style={{ fontSize: 12 }}>{p.reference}</div>}
                      {p.note && <div className="text-muted" style={{ fontSize: 12, fontStyle: "italic" }}>{p.note}</div>}
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{rupiah(p.amount)}</td>
                    <td>
                      {statusBadge(p.status)}
                      {p.status === "rejected" && p.reject_reason && (
                        <div className="text-muted" style={{ fontSize: 11 }}>{p.reject_reason}</div>
                      )}
                    </td>
                    <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                      {p.status === "pending" ? (
                        <>
                          <button className="btn btn-sm btn-success" disabled={busy === p.id} onClick={() => confirm(p)}>✓ Konfirmasi</button>
                          <button className="btn btn-sm btn-ghost" disabled={busy === p.id} onClick={() => setRejectTarget(p)} style={{ marginLeft: 6 }}>Tolak</button>
                        </>
                      ) : (
                        <span className="text-muted" style={{ fontSize: 12 }}>{p.reviewed_at ? formatDate(p.reviewed_at) : "-"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {rejectTarget && (
        <Modal
          title="Tolak Pembayaran"
          onClose={() => { setRejectTarget(null); setRejectReason(""); }}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => { setRejectTarget(null); setRejectReason(""); }}>Batal</button>
              <button className="btn btn-danger" onClick={doReject} disabled={busy === rejectTarget.id}>Tolak Pembayaran</button>
            </>
          }
        >
          <p style={{ marginBottom: 12 }}>
            Tolak pembayaran <b>{rupiah(rejectTarget.amount)}</b> dari <b>{rejectTarget.customer_name}</b> (tagihan {rejectTarget.period})?
          </p>
          <div className="form-group">
            <label>Alasan penolakan</label>
            <input className="form-control" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)}
              placeholder="mis. dana tidak masuk / bukti tidak valid" autoFocus />
          </div>
        </Modal>
      )}
    </>
  );
}
