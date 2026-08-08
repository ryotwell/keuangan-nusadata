import { useCallback, useEffect, useState } from "react";
import { customerApi, rupiah, formatDate } from "../api";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import PayModal from "./PayModal";

// Gerbang isolir: bila status pelanggan "isolir", tampilkan popup yang
// mengharuskan pembayaran dulu sebelum bisa mengakses aplikasi.
export default function IsolirGate({ children }) {
  const { customer, logout, refresh } = useCustomerAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payTarget, setPayTarget] = useState(null);
  const [checking, setChecking] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");

  const isolir = customer?.status === "isolir";

  const load = useCallback(() => {
    setLoading(true);
    customerApi.get("/portal/invoices")
      .then((data) => setInvoices(data.filter((i) => i.status !== "paid")))
      .catch(() => setInvoices([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (isolir) {
      load();
      customerApi.get("/portal/payment-info")
        .then((d) => setWhatsapp(d.whatsapp || ""))
        .catch(() => {});
    } else {
      setLoading(false);
    }
  }, [isolir, load]);

  // Tidak isolir -> tampilkan aplikasi seperti biasa
  if (!isolir) return children;

  const pending = invoices.filter((i) => i.has_pending);
  const payable = invoices.filter((i) => !i.has_pending);
  const totalDue = invoices.reduce((s, i) => s + i.amount, 0);
  const allPending = invoices.length > 0 && payable.length === 0;

  // Link WhatsApp ke admin dengan pesan otomatis (nama + total tunggakan)
  const waMessage = `Halo Admin SATAK, saya *${customer?.name || ""}* (No. HP ${customer?.phone || "-"}). ` +
    `Layanan saya terisolir dengan total tunggakan ${rupiah(totalDue)}. Mohon bantuannya untuk pembayaran/konfirmasi. Terima kasih.`;
  const waLink = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(waMessage)}` : null;

  const recheck = async () => {
    setChecking(true);
    const c = await refresh();       // status mungkin sudah aktif kembali
    if (c?.status === "isolir") load();
    setChecking(false);
  };

  return (
    <div className="isolir-gate">
      <div className="isolir-card">
        <div className="isolir-icon">🔒</div>
        <h2>Layanan Terisolir</h2>
        <p className="isolir-sub">
          Akses internet Anda dinonaktifkan sementara karena ada tagihan tertunggak.
          Silakan lakukan pembayaran untuk mengaktifkan kembali.
        </p>

        {loading ? (
          <div className="loading">Memuat tagihan...</div>
        ) : (
          <>
            <div className="isolir-total">
              <span>Total Tunggakan</span>
              <strong className="text-danger">{rupiah(totalDue)}</strong>
            </div>

            <div className="isolir-list">
              {invoices.map((inv) => (
                <div className="isolir-item" key={inv.id}>
                  <div>
                    <div className="isolir-item-period">Tagihan {inv.period}</div>
                    <div className="text-muted" style={{ fontSize: 12 }}>
                      Jatuh tempo {formatDate(inv.due_date)}
                      {inv.overdue && <span className="badge badge-danger" style={{ marginLeft: 6 }}>Lewat Tempo</span>}
                    </div>
                  </div>
                  <div className="isolir-item-right">
                    <div className="isolir-item-amount">{rupiah(inv.amount)}</div>
                    {inv.has_pending ? (
                      <span className="badge badge-warning">Menunggu Konfirmasi</span>
                    ) : (
                      <button className="btn btn-success btn-sm" onClick={() => setPayTarget(inv)}>Bayar</button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {allPending && (
              <div className="isolir-waiting">
                ⏳ Pembayaran Anda sedang diverifikasi admin. Layanan akan aktif kembali otomatis setelah dikonfirmasi.
              </div>
            )}

            {pending.length > 0 && !allPending && (
              <p className="text-muted" style={{ fontSize: 12, textAlign: "center" }}>
                {pending.length} pembayaran menunggu konfirmasi.
              </p>
            )}
          </>
        )}

        <div className="isolir-actions">
          <button className="btn btn-ghost" onClick={logout}>Keluar</button>
          <button className="btn btn-primary" onClick={recheck} disabled={checking}>
            {checking ? "Memeriksa..." : "Perbarui Status"}
          </button>
        </div>

        {waLink && (
          <a className="isolir-wa" href={waLink} target="_blank" rel="noopener noreferrer">
            <span className="isolir-wa-icon">💬</span>
            Hubungi Admin via WhatsApp
          </a>
        )}
      </div>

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
