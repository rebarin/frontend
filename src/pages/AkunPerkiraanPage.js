import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./AkunPerkiraanPage.css";

function getBusinessId() {
  try { const s = localStorage.getItem("activeBusiness"); if (s) return JSON.parse(s).id; } catch {} return null;
}

const TIPE_AKUN_OPTIONS = [
  { value: "BANK", label: "Kas & Bank" }, { value: "AREC", label: "Piutang Usaha" },
  { value: "INTR", label: "Persediaan" }, { value: "OCAS", label: "Aset Lancar Lainnya" },
  { value: "FASS", label: "Aset Tetap" }, { value: "DEPR", label: "Akumulasi Depresiasi" },
  { value: "APAY", label: "Utang Usaha" }, { value: "OCLY", label: "Kewajiban Jangka Pendek Lainnya" },
  { value: "LTLY", label: "Hutang Jangka Panjang" }, { value: "EQTY", label: "Modal" },
  { value: "REVE", label: "Pendapatan" }, { value: "COGS", label: "Beban Pokok Penjualan" },
  { value: "EXPS", label: "Beban Operasional" }, { value: "OINC", label: "Pendapatan Diluar Usaha" },
  { value: "OEXP", label: "Beban Diluar Usaha" },
];

const TIPE_LABEL = Object.fromEntries(TIPE_AKUN_OPTIONS.map(t => [t.value, t.label]));

function FR({ label, children, required }) {
  return <div className="akp-fr"><label className="akp-fl">{label}{required && <span className="akp-req">*</span>}</label><div className="akp-fv">{children}</div></div>;
}

export default function AkunPerkiraanPage() {
  const [activeSubTab, setActiveSubTab] = useState("list");
  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleAdd = () => { setEditData(null); setFormOpen(true); setActiveSubTab("form"); };
  const handleEdit = (item) => { setEditData(item); setFormOpen(true); setActiveSubTab("form"); };
  const handleCloseForm = () => { setEditData(null); setFormOpen(false); setActiveSubTab("list"); };
  const handleSaved = () => { setEditData(null); setFormOpen(false); setActiveSubTab("list"); setRefreshKey(k => k + 1); };

  return (
    <div className="akp-page">
      <div className="akp-subtab-bar">
        <button className={`akp-subtab ${activeSubTab === "list" ? "active" : ""}`} onClick={() => setActiveSubTab("list")}>Akun Perkiraan</button>
        {formOpen && (
          <button className={`akp-subtab ${activeSubTab === "form" ? "active-form" : ""}`} onClick={() => setActiveSubTab("form")}>
            {editData ? "Edit Data" : "Data Baru"}
            <span className="akp-subtab-close" onClick={e => { e.stopPropagation(); handleCloseForm(); }}>✕</span>
          </button>
        )}
      </div>
      <div style={{ display: activeSubTab === "list" ? "block" : "none", flex: 1 }}>
        <AkunList onAdd={handleAdd} onEdit={handleEdit} refreshKey={refreshKey} />
      </div>
      {formOpen && (
        <div style={{ display: activeSubTab === "form" ? "flex" : "none", flex: 1, flexDirection: "column" }}>
          <AkunForm key={editData?.id || "new"} data={editData} onSaved={handleSaved} />
        </div>
      )}
    </div>
  );
}

/* ========== LIST ========== */
function AkunList({ onAdd, onEdit, refreshKey }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [filterTipe, setFilterTipe] = useState("Semua");
  const businessId = getBusinessId();

  const loadData = useCallback(async () => {
    if (!businessId) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({ business_id: businessId });
      if (filterStatus !== "Semua") params.append("status", filterStatus === "Non Aktif" ? "nonaktif" : "aktif");
      if (filterTipe !== "Semua") params.append("tipe", filterTipe);
      const res = await api.get(`/akun-perkiraan?${params}`);
      setItems(res.data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [businessId, filterStatus, filterTipe]);

  useEffect(() => { loadData(); }, [loadData, refreshKey]);

  // Seed default accounts
  const handleSeed = async () => {
    if (!businessId) return;
    const r = await Swal.fire({ title: "Import Akun Default?", text: "91 akun perkiraan standar akan ditambahkan", icon: "question", showCancelButton: true, confirmButtonText: "Ya, Import", cancelButtonText: "Batal" });
    if (!r.isConfirmed) return;
    try {
      await api.post("/akun-perkiraan/seed", { business_id: businessId });
      Swal.fire({ title: "Berhasil!", icon: "success", timer: 1500, showConfirmButton: false });
      loadData();
    } catch (err) { Swal.fire("Gagal", err.response?.data?.message || "Gagal import", "error"); }
  };

  const handleDelete = async (item) => {
    const r = await Swal.fire({ title: "Hapus Akun?", text: `Hapus "${item.kode} - ${item.nama}"?`, icon: "warning", showCancelButton: true, confirmButtonColor: "#e53e3e", confirmButtonText: "Hapus", cancelButtonText: "Batal" });
    if (!r.isConfirmed) return;
    try { await api.delete(`/akun-perkiraan/${item.id}`); loadData(); } catch {}
  };

  const filtered = items.filter(i =>
    i.kode.toLowerCase().includes(search.toLowerCase()) ||
    i.nama.toLowerCase().includes(search.toLowerCase())
  );

  const formatCurrency = (v) => new Intl.NumberFormat("id-ID", { minimumFractionDigits: 0 }).format(v || 0);

  return (
    <div className="akp-list">
      <div className="akp-filter-bar">
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="akp-filter-select">
          <option>Semua</option><option>Aktif</option><option>Non Aktif</option>
        </select>
        <select value={filterTipe} onChange={e => setFilterTipe(e.target.value)} className="akp-filter-select">
          <option value="Semua">Tipe Akun: Semua</option>
          {TIPE_AKUN_OPTIONS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <button className="akp-filter-btn">🔽</button>
      </div>
      <div className="akp-toolbar">
        <div className="akp-toolbar-left">
          <button className="akp-btn-add" onClick={onAdd}>＋</button>
          <button className="akp-btn-refresh" onClick={loadData}>⟳</button>
          {items.length === 0 && <button className="akp-btn-seed" onClick={handleSeed} title="Import akun default">📥 Import Default</button>}
        </div>
        <div className="akp-toolbar-right">
          <button className="akp-toolbar-icon">⬇</button>
          <button className="akp-toolbar-icon">⬆</button>
          <button className="akp-toolbar-icon">🖨</button>
          <button className="akp-toolbar-icon">⚙</button>
          <div className="akp-search-wrapper">
            <input type="text" placeholder="Cari..." value={search} onChange={e => setSearch(e.target.value)} className="akp-search-input" />
            <span className="akp-search-icon">🔍</span>
          </div>
          <span className="akp-count">{filtered.length}</span>
        </div>
      </div>
      <table className="akp-tbl">
        <thead>
          <tr>
            <th>Kode Perkiraan</th>
            <th>⇅</th>
            <th>Nama</th>
            <th>Tipe Akun</th>
            <th>⇅</th>
            <th>Mata Uang</th>
            <th>⇅Non Aktif</th>
            <th>⇅</th>
            <th>Catatan</th>
            <th style={{ textAlign: "right" }}>Saldo</th>
            <th style={{ width: 30 }}></th>
            <th>Daftar Pengguna</th>
          </tr>
        </thead>
        <tbody>
          {loading ? <tr><td colSpan="12" className="akp-tbl-empty">Memuat...</td></tr>
          : filtered.length === 0 ? <tr><td colSpan="12" className="akp-tbl-empty">Belum ada data</td></tr>
          : filtered.map((item) => (
            <tr key={item.id} onDoubleClick={() => onEdit(item)}>
              <td className="akp-kode">{item.kode}</td>
              <td></td>
              <td className={item.akun_induk ? "akp-sub" : ""}>{item.nama}</td>
              <td>{item.tipe_akun_label || TIPE_LABEL[item.tipe_akun] || item.tipe_akun}</td>
              <td></td>
              <td>Indonesian Rupiah</td>
              <td>{item.non_aktif ? "Ya" : "Tidak"}</td>
              <td></td>
              <td>{item.catatan || ""}</td>
              <td style={{ textAlign: "right" }}>{formatCurrency(item.saldo_nilai)}</td>
              <td><input type="checkbox" disabled /></td>
              <td>Semua Pengguna</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ========== FORM (3 tabs) ========== */
function AkunForm({ data: initialData, onSaved }) {
  const [activeTab, setActiveTab] = useState("umum");
  const [form, setForm] = useState({
    tipe_akun: "BANK", is_sub_akun: false, kode: "", nama: "",
    akun_induk: "", mata_uang: "IDR", non_aktif: false,
    saldo_nilai: 0, saldo_tanggal: new Date().toISOString().split("T")[0],
    catatan: "", akses_semua_pengguna: true
  });
  const [saving, setSaving] = useState(false);
  const businessId = getBusinessId();

  useEffect(() => {
    if (initialData?.id) {
      api.get(`/akun-perkiraan/${initialData.id}`).then(res => {
        const d = res.data;
        setForm({
          tipe_akun: d.tipe_akun || "BANK", is_sub_akun: d.is_sub_akun || false,
          kode: d.kode || "", nama: d.nama || "", akun_induk: d.akun_induk || "",
          mata_uang: d.mata_uang || "IDR", non_aktif: d.non_aktif || false,
          saldo_nilai: d.saldo_nilai || 0,
          saldo_tanggal: d.saldo_tanggal ? (d.saldo_tanggal.includes("T") ? d.saldo_tanggal.split("T")[0] : d.saldo_tanggal) : new Date().toISOString().split("T")[0],
          catatan: d.catatan || "", akses_semua_pengguna: d.akses_semua_pengguna !== false
        });
      }).catch(() => {});
    }
  }, [initialData?.id]);

  const u = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const handleSave = async () => {
    if (!form.kode.trim()) { Swal.fire("Validasi", "Kode Perkiraan wajib diisi", "warning"); return; }
    if (!form.nama.trim()) { Swal.fire("Validasi", "Nama wajib diisi", "warning"); return; }
    if (!businessId) return;

    try {
      setSaving(true);
      const payload = { ...form, business_id: businessId };
      if (initialData?.id) await api.put(`/akun-perkiraan/${initialData.id}`, payload);
      else await api.post("/akun-perkiraan", payload);
      Swal.fire({ title: "Tersimpan!", icon: "success", timer: 1500, showConfirmButton: false });
      onSaved();
    } catch (err) { Swal.fire("Gagal", err.response?.data?.message || "Gagal menyimpan", "error"); }
    finally { setSaving(false); }
  };

  return (
    <div className="akp-form">
      <div className="akp-form-tabs">
        <button className={`akp-form-tab ${activeTab === "umum" ? "active" : ""}`} onClick={() => setActiveTab("umum")}>Informasi Umum</button>
        <button className={`akp-form-tab ${activeTab === "saldo" ? "active" : ""}`} onClick={() => setActiveTab("saldo")}>Saldo</button>
        <button className={`akp-form-tab ${activeTab === "lainnya" ? "active" : ""}`} onClick={() => setActiveTab("lainnya")}>Lain-lain</button>
      </div>

      <div className="akp-form-body">
        {activeTab === "umum" && (
          <div className="akp-form-content">
            <FR label="Tipe Akun">
              <select value={form.tipe_akun} onChange={e => u("tipe_akun", e.target.value)}>
                {TIPE_AKUN_OPTIONS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </FR>
            <label className="akp-check-item" style={{ marginBottom: 12 }}>
              <input type="checkbox" checked={form.is_sub_akun} onChange={e => u("is_sub_akun", e.target.checked)} />
              <span>Sub Akun</span>
            </label>
            <FR label="Kode Perkiraan" required>
              <input value={form.kode} onChange={e => u("kode", e.target.value)} style={{ maxWidth: 200 }} />
            </FR>
            <FR label="Nama" required>
              <input value={form.nama} onChange={e => u("nama", e.target.value)} />
              <span className="akp-hint">Contoh: BCA a/c XXX-XXX, dll</span>
            </FR>
          </div>
        )}

        {activeTab === "saldo" && (
          <div className="akp-form-content">
            <h3 className="akp-section-title">Saldo Awal</h3>
            <FR label="Nilai">
              <div className="akp-currency-input">
                <span className="akp-currency-prefix">Rp</span>
                <input type="number" value={form.saldo_nilai} onChange={e => u("saldo_nilai", parseFloat(e.target.value) || 0)} />
              </div>
            </FR>
            <FR label="per Tgl">
              <input type="date" value={form.saldo_tanggal} onChange={e => u("saldo_tanggal", e.target.value)} style={{ maxWidth: 200 }} />
            </FR>
          </div>
        )}

        {activeTab === "lainnya" && (
          <div className="akp-form-content">
            <FR label="Catatan">
              <textarea value={form.catatan} onChange={e => u("catatan", e.target.value)} rows={4} />
            </FR>
            <h3 className="akp-section-title" style={{ marginTop: 20 }}>Akses Pengguna</h3>
            <label className="akp-check-item">
              <input type="checkbox" checked={form.akses_semua_pengguna} onChange={e => u("akses_semua_pengguna", e.target.checked)} />
              <span>Semua Pengguna</span>
            </label>
          </div>
        )}
      </div>

      <div className="akp-form-sidebar-right">
        <button className="akp-btn-save" onClick={handleSave} disabled={saving}>{saving ? "..." : "💾"}</button>
      </div>
    </div>
  );
}
