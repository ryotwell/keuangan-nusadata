import { useCustomerAuth } from "../../context/CustomerAuthContext";
import { rupiah, formatDate } from "../../api";

export default function PortalProfile() {
  const { customer } = useCustomerAuth();

  const statusBadge = (s) => {
    if (s === "active") return <span className="badge badge-success">Aktif</span>;
    if (s === "isolir") return <span className="badge badge-danger">🔒 Isolir</span>;
    return <span className="badge badge-muted">Nonaktif</span>;
  };

  return (
    <div className="portal-page">
      <div className="portal-greeting">
        <h2>Profil Saya</h2>
        <p className="text-muted">Data langganan Anda</p>
      </div>

      <div className="card portal-section">
        <div className="card-title">Data Pelanggan</div>
        <div className="profile-row"><span className="profile-label">Nama</span><span className="profile-value">{customer?.name}</span></div>
        <div className="profile-row"><span className="profile-label">No. HP</span><span className="profile-value">{customer?.phone || "-"}</span></div>
        <div className="profile-row"><span className="profile-label">Alamat</span><span className="profile-value">{customer?.address || "-"}</span></div>
        <div className="profile-row"><span className="profile-label">Bergabung</span><span className="profile-value">{formatDate(customer?.join_date)}</span></div>
        <div className="profile-row"><span className="profile-label">Status Koneksi</span><span className="profile-value">{statusBadge(customer?.status)}</span></div>
      </div>

      <div className="card portal-section">
        <div className="card-title">Paket Internet</div>
        {customer?.package_name ? (
          <>
            <div className="profile-row"><span className="profile-label">Paket</span><span className="profile-value"><span className="badge badge-info">{customer.package_name}</span></span></div>
            <div className="profile-row"><span className="profile-label">Kecepatan</span><span className="profile-value">{customer.speed_mbps} Mbps</span></div>
            <div className="profile-row"><span className="profile-label">Tarif / bulan</span><span className="profile-value">{rupiah(customer.package_price)}</span></div>
          </>
        ) : (
          <p className="text-muted">Belum ada paket terpasang. Hubungi admin.</p>
        )}
      </div>
    </div>
  );
}
