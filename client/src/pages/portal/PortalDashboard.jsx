import { useCallback, useEffect, useState } from "react";
import { customerApi, rupiah, formatDate } from "../../api";
import { useCustomerAuth } from "../../context/CustomerAuthContext";
import PayModal from "../../components/PayModal";

export default function PortalDashboard() {
  const { customer } = useCustomerAuth();
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payTarget, setPayTarget] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      customerApi.get("/portal/invoices"),
      customerApi.get("/portal/payments")
    ])
      .then(([inv, pay]) => { setInvoices(inv); setPayments(pay); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const unpaid = invoices.filter((i) => i.status !== "paid");
  const paid = invoices.filter((i) => i.status === "paid");
  const totalUnpaid = unpaid.reduce((s, i) => s + i.amount, 0);

  const paymentStatusBadge = (s) => {
    if (s === "pending") return <span className="badge badge-warning">Menunggu Konfirmasi</span>;
    if (s === "confirmed") return <span className="badge badge-success">Dikonfirmasi</span>;
    if (s === "rejected") return <span className="badge badge-danger">Ditolak</span>;
    return <span className="badge badge-muted">{s}</span>;
  };

  return (
    <div className="portal-page">
      <div className="portal-greeting">
        <h2>Halo, {customer?.name} 👋</h2>
        <p className="text-muted">Berikut ringkasan tagihan Anda</p>
      </div>

      <div className="portal-summary">
        <div className={"portal-summary-card " + (totalUnpaid > 0 ? "danger" : "success")}>
          <span className="portal-summary-label">Total Belum Dibayar</span>
          <span className="portal-summary-value">{rupiah(totalUnpaid)}</span>
          <span className="text-muted" style={{ fontSize: 12 }}>{unpaid.length} tagihan</span>
        </div>
      </div>

      {loading ? (
        <div className="loading">Memuat...</div>
      ) : (
        <>
          <div className="card portal-section">
            <div className="card-title">Tagihan Belum Dibayar</div>
            {unpaid.length === 0 ? (
              <div className="empty"><div className="empty-icon">✅</div>Semua tagihan sudah lunas. Terima kasih!</div>
            ) : (
              <div className="portal-bill-list">
                {unpaid.map((inv) => (
                  <div className="portal-bill" key={inv.id}>
                    <div>
                      <div className="portal-bill-period">Tagihan {inv.period}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        Jatuh tempo {formatDate(inv.due_date)}
                        {inv.overdue && <span className="badge badge-danger" style={{ marginLeft: 6 }}>Lewat Tempo</span>}
                      </div>
                    </div>
                    <div className="portal-bill-right">
                      <div className="portal-bill-amount">{rupiah(inv.amount)}</div>
                      {inv.has_pending ? (
                        <span className="badge badge-warning">Menunggu Konfirmasi</span>
                      ) : (
                        <button className="btn btn-success btn-sm" onClick={() => setPayTarget(inv)}>Bayar</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card portal-section">
            <div className="card-title">Riwayat Pembayaran</div>
            {payments.length === 0 ? (
              <div className="empty"><div className="empty-icon">🧾</div>Belum ada pembayaran</div>
            ) : (
              <div className="portal-history">
                {payments.map((p) => (
                  <div className="portal-history-item" key={p.id}>
                    <div>
                      <div style={{ fontWeight: 600 }}>Tagihan {p.period}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        {formatDate(p.created_at)} · {p.method}
                        {p.status === "rejected" && p.reject_reason && ` · ${p.reject_reason}`}
                      </div>
                    </div>
                    <div className="portal-history-right">
                      <div style={{ fontWeight: 600 }}>{rupiah(p.amount)}</div>
                      {paymentStatusBadge(p.status)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {paid.length > 0 && (
            <div className="card portal-section">
              <div className="card-title">Tagihan Lunas</div>
              <div className="portal-bill-list">
                {paid.map((inv) => (
                  <div className="portal-bill" key={inv.id}>
                    <div>
                      <div className="portal-bill-period">Tagihan {inv.period}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>Dibayar {formatDate(inv.paid_date)}</div>
                    </div>
                    <div className="portal-bill-right">
                      <div className="portal-bill-amount">{rupiah(inv.amount)}</div>
                      <span className="badge badge-success">Lunas</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {payTarget && (
        <PayModal
          invoice={payTarget}
          onClose={() => setPayTarget(null)}
          onDone={() => { setPayTarget(null); load(); }}
        />
      )}
    </div>
  );
}
