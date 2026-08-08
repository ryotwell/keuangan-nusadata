import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { api, rupiah } from "../api";

// Fix ikon marker default Leaflet (path aset saat bundling)
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});

// Ikon warna berdasarkan status
function coloredIcon(color) {
  return L.divIcon({
    className: "",
    html: `<div style="background:${color};width:18px;height:18px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4)"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 18],
    popupAnchor: [0, -18]
  });
}

export default function Peta() {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.post("/customers/check-isolation", {}).catch(() => {})
      .finally(() => {
        api.get("/customers").then(setCustomers).finally(() => setLoading(false));
      });
  }, []);

  useEffect(() => {
    if (loading || mapInstance.current || !mapRef.current) return;

    const withCoords = customers.filter((c) => c.lat != null && c.lng != null);
    const center = withCoords.length
      ? [withCoords[0].lat, withCoords[0].lng]
      : [-6.2088, 106.8456]; // default Jakarta

    const map = L.map(mapRef.current).setView(center, 14);
    mapInstance.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
      maxZoom: 19
    }).addTo(map);

    const bounds = [];
    withCoords.forEach((c) => {
      const color = c.status === "active" ? "#16a34a" : c.status === "isolir" ? "#dc2626" : "#94a3b8";
      const statusLabel = c.status === "active" ? "Aktif" : c.status === "isolir" ? "🔒 Isolir (menunggak)" : "Nonaktif";
      const marker = L.marker([c.lat, c.lng], { icon: coloredIcon(color) }).addTo(map);
      marker.bindPopup(`
        <div style="font-family:sans-serif;min-width:180px">
          <strong style="font-size:14px">${c.name}</strong><br/>
          <span style="color:#64748b">${c.address || "-"}</span><br/>
          <span style="color:#64748b">📞 ${c.phone || "-"}</span><br/>
          <div style="margin-top:6px">
            📶 <strong>${c.package_name || "Belum ada paket"}</strong><br/>
            ${c.package_price ? "💰 " + rupiah(c.package_price) + "/bln" : ""}
          </div>
          <div style="margin-top:6px;color:${color};font-weight:600">
            ● ${statusLabel}
          </div>
        </div>
      `);
      bounds.push([c.lat, c.lng]);
    });

    if (bounds.length > 1) map.fitBounds(bounds, { padding: [50, 50] });

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, [loading, customers]);

  const withCoords = customers.filter((c) => c.lat != null && c.lng != null);
  const withoutCoords = customers.filter((c) => c.lat == null || c.lng == null);

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Peta Pelanggan</h2>
          <p>Sebaran lokasi pelanggan WiFi</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center" }}>
          <span><span className="legend-dot" style={{ background: "#16a34a" }} /> Pelanggan Aktif</span>
          <span><span className="legend-dot" style={{ background: "#dc2626" }} /> Isolir (menunggak)</span>
          <span><span className="legend-dot" style={{ background: "#94a3b8" }} /> Nonaktif</span>
          <div style={{ flex: 1 }} />
          <span className="text-muted">
            {withCoords.length} pelanggan terpetakan
            {withoutCoords.length > 0 && ` · ${withoutCoords.length} belum ada koordinat`}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="loading">Memuat peta...</div>
      ) : (
        <div className="map-container" ref={mapRef} />
      )}

      {withoutCoords.length > 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="card-title">Pelanggan Tanpa Koordinat</div>
          <p className="text-muted" style={{ fontSize: 13, marginBottom: 8 }}>
            Tambahkan latitude & longitude di halaman Pelanggan agar muncul di peta.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {withoutCoords.map((c) => (
              <span key={c.id} className="badge badge-warning">{c.name}</span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
