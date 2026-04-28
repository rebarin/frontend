import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./PelangganPage.css";

function getBusinessId() {
  try { const s = localStorage.getItem("activeBusiness"); if (s) return JSON.parse(s).id; } catch {} return null;
}

const EMPTY_FORM = {
  nama: "", id_pelanggan_auto: true, id_pelanggan_prefix: "Pelanggan", id_pelanggan_value: "",
  kategori: "", no_telp_bisnis: "", handphone: "", no_whatsapp: "", email: "", faximili: "", website: "",
  alamat_penagihan_jalan: "", alamat_penagihan_kota: "", alamat_penagihan_kpos: "", alamat_penagihan_provinsi: "", alamat_penagihan_negara: "Indonesia",
  pengiriman_sama_penagihan: true, pengiriman_jalan: "", pengiriman_kota: "", pengiriman_kpos: "", pengiriman_provinsi: "", pengiriman_negara: "Indonesia",
  kategori_harga: "Umum", kategori_diskon: "", syarat_pembayaran: "", default_penjual: "", default_diskon_persen: "", default_deskripsi: "", konsinyasi: false,
  akun_piutang: "", akun_uang_muka: "", akun_penjualan: "", akun_diskon_barang: "", akun_beban_pokok: "", akun_retur_penjualan: "", akun_diskon_penjualan: "",
  pajak_termasuk: false, tipe_id_pajak: "NIK", nomor_wajib_pajak: "", nama_wajib_pajak: "", id_tku: "", kode_negara: "", tipe_transaksi: "Digunggung",
  pajak_sama_penagihan: true, pajak_jalan: "", pajak_kota: "", pajak_kpos: "", pajak_provinsi: "", pajak_negara: "",
  pembatasan_per_pelanggan: true, pembatasan_umur_faktur: false, pembatasan_umur_hari: "", pembatasan_total_piutang: false, pembatasan_total_nilai: "",
  tergabung_pelanggan_induk: false, gudang_default: "", catatan: "",
  kontak: [], alamat_pengiriman_list: [], saldo_piutang: []
};

/* ========================================
   HELPER COMPONENTS — defined at module level
======================================== */

function FR({ label, children, required }) {
  return (
    <div className="plg-fr">
      <label className="plg-fl">{label}{required && <span className="plg-req">*</span>}</label>
      <div className="plg-fv">{children}</div>
    </div>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="plg-search-field">
      <input value={value || ""} onChange={e => onChange(e.target.value)} placeholder={placeholder || "Cari/Pilih..."} />
      <span className="plg-sf-icon">🔍</span>
    </div>
  );
}

/* ========================================
   MAIN PAGE
======================================== */

export default function PelangganPage() {
  const [activeSubTab, setActiveSubTab] = useState("list");
  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleAdd = () => { setEditData(null); setFormOpen(true); setActiveSubTab("form"); };
  const handleEdit = (item) => { setEditData(item); setFormOpen(true); setActiveSubTab("form"); };
  const handleCloseForm = () => { setEditData(null); setFormOpen(false); setActiveSubTab("list"); };
  const handleSaved = () => { setEditData(null); setFormOpen(false); setActiveSubTab("list"); setRefreshKey(k => k + 1); };

  return (
    <div className="plg-page">
      <div className="plg-subtab-bar">
        <button className={`plg-subtab ${activeSubTab === "list" ? "active" : ""}`} onClick={() => setActiveSubTab("list")}>Pelanggan</button>
        {formOpen && (
          <button className={`plg-subtab ${activeSubTab === "form" ? "active-form" : ""}`} onClick={() => setActiveSubTab("form")}>
            {editData ? "Edit Data" : "Data Baru"}
            <span className="plg-subtab-close" onClick={(e) => { e.stopPropagation(); handleCloseForm(); }}>✕</span>
          </button>
        )}
      </div>
      <div style={{ display: activeSubTab === "list" ? "block" : "none", flex: 1 }}>
        <ListView onAdd={handleAdd} onEdit={handleEdit} refreshKey={refreshKey} />
      </div>
      {formOpen && (
        <div style={{ display: activeSubTab === "form" ? "flex" : "none", flex: 1, flexDirection: "column" }}>
          <FormView key={editData?.id || "new"} data={editData} onSaved={handleSaved} />
        </div>
      )}
    </div>
  );
}

/* ========== LIST VIEW ========== */
function ListView({ onAdd, onEdit, refreshKey }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [filterKategori, setFilterKategori] = useState("Semua");
  const businessId = getBusinessId();

  const loadData = useCallback(async () => {
    if (!businessId) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({ business_id: businessId });
      if (filterStatus !== "Semua") params.append("status", filterStatus.toLowerCase());
      if (filterKategori !== "Semua") params.append("kategori", filterKategori);
      const res = await api.get(`/pelanggan?${params}`);
      setItems(res.data || []);
    } catch (err) { console.error("LOAD PELANGGAN ERROR:", err); }
    finally { setLoading(false); }
  }, [businessId, filterStatus, filterKategori]);

  useEffect(() => { loadData(); }, [loadData, refreshKey]);

  const handleDelete = async (item) => {
    const r = await Swal.fire({ title: "Hapus Pelanggan?", text: `Yakin ingin menghapus "${item.nama}"?`, icon: "warning", showCancelButton: true, confirmButtonColor: "#e53e3e", confirmButtonText: "Ya, Hapus", cancelButtonText: "Batal" });
    if (!r.isConfirmed) return;
    try { await api.delete(`/pelanggan/${item.id}`); Swal.fire({ title: "Terhapus!", icon: "success", timer: 1500, showConfirmButton: false }); loadData(); }
    catch (err) { Swal.fire("Gagal", err.response?.data?.message || "Gagal menghapus", "error"); }
  };

  const filtered = items.filter(i => i.nama.toLowerCase().includes(search.toLowerCase()) || (i.id_pelanggan_value || "").toLowerCase().includes(search.toLowerCase()));
  const formatCurrency = (v) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(v || 0);

  return (
    <div className="plg-list">
      <div className="plg-filter-bar">
        <div className="plg-filter-group">
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="plg-filter-select">
            <option>Semua</option><option>Aktif</option><option>Nonaktif</option>
          </select>
          <select value={filterKategori} onChange={e => setFilterKategori(e.target.value)} className="plg-filter-select">
            <option>Semua</option>
          </select>
          <button className="plg-filter-btn">🔽</button>
        </div>
      </div>
      <div className="plg-toolbar">
        <div className="plg-toolbar-left">
          <button className="plg-btn-add" onClick={onAdd}>＋</button>
          <button className="plg-btn-refresh" onClick={loadData}>⟳</button>
        </div>
        <div className="plg-toolbar-right">
          <button className="plg-toolbar-icon">⬇</button>
          <button className="plg-toolbar-icon">⬆</button>
          <button className="plg-toolbar-icon">🖨</button>
          <button className="plg-toolbar-icon">⚙</button>
          <div className="plg-search-wrapper">
            <input type="text" placeholder="Cari..." value={search} onChange={e => setSearch(e.target.value)} className="plg-search-input" />
            <span className="plg-search-icon">🔍</span>
          </div>
          <span className="plg-count">{filtered.length}</span>
        </div>
      </div>
      <table className="plg-tbl">
        <thead>
          <tr>
            <th style={{ width: 30 }}>⇅</th>
            <th>Nama</th>
            <th>ID Pelanggan</th>
            <th>Kontak Utama</th>
            <th style={{ textAlign: "right" }}>Saldo</th>
            <th style={{ width: 80 }}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {loading ? <tr><td colSpan="6" className="plg-tbl-empty">Memuat data...</td></tr>
          : filtered.length === 0 ? <tr><td colSpan="6" className="plg-tbl-empty">Belum ada data</td></tr>
          : filtered.map((item, idx) => (
            <tr key={item.id} onDoubleClick={() => onEdit(item)}>
              <td className="plg-tbl-num">{idx + 1}</td>
              <td>{item.nama}</td>
              <td>{item.id_pelanggan_value || "-"}</td>
              <td>{item.kontak_utama || "-"}</td>
              <td style={{ textAlign: "right" }}>{formatCurrency(item.saldo)}</td>
              <td>
                <div className="plg-actions">
                  <button className="plg-btn-edit" onClick={() => onEdit(item)}>✏️</button>
                  <button className="plg-btn-delete" onClick={() => handleDelete(item)}>🗑️</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ========== FORM VIEW (7 tabs) ========== */
function FormView({ data: initialData, onSaved }) {
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [activeTab, setActiveTab] = useState("umum");
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [nextIdPreview, setNextIdPreview] = useState("");
  const [hasConfig, setHasConfig] = useState(false);
  const businessId = getBusinessId();

  useEffect(() => {
    if (initialData?.id) {
      api.get(`/pelanggan/${initialData.id}`).then(res => { setForm({ ...EMPTY_FORM, ...res.data }); setLoaded(true); }).catch(() => setLoaded(true));
    } else {
      setForm({ ...EMPTY_FORM });
      setLoaded(true);
      // Fetch next ID preview from penomoran
      if (businessId) {
        api.get(`/pelanggan/next-id?business_id=${businessId}`).then(res => {
          setNextIdPreview(res.data.preview || "");
          setHasConfig(res.data.has_config || false);
        }).catch(() => {});
      }
    }
  }, [initialData?.id, businessId]);

  const u = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const handleSave = async () => {
    if (!form.nama.trim()) { Swal.fire("Validasi", "Nama pelanggan wajib diisi", "warning"); return; }
    if (!businessId) { Swal.fire("Error", "Business ID tidak ditemukan", "error"); return; }
    try {
      setSaving(true);
      const payload = { ...form, business_id: businessId };
      if (initialData?.id) { await api.put(`/pelanggan/${initialData.id}`, payload); }
      else { await api.post("/pelanggan", payload); }
      Swal.fire({ title: "Tersimpan!", icon: "success", timer: 1500, showConfirmButton: false });
      onSaved();
    } catch (err) { Swal.fire("Gagal", err.response?.data?.message || "Gagal menyimpan", "error"); }
    finally { setSaving(false); }
  };

  const tabs = [
    { key: "umum", label: "Umum" }, { key: "kontak", label: "Kontak" }, { key: "pengiriman", label: "Pengiriman" },
    { key: "penjualan", label: "Penjualan" }, { key: "pajak", label: "Pajak" },
    { key: "saldo", label: "Saldo Piutang" }, { key: "lainnya", label: "Lain-lain" }
  ];

  // Helper for updating array items (kontak, alamat, saldo)
  const updateArrayItem = (arrayKey, index, field, value) => {
    setForm(p => {
      const arr = [...p[arrayKey]];
      arr[index] = { ...arr[index], [field]: value };
      return { ...p, [arrayKey]: arr };
    });
  };

  const removeArrayItem = (arrayKey, index) => {
    setForm(p => {
      const arr = [...p[arrayKey]];
      arr.splice(index, 1);
      return { ...p, [arrayKey]: arr };
    });
  };

  const addArrayItem = (arrayKey, template) => {
    setForm(p => ({ ...p, [arrayKey]: [...p[arrayKey], { ...template }] }));
  };

  return (
    <div className="plg-form">
      {/* Form tabs */}
      <div className="plg-form-tabs">
        {tabs.map(t => <button key={t.key} className={`plg-form-tab ${activeTab === t.key ? "active" : ""}`} onClick={() => setActiveTab(t.key)}>{t.label}</button>)}
      </div>

      <div className="plg-form-body">
        {/* ===== TAB UMUM ===== */}
        {activeTab === "umum" && (
          <div className="plg-two-col">
            <div>
              <h3 className="plg-section-title">Info Umum</h3>
              <FR label="Nama" required><input value={form.nama} onChange={e => u("nama", e.target.value)} /></FR>
              <FR label="ID Pelanggan" required>
                {initialData?.id ? (
                  <input value={form.id_pelanggan_value || ""} readOnly style={{ background: "#f3f5f8" }} />
                ) : (
                  <div className="plg-id-preview">
                    <input value={nextIdPreview || "Auto-generate"} readOnly style={{ background: "#f3f5f8", color: "#555" }} />
                    {hasConfig && <span className="plg-id-note">Dari konfigurasi Penomoran</span>}
                  </div>
                )}
              </FR>
              <FR label="Kategori"><SearchInput value={form.kategori} onChange={v => u("kategori", v)} /></FR>
              <FR label="No. Telp. Bisnis"><input value={form.no_telp_bisnis} onChange={e => u("no_telp_bisnis", e.target.value)} /></FR>
              <FR label="Handphone"><input value={form.handphone} onChange={e => u("handphone", e.target.value)} /></FR>
              <FR label="No. WhatsApp"><input value={form.no_whatsapp} onChange={e => u("no_whatsapp", e.target.value)} /></FR>
              <FR label="Email"><input value={form.email} onChange={e => u("email", e.target.value)} placeholder="Email" /></FR>
              <FR label="Faximili"><input value={form.faximili} onChange={e => u("faximili", e.target.value)} /></FR>
              <FR label="Website"><input value={form.website} onChange={e => u("website", e.target.value)} /></FR>
            </div>
            <div>
              <h3 className="plg-section-title">Info Lainnya</h3>
              <FR label="Alamat Penagihan">
                <textarea value={form.alamat_penagihan_jalan} onChange={e => u("alamat_penagihan_jalan", e.target.value)} placeholder="Jalan" rows={3} />
              </FR>
              <div className="plg-inline-row">
                <input value={form.alamat_penagihan_kota} onChange={e => u("alamat_penagihan_kota", e.target.value)} placeholder="Kota" />
                <input value={form.alamat_penagihan_kpos} onChange={e => u("alamat_penagihan_kpos", e.target.value)} placeholder="K.Pos" style={{ maxWidth: 120 }} />
              </div>
              <input value={form.alamat_penagihan_provinsi} onChange={e => u("alamat_penagihan_provinsi", e.target.value)} placeholder="Provinsi" className="plg-full-input" />
              <input value={form.alamat_penagihan_negara} onChange={e => u("alamat_penagihan_negara", e.target.value)} placeholder="Negara" className="plg-full-input" />
            </div>
          </div>
        )}

        {/* ===== TAB KONTAK ===== */}
        {activeTab === "kontak" && (
          <div>
            <div className="plg-section-header">
              <h3 className="plg-section-title-plain">Kontak</h3>
              <button className="plg-btn-add-sm" onClick={() => addArrayItem("kontak", { nama_lengkap: "", posisi_jabatan: "", email: "", handphone: "" })}>＋</button>
            </div>
            <table className="plg-inner-tbl">
              <thead><tr><th>Nama Lengkap</th><th>Posisi Jabatan</th><th>Email</th><th>Handphone</th><th style={{ width: 40 }}></th></tr></thead>
              <tbody>
                {form.kontak.length === 0 ? <tr><td colSpan="5" className="plg-tbl-empty">Belum ada data</td></tr>
                : form.kontak.map((k, i) => (
                  <tr key={i}>
                    <td><input value={k.nama_lengkap} onChange={e => updateArrayItem("kontak", i, "nama_lengkap", e.target.value)} /></td>
                    <td><input value={k.posisi_jabatan} onChange={e => updateArrayItem("kontak", i, "posisi_jabatan", e.target.value)} /></td>
                    <td><input value={k.email} onChange={e => updateArrayItem("kontak", i, "email", e.target.value)} /></td>
                    <td><input value={k.handphone} onChange={e => updateArrayItem("kontak", i, "handphone", e.target.value)} /></td>
                    <td><button className="plg-btn-remove" onClick={() => removeArrayItem("kontak", i)}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ===== TAB PENGIRIMAN ===== */}
        {activeTab === "pengiriman" && (
          <div className="plg-two-col">
            <div>
              <h3 className="plg-section-title">Alamat Utama</h3>
              <label className="plg-check-item"><input type="checkbox" checked={form.pengiriman_sama_penagihan} onChange={e => u("pengiriman_sama_penagihan", e.target.checked)} /><span>Sama dengan alamat penagihan</span></label>
              {!form.pengiriman_sama_penagihan && <>
                <textarea value={form.pengiriman_jalan} onChange={e => u("pengiriman_jalan", e.target.value)} placeholder="Jalan" rows={3} className="plg-full-input" />
                <div className="plg-inline-row"><input value={form.pengiriman_kota} onChange={e => u("pengiriman_kota", e.target.value)} placeholder="Kota" /><input value={form.pengiriman_kpos} onChange={e => u("pengiriman_kpos", e.target.value)} placeholder="K.Pos" style={{ maxWidth: 120 }} /></div>
                <input value={form.pengiriman_provinsi} onChange={e => u("pengiriman_provinsi", e.target.value)} placeholder="Provinsi" className="plg-full-input" />
                <input value={form.pengiriman_negara} onChange={e => u("pengiriman_negara", e.target.value)} placeholder="Negara" className="plg-full-input" />
              </>}
            </div>
            <div>
              <h3 className="plg-section-title">Alamat Lainnya</h3>
              <div className="plg-section-header">
                <button className="plg-btn-add-sm" onClick={() => addArrayItem("alamat_pengiriman_list", { alamat: "" })}>＋</button>
                <button className="plg-btn-ambil">Ambil ▾</button>
              </div>
              <table className="plg-inner-tbl">
                <thead><tr><th>Alamat</th><th style={{ width: 40 }}></th></tr></thead>
                <tbody>
                  {form.alamat_pengiriman_list.length === 0 ? <tr><td colSpan="2" className="plg-tbl-empty">Belum ada data</td></tr>
                  : form.alamat_pengiriman_list.map((a, i) => (
                    <tr key={i}>
                      <td><input value={a.alamat} onChange={e => updateArrayItem("alamat_pengiriman_list", i, "alamat", e.target.value)} /></td>
                      <td><button className="plg-btn-remove" onClick={() => removeArrayItem("alamat_pengiriman_list", i)}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===== TAB PENJUALAN ===== */}
        {activeTab === "penjualan" && (
          <div className="plg-two-col">
            <div>
              <h3 className="plg-section-title">Penjualan</h3>
              <FR label="Kategori Harga" required><SearchInput value={form.kategori_harga} onChange={v => u("kategori_harga", v)} /></FR>
              <FR label="Kategori Diskon"><SearchInput value={form.kategori_diskon} onChange={v => u("kategori_diskon", v)} /></FR>
              <FR label="Syarat Pembayaran"><SearchInput value={form.syarat_pembayaran} onChange={v => u("syarat_pembayaran", v)} /></FR>
              <FR label="Default Penjual"><SearchInput value={form.default_penjual} onChange={v => u("default_penjual", v)} /></FR>
              <FR label="Default Diskon (%)"><input type="text" value={form.default_diskon_persen} onChange={e => u("default_diskon_persen", e.target.value)} placeholder="%" style={{ maxWidth: 200 }} /></FR>
              <FR label="Default Deskripsi"><input value={form.default_deskripsi} onChange={e => u("default_deskripsi", e.target.value)} /></FR>
              <FR label="Konsinyasi"><label className="plg-check-item"><input type="checkbox" checked={form.konsinyasi} onChange={e => u("konsinyasi", e.target.checked)} /><span>Ya, Perusahaan menitipkan barang ke Pelanggan ini</span></label></FR>
            </div>
            <div>
              <h3 className="plg-section-title">Kustomisasi Akun Penjualan</h3>
              <FR label="Piutang"><SearchInput value={form.akun_piutang} onChange={v => u("akun_piutang", v)} /></FR>
              <FR label="Uang muka"><SearchInput value={form.akun_uang_muka} onChange={v => u("akun_uang_muka", v)} /></FR>
              <FR label="Penjualan"><SearchInput value={form.akun_penjualan} onChange={v => u("akun_penjualan", v)} /></FR>
              <FR label="Diskon Barang"><SearchInput value={form.akun_diskon_barang} onChange={v => u("akun_diskon_barang", v)} /></FR>
              <FR label="Beban Pokok Penjualan"><SearchInput value={form.akun_beban_pokok} onChange={v => u("akun_beban_pokok", v)} /></FR>
              <FR label="Retur Penjualan"><SearchInput value={form.akun_retur_penjualan} onChange={v => u("akun_retur_penjualan", v)} /></FR>
              <FR label="Diskon Penjualan"><SearchInput value={form.akun_diskon_penjualan} onChange={v => u("akun_diskon_penjualan", v)} /></FR>
              <p className="plg-note">(Opsional) Diisikan jika anda ingin membedakan jurnal akun piutang, uang muka, penjualan, retur penjualan, diskon barang penjualan, beban pokok penjualan dan akun diskon penjualan atas pelanggan ini dari default akunnya.</p>
            </div>
          </div>
        )}

        {/* ===== TAB PAJAK ===== */}
        {activeTab === "pajak" && (
          <div className="plg-two-col">
            <div>
              <h3 className="plg-section-title">Pajak</h3>
              <FR label="Pajak"><label className="plg-check-item"><input type="checkbox" checked={form.pajak_termasuk} onChange={e => u("pajak_termasuk", e.target.checked)} /><span>Default Total Faktur sudah termasuk Pajak</span></label></FR>
              <FR label="Tipe ID Pajak">
                <select value={form.tipe_id_pajak} onChange={e => u("tipe_id_pajak", e.target.value)}>
                  <option>NIK</option><option>NPWP</option><option>Passpor</option><option>Lainnya</option>
                </select>
              </FR>
              <FR label="Nomor Wajib Pajak"><input value={form.nomor_wajib_pajak} onChange={e => u("nomor_wajib_pajak", e.target.value)} /></FR>
              <FR label="Nama Wajib Pajak"><input value={form.nama_wajib_pajak} onChange={e => u("nama_wajib_pajak", e.target.value)} /></FR>
              <FR label="ID TKU"><input value={form.id_tku} onChange={e => u("id_tku", e.target.value)} /></FR>
              <FR label="Kode Negara"><SearchInput value={form.kode_negara} onChange={v => u("kode_negara", v)} /></FR>
              <FR label="Tipe Transaksi">
                <select value={form.tipe_transaksi} onChange={e => u("tipe_transaksi", e.target.value)}>
                  <option>Digunggung</option><option>Tidak Digunggung</option>
                </select>
              </FR>
            </div>
            <div>
              <h3 className="plg-section-title">Alamat</h3>
              <FR label="Alamat Pajak"><label className="plg-check-item"><input type="checkbox" checked={form.pajak_sama_penagihan} onChange={e => u("pajak_sama_penagihan", e.target.checked)} /><span>Sama dengan alamat penagihan</span></label></FR>
              {!form.pajak_sama_penagihan && <>
                <textarea value={form.pajak_jalan} onChange={e => u("pajak_jalan", e.target.value)} placeholder="Jalan" rows={3} className="plg-full-input" />
                <div className="plg-inline-row"><input value={form.pajak_kota} onChange={e => u("pajak_kota", e.target.value)} placeholder="Kota" /><input value={form.pajak_kpos} onChange={e => u("pajak_kpos", e.target.value)} placeholder="K.Pos" style={{ maxWidth: 120 }} /></div>
                <input value={form.pajak_provinsi} onChange={e => u("pajak_provinsi", e.target.value)} placeholder="Provinsi" className="plg-full-input" />
                <input value={form.pajak_negara} onChange={e => u("pajak_negara", e.target.value)} placeholder="Negara" className="plg-full-input" />
              </>}
            </div>
          </div>
        )}

        {/* ===== TAB SALDO PIUTANG ===== */}
        {activeTab === "saldo" && (
          <div>
            <div className="plg-section-header">
              <h3 className="plg-section-title-plain">Piutang Awal</h3>
              <button className="plg-btn-add-sm" onClick={() => addArrayItem("saldo_piutang", { tanggal: "", jumlah: 0, mata_uang: "IDR", syarat_pembayaran: "", nomor: "", keterangan: "" })}>＋</button>
            </div>
            <table className="plg-inner-tbl">
              <thead><tr><th>Tanggal</th><th>Jumlah</th><th>Mata Uang</th><th>Syarat Pembayaran</th><th>Nomor #</th><th>Keterangan</th><th style={{ width: 40 }}></th></tr></thead>
              <tbody>
                {form.saldo_piutang.length === 0 ? <tr><td colSpan="7" className="plg-tbl-empty">Belum ada data</td></tr>
                : form.saldo_piutang.map((s, i) => (
                  <tr key={i}>
                    <td><input type="date" value={s.tanggal} onChange={e => updateArrayItem("saldo_piutang", i, "tanggal", e.target.value)} /></td>
                    <td><input type="number" value={s.jumlah} onChange={e => updateArrayItem("saldo_piutang", i, "jumlah", parseFloat(e.target.value) || 0)} /></td>
                    <td><input value={s.mata_uang} onChange={e => updateArrayItem("saldo_piutang", i, "mata_uang", e.target.value)} /></td>
                    <td><input value={s.syarat_pembayaran} onChange={e => updateArrayItem("saldo_piutang", i, "syarat_pembayaran", e.target.value)} /></td>
                    <td><input value={s.nomor} onChange={e => updateArrayItem("saldo_piutang", i, "nomor", e.target.value)} /></td>
                    <td><input value={s.keterangan} onChange={e => updateArrayItem("saldo_piutang", i, "keterangan", e.target.value)} /></td>
                    <td><button className="plg-btn-remove" onClick={() => removeArrayItem("saldo_piutang", i)}>✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ===== TAB LAIN-LAIN ===== */}
        {activeTab === "lainnya" && (
          <div style={{ maxWidth: 700 }}>
            <h3 className="plg-section-title">Pembatasan Piutang Pelanggan</h3>
            <label className="plg-radio-item"><input type="radio" name="pembatasan" checked={form.pembatasan_per_pelanggan} onChange={() => u("pembatasan_per_pelanggan", true)} /><span>Per Pelanggan</span></label>
            <div className="plg-indent">
              <label className="plg-check-item">
                <input type="checkbox" checked={form.pembatasan_umur_faktur} onChange={e => u("pembatasan_umur_faktur", e.target.checked)} />
                <span>Jika ada faktur dengan umur lebih dari</span>
                <input type="number" value={form.pembatasan_umur_hari} onChange={e => u("pembatasan_umur_hari", e.target.value)} className="plg-inline-num" disabled={!form.pembatasan_umur_faktur} />
                <span>Hari</span>
              </label>
              <label className="plg-check-item">
                <input type="checkbox" checked={form.pembatasan_total_piutang} onChange={e => u("pembatasan_total_piutang", e.target.checked)} />
                <span>Jika total piutang & pesanan melebihi</span>
                <div className="plg-currency-input"><input type="number" value={form.pembatasan_total_nilai} onChange={e => u("pembatasan_total_nilai", e.target.value)} disabled={!form.pembatasan_total_piutang} /><span>Rp.0</span></div>
              </label>
            </div>
            <label className="plg-radio-item"><input type="radio" name="pembatasan" checked={form.tergabung_pelanggan_induk} onChange={() => { u("pembatasan_per_pelanggan", false); u("tergabung_pelanggan_induk", true); }} /><span>Tergabung ke Pelanggan Induk</span></label>

            <h3 className="plg-section-title" style={{ marginTop: 24 }}>Lain-lain</h3>
            <FR label="Gudang Default"><SearchInput value={form.gudang_default} onChange={v => u("gudang_default", v)} /></FR>
            <FR label="Catatan"><textarea value={form.catatan} onChange={e => u("catatan", e.target.value)} rows={4} /></FR>
          </div>
        )}
      </div>

      {/* Save button - fixed right side */}
      <div className="plg-form-sidebar-right">
        <button className="plg-btn-save" onClick={handleSave} disabled={saving}>{saving ? "..." : "💾"}</button>
        <button className="plg-btn-attach">📎 ▾</button>
      </div>
    </div>
  );
}
