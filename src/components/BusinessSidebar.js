import { useState, useRef, useEffect } from "react";
import "./BusinessSidebar.css";

/**
 * Module definitions with submenu items
 */
const modules = [
  {
    key: "pengaturan",
    icon: "⚙️",
    label: "Pengaturan",
    accent: "#f97316",
    items: [
      { name: "Preferensi", icon: "⚙️", bg: "#fff3e0", border: "#f97316" },
      { name: "Penomoran", icon: "🔢", bg: "#fff3e0", border: "#f97316" },
      { name: "Desain Cetakan", icon: "🖨️", bg: "#fff3e0", border: "#f97316" },
      { name: "Akses Grup", icon: "👥", bg: "#fff3e0", border: "#f97316" },
    ]
  },
  {
    key: "perusahaan",
    icon: "🏢",
    label: "Perusahaan",
    accent: "#3b82f6",
    items: [
      { name: "Pajak", icon: "📄", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Syarat Pembayaran", icon: "💳", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Pengiriman", icon: "🚚", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "FOB", icon: "📦", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Gaji/Tunjangan", icon: "💰", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Karyawan", icon: "👤", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Transaksi Berulang", icon: "🔄", bg: "#dcfce7", border: "#22c55e" },
      { name: "Proses Akhir Bulan", icon: "📅", bg: "#dcfce7", border: "#22c55e" },
      { name: "Kontak", icon: "📇", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Transaksi Favorit", icon: "⭐", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Kalender", icon: "📆", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Log Aktifitas", icon: "📋", bg: "#f3e8ff", border: "#a855f7" },
    ]
  },
  {
    key: "buku-besar",
    icon: "📒",
    label: "Buku Besar",
    accent: "#8b5cf6",
    items: [
      { name: "Akun Perkiraan", icon: "📊", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Pencatatan Beban", icon: "📝", bg: "#dcfce7", border: "#22c55e" },
      { name: "Pencatatan Gaji", icon: "💵", bg: "#dcfce7", border: "#22c55e" },
      { name: "Jurnal Umum", icon: "📓", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Monitor Anggaran", icon: "📈", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Transfer Anggaran", icon: "🔀", bg: "#dcfce7", border: "#22c55e" },
      { name: "Anggaran", icon: "💹", bg: "#fff3e0", border: "#f97316" },
      { name: "Histori Akun", icon: "🔍", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Log Aktifitas Jurnal", icon: "📋", bg: "#f3e8ff", border: "#a855f7" },
    ]
  },
  {
    key: "kas-bank",
    icon: "🏦",
    label: "Kas & Bank",
    accent: "#10b981",
    items: [
      { name: "Pembayaran", icon: "💸", bg: "#dcfce7", border: "#22c55e" },
      { name: "Penerimaan", icon: "💰", bg: "#dcfce7", border: "#22c55e" },
      { name: "Transfer Bank", icon: "🏧", bg: "#dcfce7", border: "#22c55e" },
      { name: "SmartLink e-Banking", icon: "🖥️", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Rekening Koran", icon: "📑", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Histori Bank", icon: "🏛️", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Rekonsiliasi Bank", icon: "✅", bg: "#f3e8ff", border: "#a855f7" },
      { name: "SmartLink Virtual Account", icon: "💻", bg: "#f3e8ff", border: "#a855f7" },
      { name: "SmartLink e-Payment", icon: "📱", bg: "#f3e8ff", border: "#a855f7" },
    ]
  },
  {
    key: "penjualan",
    icon: "🛒",
    label: "Penjualan",
    accent: "#f59e0b",
    items: [
      { name: "Penawaran Penjualan", icon: "📋", bg: "#dcfce7", border: "#22c55e" },
      { name: "Pesanan Penjualan", icon: "📝", bg: "#dcfce7", border: "#22c55e" },
      { name: "Pengiriman Pesanan", icon: "🚚", bg: "#dcfce7", border: "#22c55e" },
      { name: "Uang Muka Penjualan", icon: "💵", bg: "#dcfce7", border: "#22c55e" },
      { name: "Faktur Penjualan", icon: "🧾", bg: "#dcfce7", border: "#22c55e" },
      { name: "Penerimaan Penjualan", icon: "💰", bg: "#dcfce7", border: "#22c55e" },
      { name: "Retur Penjualan", icon: "↩️", bg: "#dcfce7", border: "#22c55e" },
      { name: "Kategori Pelanggan", icon: "👥", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Kategori Penjualan", icon: "🏷️", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Pelanggan", icon: "👤", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Penyesuaian Harga/Diskon", icon: "💲", bg: "#fff3e0", border: "#f97316" },
      { name: "Komisi Penjual", icon: "🤝", bg: "#fff3e0", border: "#f97316" },
      { name: "Target Penjualan", icon: "🎯", bg: "#dcfce7", border: "#22c55e" },
      { name: "SmartLink e-Commerce", icon: "🛍️", bg: "#dcfce7", border: "#22c55e" },
      { name: "Check In", icon: "📍", bg: "#f3e8ff", border: "#a855f7" },
    ]
  },
  {
    key: "pembelian",
    icon: "📦",
    label: "Pembelian",
    accent: "#06b6d4",
    items: [
      { name: "Pesanan Pembelian", icon: "📋", bg: "#dcfce7", border: "#22c55e" },
      { name: "Penerimaan Barang", icon: "📦", bg: "#dcfce7", border: "#22c55e" },
      { name: "Uang Muka Pembelian", icon: "💵", bg: "#dcfce7", border: "#22c55e" },
      { name: "Faktur Pembelian", icon: "🧾", bg: "#dcfce7", border: "#22c55e" },
      { name: "Pembayaran Pembelian", icon: "💸", bg: "#dcfce7", border: "#22c55e" },
      { name: "Retur Pembelian", icon: "↩️", bg: "#dcfce7", border: "#22c55e" },
      { name: "Harga Pemasok", icon: "📊", bg: "#fff3e0", border: "#f97316" },
      { name: "Kategori Pemasok", icon: "👥", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Pemasok", icon: "👤", bg: "#dcfce7", border: "#22c55e" },
      { name: "Perintah Pembayaran", icon: "📑", bg: "#dcfce7", border: "#22c55e" },
      { name: "Transfer Pemasok", icon: "🔀", bg: "#f3e8ff", border: "#a855f7" },
    ]
  },
  {
    key: "persediaan",
    icon: "🗃️",
    label: "Persediaan",
    accent: "#6366f1",
    items: [
      { name: "Permintaan Barang", icon: "📝", bg: "#dcfce7", border: "#22c55e" },
      { name: "Pemindahan Barang", icon: "🔄", bg: "#dcfce7", border: "#22c55e" },
      { name: "Penyesuaian Persediaan", icon: "📊", bg: "#dcfce7", border: "#22c55e" },
      { name: "Pekerjaan Pesanan", icon: "🔧", bg: "#dcfce7", border: "#22c55e" },
      { name: "Penambahan Bahan Baku", icon: "📦", bg: "#dcfce7", border: "#22c55e" },
      { name: "Penyelesaian Pesanan", icon: "✅", bg: "#dcfce7", border: "#22c55e" },
      { name: "Perintah Stok Opname", icon: "📋", bg: "#dcfce7", border: "#22c55e" },
      { name: "Hasil Stok Opname", icon: "📊", bg: "#dcfce7", border: "#22c55e" },
      { name: "Barang & Jasa", icon: "🔍", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Gudang", icon: "🏭", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Satuan Barang", icon: "📏", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Kategori Barang", icon: "🏷️", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Merek Barang", icon: "🔖", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Pemenuhan Pesanan", icon: "📦", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Barang per Gudang", icon: "🏭", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Barang Stok Minimum", icon: "⚠️", bg: "#f3e8ff", border: "#a855f7" },
    ]
  },
  {
    key: "aset-tetap",
    icon: "🏗️",
    label: "Aset Tetap",
    accent: "#ec4899",
    items: [
      { name: "Aset Tetap", icon: "🏗️", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Kategori Aset", icon: "📂", bg: "#e0f2fe", border: "#3b82f6" },
      { name: "Kategori Aset Tetap Pajak", icon: "📄", bg: "#dcfce7", border: "#22c55e" },
      { name: "Perubahan Aset Tetap", icon: "🔄", bg: "#dcfce7", border: "#22c55e" },
      { name: "Disposisi Aset Tetap", icon: "🗑️", bg: "#dcfce7", border: "#22c55e" },
      { name: "Pindah Aset", icon: "➡️", bg: "#dcfce7", border: "#22c55e" },
      { name: "Aset per Lokasi", icon: "📍", bg: "#f3e8ff", border: "#a855f7" },
    ]
  },
  {
    key: "smartlink-tax",
    icon: "📋",
    label: "SmartLink Tax",
    accent: "#a855f7",
    items: [
      { name: "e-Faktur Legacy", icon: "📄", bg: "#f3e8ff", border: "#a855f7" },
      { name: "e-Faktur CTAS", icon: "📋", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Email Faktur Pajak", icon: "📧", bg: "#f3e8ff", border: "#a855f7" },
    ]
  },
  {
    key: "daftar-laporan",
    icon: "📊",
    label: "Daftar Laporan",
    accent: "#14b8a6",
    items: [
      { name: "Daftar Laporan", icon: "📊", bg: "#f3e8ff", border: "#a855f7" },
      { name: "SPT PPN / PPNBM", icon: "📑", bg: "#f3e8ff", border: "#a855f7" },
      { name: "Analisa AI", icon: "🤖", bg: "#f3e8ff", border: "#a855f7" },
    ]
  },
];

export default function BusinessSidebar({ onItemClick }) {
  const [activeKey, setActiveKey] = useState(null);
  const [hoveredKey, setHoveredKey] = useState(null);
  const sidebarRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setActiveKey(null);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleIconClick = (key) => {
    setActiveKey(activeKey === key ? null : key);
  };

  const activeModule = modules.find((m) => m.key === activeKey);

  return (
    <div className="flyout-sidebar-wrapper" ref={sidebarRef}>
      {/* ICON BAR */}
      <aside className="flyout-icon-bar">
        {modules.map((m) => (
          <div
            key={m.key}
            className={`flyout-icon-item ${activeKey === m.key ? "active" : ""}`}
            onClick={() => handleIconClick(m.key)}
            onMouseEnter={() => setHoveredKey(m.key)}
            onMouseLeave={() => setHoveredKey(null)}
            style={{
              "--accent": m.accent,
              borderLeftColor: activeKey === m.key ? m.accent : "transparent"
            }}
          >
            <span className="flyout-icon">{m.icon}</span>
          </div>
        ))}
      </aside>

      {/* ✅ TOOLTIP — render via portal-style fixed positioning */}
      {hoveredKey && (() => {
        const idx = modules.findIndex((m) => m.key === hoveredKey);
        const mod = modules[idx];
        if (!mod) return null;

        // Hitung posisi Y berdasarkan index ikon
        // Setiap ikon tingginya ~46px (padding 13px * 2 + icon), mulai dari 6px padding top
        const topOffset = 6 + (idx * 46) + 23; // 23 = setengah tinggi ikon

        return (
          <div
            className="flyout-tooltip-fixed"
            style={{ top: topOffset }}
          >
            {mod.label}
          </div>
        );
      })()}

      {/* FLYOUT PANEL */}
      {activeModule && (
        <div className="flyout-panel" key={activeModule.key}>
          <h3 className="flyout-panel-title">{activeModule.label}</h3>
          <div
            className="flyout-panel-divider"
            style={{ background: `linear-gradient(90deg, ${activeModule.accent}, transparent)` }}
          />

          <div className="flyout-panel-grid">
            {activeModule.items.map((item, idx) => (
              <div
                key={idx}
                className="flyout-panel-item"
                style={{
                  backgroundColor: item.bg,
                  borderColor: item.border
                }}
                onClick={() => {
                  const itemKey = item.name.toLowerCase().replace(/[\s\/&]+/g, "-");
                  if (onItemClick) {
                    onItemClick(item.name, itemKey);
                  }
                  setActiveKey(null);
                }}
              >
                <span className="flyout-item-icon">{item.icon}</span>
                <span className="flyout-item-label">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export { modules };
