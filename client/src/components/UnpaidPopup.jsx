import { useEffect, useState } from "react";
import { api, rupiah } from "../api";
import Modal from "./Modal";

/**
 * Popup otomatis: muncul setelah admin login jika ada pelanggan yang
 * BELUM BAYAR. Tagihan dikelompokkan per pelanggan beserta total tunggakan.
 * Ditandai lewat-tempo bila due_date sudah lewat hari ini.
 */
export default function UnpaidPopup() {
  const [groups, setGroups] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Hanya tampil sekali per sesi browser
    if (sessionStorage.getItem("nusadata_unpaid_seen")) return;

    api.get("/invoices?status=unpaid")
      .then((invoices) => {
        if (!invoices || invoices.length === 0) return;

        const today = new Date().toISOString().slice(0, 10);
        const byCustomer = new Map();
        for (const inv of invoices) {
          const key = inv.customer_id;
          if (!byCustomer.has(key)) {
            byCustomer.set(key, {
              customer_id: key,
              customer_name: inv.customer_name,
              customer_phone: inv.customer_phone,
              total: 0,
              count: 0,
              overdue: false,
              periods: []
            });
          }
          const g = byCustomer.get(key);
          g.total += inv.amount;
          g.count += 1;
          g.periods.push(inv.period);
          if (inv.due_date && inv.due_date < today) g.overdue = true;
        }

        // Yang menunggak (lewat tempo) tampil paling atas, lalu nominal terbesar
        const list = [...byCustomer.values()].sort(
          (a, b) => (b.overdue - a.overdue) || (b.total - a.total)
        );
        setGroups(list);
        setOpen(true);
      })
      .catch(() => { /* diamkan; jangan ganggu dashboard */ });
  }, []);

  const close = () => {
    sessionStorage.setItem("nusadata_unpaid_seen", "1");
    setOpen(false);
  };

  if (!open || groups.length === 0) return null;

  const grandTotal = groups.reduce((s, g) => s + g.total, 0);
  const overdueCount = groups.filter((g) => g.overdue).length;

  return (
    <Modal
      title="⚠️ Pelanggan Belum Bayar"
      onClose={close}
      footer={<button className="btn btn-primary" onClick={close}>Mengerti</button>}
    >
      <p className="text-muted" style={{ marginBottom: 14 }}>
        Ada <strong>{groups.length}</strong> pelanggan dengan tagihan belum lunas
        {overdueCount > 0 && <> — <span className="text-danger"><strong>{overdueCount}</strong> sudah lewat jatuh tempo</span></>}.
        Total tunggakan <strong>{rupiah(grandTotal)}</strong>.
      </p>

      <div className="table-wrap" style={{ maxHeight: 320, overflowY: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Pelanggan</th>
              <th style={{ textAlign: "center" }}>Tagihan</th>
              <th style={{ textAlign: "right" }}>Total</th>
              <th style={{ textAlign: "center" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.customer_id}>
                <td style={{ fontWeight: 600 }}>
                  {g.customer_name}
                  {g.customer_phone && (
                    <div className="text-muted" style={{ fontSize: 11, fontWeight: 400 }}>{g.customer_phone}</div>
                  )}
                </td>
                <td style={{ textAlign: "center" }}>{g.count}×</td>
                <td style={{ textAlign: "right", fontWeight: 600 }} className="text-danger">{rupiah(g.total)}</td>
                <td style={{ textAlign: "center" }}>
                  <span className={"badge " + (g.overdue ? "badge-danger" : "badge-warning")}>
                    {g.overdue ? "Lewat Tempo" : "Belum Bayar"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
