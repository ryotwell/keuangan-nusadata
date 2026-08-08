import db from "./db.js";

/**
 * Mesin Auto-Isolir
 *
 * Aturan:
 * - Pelanggan yang punya minimal 1 tagihan BELUM BAYAR dan sudah LEWAT jatuh tempo
 *   -> status otomatis diubah menjadi 'isolir' (akses internet diputus).
 * - Pelanggan berstatus 'isolir' yang sudah TIDAK punya tagihan menunggak (lewat tempo)
 *   -> status otomatis dikembalikan menjadi 'active' (akses disambung lagi).
 * - Pelanggan 'inactive' (dinonaktifkan manual) tidak diproses.
 *
 * Catatan: aplikasi ini mencatat STATUS isolir sebagai acuan. Pemutusan koneksi
 * fisik dilakukan lewat integrasi router (MikroTik/RADIUS) atau manual oleh teknisi.
 */
export function runIsolationCheck() {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD (server localtime UTC-based)

  // Pelanggan dengan tagihan menunggak yang sudah lewat jatuh tempo
  const overdueRows = db.prepare(`
    SELECT DISTINCT c.id
    FROM customers c
    JOIN invoices i ON i.customer_id = c.id
    WHERE i.status = 'unpaid'
      AND i.due_date IS NOT NULL
      AND i.due_date < ?
      AND c.status != 'inactive'
  `).all(today);
  const overdueIds = new Set(overdueRows.map((r) => r.id));

  const isolate = db.prepare("UPDATE customers SET status = 'isolir' WHERE id = ? AND status = 'active'");
  const reactivate = db.prepare("UPDATE customers SET status = 'active' WHERE id = ? AND status = 'isolir'");

  let isolated = 0;
  let reactivated = 0;

  const tx = db.transaction(() => {
    // Isolir yang menunggak
    for (const id of overdueIds) {
      const res = isolate.run(id);
      if (res.changes > 0) isolated++;
    }

    // Reaktivasi pelanggan isolir yang sudah tidak menunggak
    const isolatedCustomers = db.prepare("SELECT id FROM customers WHERE status = 'isolir'").all();
    for (const cust of isolatedCustomers) {
      if (!overdueIds.has(cust.id)) {
        const res = reactivate.run(cust.id);
        if (res.changes > 0) reactivated++;
      }
    }
  });
  tx();

  return { isolated, reactivated, overdue_total: overdueIds.size, checked_at: new Date().toISOString() };
}
