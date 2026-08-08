import { useEffect, useState } from "react";
import Modal from "./Modal";
import { customerApi, rupiah } from "../api";

// Form konfirmasi pembayaran untuk satu tagihan.
// Setelah submit, status pembayaran jadi "menunggu konfirmasi" admin.
export default function PayModal({ invoice, onClose, onDone }) {
  const [info, setInfo] = useState(null);
  const [method, setMethod] = useState("transfer");
  const [senderName, setSenderName] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    customerApi.get("/portal/payment-info")
      .then((d) => {
        setInfo(d);
        if (d.methods?.[0]) setMethod(d.methods[0].key);
      })
      .catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await customerApi.post(`/portal/invoices/${invoice.id}/pay`, {
        method,
        sender_name: senderName.trim(),
        reference: reference.trim(),
        note: note.trim()
      });
      onDone?.();
    } catch (err) {
      setError(err.message || "Gagal mengirim konfirmasi pembayaran");
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`Bayar Tagihan ${invoice.period}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={saving}>Batal</button>
          <button className="btn btn-success" onClick={submit} disabled={saving}>
            {saving ? "Mengirim..." : "Kirim Konfirmasi"}
          </button>
        </>
      }
    >
      <div className="pay-amount">
        <span>Jumlah tagihan</span>
        <strong>{rupiah(invoice.amount)}</strong>
      </div>

      {info?.accounts?.length > 0 && (
        <div className="pay-accounts">
          <div className="pay-accounts-title">Tujuan Pembayaran</div>
          {info.accounts.map((a, i) => (
            <div className="pay-account" key={i}>
              <span className="badge badge-info">{a.bank}</span>
              <span className="pay-account-num">{a.number}</span>
              <span className="text-muted">a.n. {a.holder}</span>
            </div>
          ))}
          {info.note && <p className="text-muted pay-note">{info.note}</p>}
        </div>
      )}

      {error && <div className="login-error">{error}</div>}

      <form onSubmit={submit}>
        <div className="form-group">
          <label>Metode Pembayaran</label>
          <select className="form-control" value={method} onChange={(e) => setMethod(e.target.value)}>
            {(info?.methods || [{ key: "transfer", label: "Transfer Bank" }]).map((m) => (
              <option key={m.key} value={m.key}>{m.label}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Nama Pengirim</label>
          <input className="form-control" value={senderName} onChange={(e) => setSenderName(e.target.value)}
            placeholder="Nama di rekening pengirim" />
        </div>
        <div className="form-group">
          <label>No. Referensi / Bukti <span className="text-muted">(opsional)</span></label>
          <input className="form-control" value={reference} onChange={(e) => setReference(e.target.value)}
            placeholder="mis. no. transaksi mobile banking" />
        </div>
        <div className="form-group">
          <label>Catatan <span className="text-muted">(opsional)</span></label>
          <input className="form-control" value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="Keterangan tambahan" />
        </div>
        <p className="text-muted" style={{ fontSize: 12 }}>
          ℹ️ Setelah dikirim, pembayaran akan berstatus <b>menunggu konfirmasi</b>. Akses internet aktif kembali otomatis setelah admin memverifikasi.
        </p>
      </form>
    </Modal>
  );
}
