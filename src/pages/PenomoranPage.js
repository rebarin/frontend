import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./PenomoranPage.css";

function getBusinessId() {
  try { const s = localStorage.getItem("activeBusiness"); if (s) return JSON.parse(s).id; } catch {} return null;
}

const TIPE_TRANSAKSI = [
  "Aset Tetap", "Barang & Jasa", "Bukti Potong PPh Ps.15", "Bukti Potong PPh Ps.21",
  "Bukti Potong PPh Ps.4(2)", "Bukti Potong PPh23", "Check-in", "Disposisi Aset Tetap",
  "Draf Transaksi", "Faktur Pembelian", "Faktur Penjualan", "Harga Pemasok",
  "Hasil Stok Opname", "Jurnal Umum", "Karyawan", "Nomor Bukti Kas/Bank",
  "Pekerjaan Pesanan", "Pelanggan", "Pemasok", "Pemindahan Barang",
  "Penambahan Bahan Baku", "Penawaran Penjualan", "Pencatatan Beban", "Pencatatan Gaji",
  "Penerimaan Barang", "Pengiriman Pesanan", "Pengisian Nomor Seri",
  "Penyelesaian Pesanan", "Penyesuaian Harga/Diskon", "Penyesuaian Persediaan",
  "Perintah Pembayaran", "Perintah Stok Opname", "Permintaan Barang",
  "Perubahan Aset Tetap", "Pesanan Pembelian", "Pesanan Penjualan",
  "Pindah Aset", "Retur Pembelian", "Retur Penjualan",
  "SPT PPN/PPNBM", "Transfer Anggaran", "Transfer Bank",
  "Uang Muka Pembelian", "Uang Muka Penjualan"
];

const TIPE_PENOMORAN = ["Tidak Reset", "Reset setiap hari", "Reset setiap bulan", "Reset setiap tahun"];
const KOMPONEN_OPTIONS = ["Tahun", "Tahun [Singkat]", "Bulan", "Bulan [Romawi]", "Hari", "Counter", "Teks Pemisah"];

const KOMPONEN_MAP = {
  "Tahun": "[YEAR]",
  "Tahun [Singkat]": "[YY]",
  "Bulan": "[MONTH]",
  "Bulan [Romawi]": "[MONTH_ROMAN]",
  "Hari": "[DAY]",
  "Counter": "[COUNTER]",
};

function generatePreview(komponen, digitCounter) {
  const now = new Date();
  const y = now.getFullYear();
  const yy = String(y).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const romanMonths = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];
  const counter = "0".repeat(Math.max(0, (digitCounter || 5) - 1)) + "1";

  let result = "";
  for (const k of komponen) {
    if (k.type === "Tahun") result += y;
    else if (k.type === "Tahun [Singkat]") result += yy;
    else if (k.type === "Bulan") result += m;
    else if (k.type === "Bulan [Romawi]") result += romanMonths[now.getMonth()];
    else if (k.type === "Hari") result += d;
    else if (k.type === "Counter") result += counter;
    else if (k.type === "Teks Pemisah") result += (k.value || "");
  }
  return result || "-";
}

function getWarnings(komponen, tipePenomoran) {
  const warns = [];
  const types = komponen.map(k => k.type);
  const hasCounter = types.includes("Counter");
  const hasYear = types.includes("Tahun") || types.includes("Tahun [Singkat]");
  const hasMonth = types.includes("Bulan") || types.includes("Bulan [Romawi]");

  if (tipePenomoran === "Reset setiap bulan" && (!hasYear || !hasMonth)) {
    warns.push("Tambahkan komponen [Tahun] dan [Bulan] untuk menghindari nomor bentrok saat Reset Bulanan terjadi.");
  }
  if (tipePenomoran === "Reset setiap tahun" && !hasYear) {
    warns.push("Tambahkan komponen [Tahun] untuk menghindari nomor bentrok saat Reset Tahunan terjadi.");
  }
  if (!hasCounter) {
    warns.push("Tambahkan komponen [Counter] agar nomor berurut maju.");
  }
  return warns;
}

/* ============ MAIN PAGE ============ */
export default function PenomoranPage() {
  const [activeSubTab, setActiveSubTab] = useState("list");
  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleAdd = () => { setEditData(null); setFormOpen(true); setActiveSubTab("form"); };
  const handleEdit = (item) => { setEditData(item); setFormOpen(true); setActiveSubTab("form"); };
  const handleCloseForm = () => { setEditData(null); setFormOpen(false); setActiveSubTab("list"); };
  const handleSaved = () => { setEditData(null); setFormOpen(false); setActiveSubTab("list"); setRefreshKey(k => k + 1); };

  return (
    <div className="pnm-page">
      <div className="pnm-subtab-bar">
        <button className={`pnm-subtab ${activeSubTab === "list" ? "active" : ""}`} onClick={() => setActiveSubTab("list")}>Penomoran</button>
        {formOpen && (
          <button className={`pnm-subtab ${activeSubTab === "form" ? "active-form" : ""}`} onClick={() => setActiveSubTab("form")}>
            {editData ? (editData.nama || editData.tipe_transaksi || "Edit Data") : "Data Baru"}
            <span className="pnm-subtab-close" onClick={e => { e.stopPropagation(); handleCloseForm(); }}>✕</span>
          </button>
        )}
      </div>
      <div style={{ display: activeSubTab === "list" ? "block" : "none", flex: 1 }}>
        <PenomoranList onAdd={handleAdd} onEdit={handleEdit} refreshKey={refreshKey} />
      </div>
      {formOpen && (
        <div style={{ display: activeSubTab === "form" ? "flex" : "none", flex: 1, flexDirection: "column" }}>
          <PenomoranForm key={editData?.id || "new"} data={editData} onSaved={handleSaved} onDelete={handleCloseForm} />
        </div>
      )}
    </div>
  );
}

/* ============ LIST ============ */
function PenomoranList({ onAdd, onEdit, refreshKey }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const businessId = getBusinessId();

  const loadData = useCallback(async () => {
    if (!businessId) return;
    try {
      setLoading(true);
      const res = await api.get(`/penomoran?business_id=${businessId}`);
      setItems(res.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [businessId]);

  useEffect(() => { loadData(); }, [loadData, refreshKey]);

  const handleDelete = async (item) => {
    const r = await Swal.fire({ title: "Hapus?", text: `Hapus penomoran "${item.nama}"?`, icon: "warning", showCancelButton: true, confirmButtonColor: "#e53e3e", confirmButtonText: "Hapus", cancelButtonText: "Batal" });
    if (!r.isConfirmed) return;
    try { await api.delete(`/penomoran/${item.id}`); loadData(); } catch {}
  };

  const filtered = items.filter(i => i.nama.toLowerCase().includes(search.toLowerCase()) || i.tipe_transaksi.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="pnm-list">
      <div className="pnm-toolbar">
        <div className="pnm-toolbar-left">
          <button className="pnm-btn-add" onClick={onAdd}>＋</button>
          <button className="pnm-btn-refresh" onClick={loadData}>⟳</button>
        </div>
        <div className="pnm-toolbar-right">
          <div className="pnm-search-wrapper">
            <input type="text" placeholder="Cari..." value={search} onChange={e => setSearch(e.target.value)} className="pnm-search-input" />
            <span className="pnm-search-icon">🔍</span>
          </div>
          <span className="pnm-count">{filtered.length}</span>
        </div>
      </div>
      <table className="pnm-tbl">
        <thead><tr><th style={{ width: 30 }}>⇅</th><th>Nama</th><th>Tipe Transaksi</th><th>Tipe Penomoran</th><th style={{ width: 80 }}>Aksi</th></tr></thead>
        <tbody>
          {loading ? <tr><td colSpan="5" className="pnm-tbl-empty">Memuat...</td></tr>
          : filtered.length === 0 ? <tr><td colSpan="5" className="pnm-tbl-empty">Belum ada data</td></tr>
          : filtered.map((item, idx) => (
            <tr key={item.id} onDoubleClick={() => onEdit(item)}>
              <td className="pnm-tbl-num">{idx + 1}</td>
              <td>{item.nama}</td>
              <td>{item.tipe_transaksi}</td>
              <td>{item.tipe_penomoran}</td>
              <td><div className="pnm-actions"><button className="pnm-btn-edit" onClick={() => onEdit(item)}>✏️</button><button className="pnm-btn-delete" onClick={() => handleDelete(item)}>🗑️</button></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ============ FORM (Penomoran + Daftar Pengguna + Counter per Periode) ============ */
function PenomoranForm({ data: initialData, onSaved, onDelete }) {
  const isEdit = !!initialData?.id;
  const [activeTab, setActiveTab] = useState("penomoran");
  const [form, setForm] = useState({
    nama: "", tipe_transaksi: "Aset Tetap", tipe_penomoran: "Reset setiap bulan",
    jumlah_digit_counter: 5, komponen: [], akses_semua_pengguna: true
  });
  const [counters, setCounters] = useState([]);
  const [selectedKomponen, setSelectedKomponen] = useState("Tahun");
  const [teksPemisahValue, setTeksPemisahValue] = useState("");
  const [saving, setSaving] = useState(false);
  const businessId = getBusinessId();

  useEffect(() => {
    if (initialData?.id) {
      api.get(`/penomoran/${initialData.id}`).then(res => {
        const { counters: c, ...rest } = res.data;
        setForm(prev => ({ ...prev, ...rest }));
        setCounters(c || []);
      }).catch(() => {});
    }
  }, [initialData?.id]);

  const u = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const addKomponen = () => {
    if (selectedKomponen === "Teks Pemisah") {
      if (!teksPemisahValue.trim()) return;
      setForm(p => ({ ...p, komponen: [...p.komponen, { type: "Teks Pemisah", value: teksPemisahValue.trim() }] }));
      setTeksPemisahValue("");
    } else {
      setForm(p => ({ ...p, komponen: [...p.komponen, { type: selectedKomponen }] }));
    }
  };

  const removeKomponen = (index) => {
    setForm(p => ({ ...p, komponen: p.komponen.filter((_, i) => i !== index) }));
  };

  const handleSave = async () => {
    if (!form.nama.trim()) { Swal.fire("Validasi", "Nama wajib diisi", "warning"); return; }
    if (!businessId) return;
    try {
      setSaving(true);
      const payload = { ...form, business_id: businessId };
      if (initialData?.id) await api.put(`/penomoran/${initialData.id}`, payload);
      else await api.post("/penomoran", payload);
      Swal.fire({ title: "Tersimpan!", icon: "success", timer: 1500, showConfirmButton: false });
      onSaved();
    } catch (err) { Swal.fire("Gagal", err.response?.data?.message || "Gagal menyimpan", "error"); }
    finally { setSaving(false); }
  };

  const handleDeletePenomoran = async () => {
    if (!initialData?.id) return;
    const r = await Swal.fire({ title: "Hapus Penomoran?", text: `Yakin ingin menghapus "${form.nama}"?`, icon: "warning", showCancelButton: true, confirmButtonColor: "#e53e3e", confirmButtonText: "Ya, Hapus", cancelButtonText: "Batal" });
    if (!r.isConfirmed) return;
    try {
      await api.delete(`/penomoran/${initialData.id}`);
      Swal.fire({ title: "Terhapus!", icon: "success", timer: 1500, showConfirmButton: false });
      onDelete();
    } catch (err) { Swal.fire("Gagal", err.response?.data?.message || "Gagal menghapus", "error"); }
  };

  const preview = generatePreview(form.komponen, form.jumlah_digit_counter);
  const warnings = getWarnings(form.komponen, form.tipe_penomoran);

  // Build tabs — Counter per Periode hanya muncul saat edit
  const tabs = [
    { key: "penomoran", label: "Penomoran" },
    { key: "pengguna", label: "Daftar Pengguna" },
  ];
  if (isEdit) {
    tabs.push({ key: "counter", label: "Counter per Periode" });
  }

  return (
    <div className="pnm-form">
      {/* Form tabs */}
      <div className="pnm-form-tabs">
        {tabs.map(t => <button key={t.key} className={`pnm-form-tab ${activeTab === t.key ? "active" : ""}`} onClick={() => setActiveTab(t.key)}>{t.label}</button>)}
      </div>

      <div className="pnm-form-body">
        {/* ===== TAB PENOMORAN ===== */}
        {activeTab === "penomoran" && (
          <div className="pnm-form-content">
            <div className="pnm-fr">
              <label className="pnm-fl">Nama <span className="pnm-req">*</span></label>
              <div className="pnm-fv"><input value={form.nama} onChange={e => u("nama", e.target.value)} /></div>
            </div>
            <div className="pnm-fr">
              <label className="pnm-fl">Tipe Transaksi</label>
              <div className="pnm-fv">
                <select value={form.tipe_transaksi} onChange={e => u("tipe_transaksi", e.target.value)}>
                  {TIPE_TRANSAKSI.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="pnm-fr">
              <label className="pnm-fl">Tipe Penomoran</label>
              <div className="pnm-fv">
                <select value={form.tipe_penomoran} onChange={e => u("tipe_penomoran", e.target.value)}>
                  {TIPE_PENOMORAN.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="pnm-fr">
              <label className="pnm-fl">Jumlah Digit Counter <span className="pnm-req">*</span></label>
              <div className="pnm-fv">
                <input type="number" value={form.jumlah_digit_counter} onChange={e => u("jumlah_digit_counter", parseInt(e.target.value) || 1)} style={{ width: 80 }} min={1} max={10} />
              </div>
            </div>
            <div className="pnm-fr">
              <label className="pnm-fl">Komponen Penomoran</label>
              <div className="pnm-fv">
                <div className="pnm-komponen-row">
                  <select value={selectedKomponen} onChange={e => setSelectedKomponen(e.target.value)}>
                    {KOMPONEN_OPTIONS.map(k => <option key={k} value={k}>{k}</option>)}
                  </select>
                  {selectedKomponen === "Teks Pemisah" && (
                    <div className="pnm-teks-input-wrapper">
                      <input value={teksPemisahValue} onChange={e => setTeksPemisahValue(e.target.value)} placeholder="" className="pnm-teks-input" />
                      <button className="pnm-teks-clear" onClick={() => setTeksPemisahValue("")}>✕</button>
                    </div>
                  )}
                  <button className="pnm-btn-add-komponen" onClick={addKomponen}>＋</button>
                </div>
                {form.komponen.length > 0 && (
                  <div className="pnm-komponen-tags">
                    {form.komponen.map((k, i) => {
                      const label = k.type === "Teks Pemisah" ? k.value : (KOMPONEN_MAP[k.type] || k.type);
                      return (
                        <span key={i} className="pnm-tag">
                          {label}
                          <button className="pnm-tag-remove" onClick={() => removeKomponen(i)}>✕</button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <div className="pnm-fr">
              <label className="pnm-fl">Contoh hasil penomoran</label>
              <div className="pnm-fv">
                <div className="pnm-preview">{preview}</div>
                {warnings.length > 0 && (
                  <div className="pnm-warnings">
                    <ul>
                      {warnings.map((w, i) => <li key={i}>{w}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== TAB DAFTAR PENGGUNA ===== */}
        {activeTab === "pengguna" && (
          <div className="pnm-form-content">
            <h3 className="pnm-section-title">Akses Pengguna</h3>
            <label className="pnm-check-item">
              <input type="checkbox" checked={form.akses_semua_pengguna} onChange={e => u("akses_semua_pengguna", e.target.checked)} />
              <span>Semua Pengguna</span>
            </label>
          </div>
        )}

        {/* ===== TAB COUNTER PER PERIODE (hanya edit) ===== */}
        {activeTab === "counter" && isEdit && (
          <div className="pnm-form-content">
            <table className="pnm-counter-tbl">
              <thead>
                <tr>
                  <th>Periode</th>
                  <th>Counter Saat ini</th>
                </tr>
              </thead>
              <tbody>
                {counters.length === 0 ? (
                  <tr><td colSpan="2" className="pnm-tbl-empty">Belum ada data</td></tr>
                ) : (
                  counters.map((c) => (
                    <tr key={c.id}>
                      <td>{c.periode}</td>
                      <td>{c.counter_saat_ini}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="pnm-counter-note">
              <p>Dengan mengubah "Counter saat ini", nomor transaksi yang dibuat pada periode tersebut akan diset dengan referensi counter selanjutnya</p>
            </div>
          </div>
        )}
      </div>

      {/* Right sidebar buttons */}
      <div className="pnm-form-sidebar-right">
        <button className="pnm-btn-save" onClick={handleSave} disabled={saving} title="Simpan">{saving ? "..." : "💾"}</button>
        {isEdit && (
          <>
            <button className="pnm-btn-more" title="Opsi lainnya">💬 ▾</button>
            <button className="pnm-btn-delete-side" onClick={handleDeletePenomoran} title="Hapus">🗑️</button>
          </>
        )}
      </div>
    </div>
  );
}
