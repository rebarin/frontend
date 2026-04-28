import { useState, useEffect, useCallback, useRef } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./SyaratPembayaranPage.css";

/* ========================================
   HELPERS
======================================== */
function getBusinessId() {
  try {
    const s = localStorage.getItem("activeBusiness");
    if (s) return JSON.parse(s).id;
  } catch {}
  return null;
}

/* ========================================
   MAIN PAGE — multi-tab list + form
======================================== */
export default function SyaratPembayaranPage() {
  const [activeSubTab, setActiveSubTab] = useState("list");
  const [forms, setForms] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [newCounter, setNewCounter] = useState(0);

  const handleAdd = () => {
    const nextCounter = newCounter + 1;
    setNewCounter(nextCounter);
    const newId = `new-${nextCounter}`;
    setForms((prev) => [...prev, { id: newId, type: "new", data: null }]);
    setActiveSubTab(newId);
  };

  const handleEdit = (item) => {
    const editId = `edit-${item.id}`;
    setForms((prev) => {
      const exists = prev.find((f) => f.id === editId);
      if (exists) return prev;
      return [...prev, { id: editId, type: "edit", data: item }];
    });
    setActiveSubTab(editId);
  };

  const handleCloseForm = (formId) => {
    setForms((prev) => {
      const idx = prev.findIndex((f) => f.id === formId);
      if (idx === -1) return prev;
      const newForms = prev.filter((f) => f.id !== formId);

      if (formId === activeSubTab) {
        if (newForms.length > 0) {
          const newIdx = Math.min(idx, newForms.length - 1);
          setActiveSubTab(newForms[newIdx].id);
        } else {
          setActiveSubTab("list");
        }
      }

      return newForms;
    });
  };

  const handleSaved = (formId) => {
    setForms((prev) => prev.filter((f) => f.id !== formId));
    setActiveSubTab("list");
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="syp-page">
      {/* Sub-tab bar */}
      <div className="syp-subtab-bar">
        <button
          className={`syp-subtab ${activeSubTab === "list" ? "active" : ""}`}
          onClick={() => setActiveSubTab("list")}
        >
          <span className="syp-subtab-icon">📋</span>
        </button>
        {forms.map((f) => (
          <button
            key={f.id}
            className={`syp-subtab ${activeSubTab === f.id ? "active-form" : ""}`}
            onClick={() => setActiveSubTab(f.id)}
          >
            {f.type === "edit" ? (f.data?.nama || "Edit Data") : "Data Baru"}
            <span
              className="syp-subtab-close"
              onClick={(e) => {
                e.stopPropagation();
                handleCloseForm(f.id);
              }}
            >
              ✕
            </span>
          </button>
        ))}
      </div>

      {/* LIST VIEW */}
      <div
        style={{
          display: activeSubTab === "list" ? "flex" : "none",
          flex: 1,
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <ListView onAdd={handleAdd} onEdit={handleEdit} refreshKey={refreshKey} />
      </div>

      {/* FORM VIEWS */}
      {forms.map((f) => (
        <div
          key={f.id}
          style={{
            display: activeSubTab === f.id ? "flex" : "none",
            flex: 1,
            flexDirection: "column",
            minHeight: 0,
          }}
        >
          <FormView
            data={f.data}
            onSaved={() => handleSaved(f.id)}
            onCancel={() => handleCloseForm(f.id)}
          />
        </div>
      ))}
    </div>
  );
}

/* ========================================
   LIST VIEW
======================================== */
function ListView({ onAdd, onEdit, refreshKey }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef(null);

  const businessId = getBusinessId();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadData = useCallback(async () => {
    if (!businessId) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({ business_id: businessId });
      if (statusFilter !== "semua") params.append("status", statusFilter);
      const res = await api.get(`/syarat-pembayaran?${params}`);
      setItems(res.data || []);
    } catch (err) {
      console.error("LOAD SYARAT PEMBAYARAN ERROR:", err);
    } finally {
      setLoading(false);
    }
  }, [businessId, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  const filtered = items.filter((i) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (i.nama || "").toLowerCase().includes(q) ||
      (i.keterangan || "").toLowerCase().includes(q)
    );
  });

  const statusLabel =
    statusFilter === "semua" ? "Semua" : statusFilter === "aktif" ? "Aktif" : "Non Aktif";

  const formatYaTidak = (v) => (v ? "Ya" : "Tidak");

  return (
    <div className="syp-list">
      {/* Filter bar */}
      <div className="syp-filter-bar">
        <div className="syp-filter-wrap" ref={filterRef}>
          <button
            className="syp-filter-chip"
            onClick={() => setFilterOpen((v) => !v)}
          >
            Non Aktif: {statusLabel} <span className="syp-chip-caret">▾</span>
          </button>
          {filterOpen && (
            <div className="syp-filter-popover">
              <label className="syp-radio-row">
                <input
                  type="radio"
                  name="syp-status"
                  checked={statusFilter === "semua"}
                  onChange={() => {
                    setStatusFilter("semua");
                    setFilterOpen(false);
                  }}
                />
                <span>Semua</span>
              </label>
              <label className="syp-radio-row">
                <input
                  type="radio"
                  name="syp-status"
                  checked={statusFilter === "aktif"}
                  onChange={() => {
                    setStatusFilter("aktif");
                    setFilterOpen(false);
                  }}
                />
                <span>Hanya Aktif</span>
              </label>
              <label className="syp-radio-row">
                <input
                  type="radio"
                  name="syp-status"
                  checked={statusFilter === "nonaktif"}
                  onChange={() => {
                    setStatusFilter("nonaktif");
                    setFilterOpen(false);
                  }}
                />
                <span>Hanya Non Aktif</span>
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="syp-toolbar">
        <div className="syp-toolbar-left">
          <button className="syp-btn-add" onClick={onAdd} title="Tambah">
            ＋
          </button>
          <button className="syp-btn-refresh" onClick={loadData} title="Refresh">
            ⟳
          </button>
        </div>
        <div className="syp-toolbar-right">
          <button className="syp-toolbar-icon" title="Cetak">🖨</button>
          <button className="syp-toolbar-icon" title="Pengaturan">⚙</button>
          <div className="syp-search-wrapper">
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="syp-search-input"
            />
            <span className="syp-search-icon">🔍</span>
          </div>
          <span className="syp-count">{filtered.length}</span>
        </div>
      </div>

      {/* Table */}
      <div className="syp-table-wrap">
        <table className="syp-tbl">
          <thead>
            <tr>
              <th>Nama</th>
              <th style={{ width: 110, textAlign: "right" }}>Diskon (%)</th>
              <th style={{ width: 140, textAlign: "right" }}>Masa Diskon (hari)</th>
              <th style={{ width: 160, textAlign: "right" }}>Masa Jatuh Tempo (hari)</th>
              <th>Keterangan</th>
              <th style={{ width: 100 }}>Default</th>
              <th style={{ width: 100 }}>Non Aktif</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" className="syp-tbl-empty">Memuat data...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="7" className="syp-tbl-empty">Belum ada data</td></tr>
            ) : (
              filtered.map((item) => (
                <tr
                  key={item.id}
                  onDoubleClick={() => onEdit(item)}
                  className={item.non_aktif ? "syp-row-inactive" : ""}
                >
                  <td>{item.nama}</td>
                  <td style={{ textAlign: "right" }}>{parseFloat(item.diskon_persen) || 0}</td>
                  <td style={{ textAlign: "right" }}>{item.masa_diskon_hari || 0}</td>
                  <td style={{ textAlign: "right" }}>{item.masa_jatuh_tempo_hari || 0}</td>
                  <td className="syp-keterangan-cell">{item.keterangan || ""}</td>
                  <td>
                    {item.is_default ? (
                      <span className="syp-badge-default">Ya</span>
                    ) : (
                      "Tidak"
                    )}
                  </td>
                  <td>{formatYaTidak(item.non_aktif)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ========================================
   FORM VIEW
======================================== */
const EMPTY_FORM = {
  nama: "",
  masa_diskon_hari: "",
  diskon_persen: "",
  masa_jatuh_tempo_hari: "",
  keterangan: "",
  is_default: false,
  non_aktif: false,
};

function FormView({ data: initialData, onSaved, onCancel }) {
  const businessId = getBusinessId();
  const isEdit = !!initialData?.id;

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [loaded, setLoaded] = useState(!isEdit);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Load data existing (edit mode)
  useEffect(() => {
    if (!isEdit) {
      setForm({ ...EMPTY_FORM });
      setLoaded(true);
      return;
    }
    api
      .get(`/syarat-pembayaran/${initialData.id}`)
      .then((res) => {
        const d = res.data;
        setForm({
          nama: d.nama || "",
          masa_diskon_hari: d.masa_diskon_hari != null ? String(d.masa_diskon_hari) : "",
          diskon_persen: d.diskon_persen != null ? String(d.diskon_persen) : "",
          masa_jatuh_tempo_hari: d.masa_jatuh_tempo_hari != null ? String(d.masa_jatuh_tempo_hari) : "",
          keterangan: d.keterangan || "",
          is_default: !!d.is_default,
          non_aktif: !!d.non_aktif,
        });
        setLoaded(true);
      })
      .catch((err) => {
        console.error("LOAD SYARAT DETAIL ERROR:", err);
        Swal.fire("Gagal", "Tidak bisa memuat data", "error");
        setLoaded(true);
      });
  }, [isEdit, initialData?.id]);

  const u = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  const handleSave = async () => {
    if (!form.nama.trim()) {
      Swal.fire("Validasi", "Nama syarat pembayaran wajib diisi", "warning");
      return;
    }
    if (!businessId) {
      Swal.fire("Error", "Business ID tidak ditemukan", "error");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        business_id: businessId,
        nama: form.nama.trim(),
        masa_diskon_hari: parseInt(form.masa_diskon_hari, 10) || 0,
        diskon_persen: parseFloat(form.diskon_persen) || 0,
        masa_jatuh_tempo_hari: parseInt(form.masa_jatuh_tempo_hari, 10) || 0,
        keterangan: form.keterangan || null,
        is_default: form.is_default,
        non_aktif: form.non_aktif,
      };
      if (isEdit) {
        await api.put(`/syarat-pembayaran/${initialData.id}`, payload);
      } else {
        await api.post("/syarat-pembayaran", payload);
      }
      Swal.fire({
        title: "Tersimpan!",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
      onSaved();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal menyimpan", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!isEdit) return;
    const r = await Swal.fire({
      title: "Hapus Syarat Pembayaran?",
      text: `Yakin ingin menghapus "${form.nama}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e53e3e",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    });
    if (!r.isConfirmed) return;

    try {
      setDeleting(true);
      await api.delete(`/syarat-pembayaran/${initialData.id}`);
      Swal.fire({
        title: "Terhapus!",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
      onSaved();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal menghapus", "error");
    } finally {
      setDeleting(false);
    }
  };

  if (!loaded) {
    return (
      <div className="syp-form-loading">
        <p>Memuat data...</p>
      </div>
    );
  }

  return (
    <div className="syp-form">
      {/* Tab bar (1 tab saja) */}
      <div className="syp-form-tabs">
        <button className="syp-form-tab active">Syarat Pembayaran</button>
      </div>

      {/* Body */}
      <div className="syp-form-body">
        <div className="syp-form-content">
          <div className="syp-tab-content">
            {/* Nama */}
            <div className="syp-fr">
              <label className="syp-fl">
                Nama <span className="syp-req">*</span>
              </label>
              <div className="syp-fv">
                <input
                  type="text"
                  value={form.nama}
                  onChange={(e) => u("nama", e.target.value)}
                  placeholder="Misal: net 30, C.O.D, Cicilan"
                  className="syp-input-md"
                />
              </div>
            </div>

            {/* Jika membayar antara ... Hari */}
            <div className="syp-fr">
              <label className="syp-fl">Jika membayar antara</label>
              <div className="syp-fv syp-inline-suffix">
                <input
                  type="number"
                  min="0"
                  value={form.masa_diskon_hari}
                  onChange={(e) => u("masa_diskon_hari", e.target.value)}
                  className="syp-input-xs"
                />
                <span className="syp-suffix-label">Hari</span>
              </div>
            </div>

            {/* Akan mendapat diskon ... % */}
            <div className="syp-fr">
              <label className="syp-fl">Akan mendapat diskon</label>
              <div className="syp-fv syp-inline-suffix">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={form.diskon_persen}
                  onChange={(e) => u("diskon_persen", e.target.value)}
                  className="syp-input-xs"
                />
                <span className="syp-suffix-label">%</span>
              </div>
            </div>

            {/* Masa Jatuh Tempo ... Hari */}
            <div className="syp-fr">
              <label className="syp-fl">Masa Jatuh Tempo</label>
              <div className="syp-fv syp-inline-suffix">
                <input
                  type="number"
                  min="0"
                  value={form.masa_jatuh_tempo_hari}
                  onChange={(e) => u("masa_jatuh_tempo_hari", e.target.value)}
                  className="syp-input-xs"
                />
                <span className="syp-suffix-label">Hari</span>
              </div>
            </div>

            {/* Keterangan */}
            <div className="syp-fr">
              <label className="syp-fl">Keterangan</label>
              <div className="syp-fv">
                <textarea
                  rows={4}
                  value={form.keterangan}
                  onChange={(e) => u("keterangan", e.target.value)}
                  className="syp-textarea"
                />
              </div>
            </div>

            {/* Default Syarat Pembayaran */}
            <div className="syp-fr">
              <label className="syp-fl">Default Syarat Pembayaran</label>
              <div className="syp-fv">
                <label className="syp-check-item">
                  <input
                    type="checkbox"
                    checked={form.is_default}
                    onChange={(e) => u("is_default", e.target.checked)}
                  />
                  <span>Ya</span>
                </label>
              </div>
            </div>

            {/* Non Aktif — hanya saat edit */}
            {isEdit && (
              <div className="syp-fr">
                <label className="syp-fl">Non Aktif</label>
                <div className="syp-fv">
                  <label className="syp-check-item">
                    <input
                      type="checkbox"
                      checked={form.non_aktif}
                      onChange={(e) => u("non_aktif", e.target.checked)}
                    />
                    <span>Ya</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Panel aksi kanan */}
        <div className="syp-form-action-panel">
          <button
            className="syp-action-btn syp-action-save"
            onClick={handleSave}
            disabled={saving || deleting}
            title="Simpan"
          >
            {saving ? "..." : "💾"}
          </button>
          {isEdit && (
            <button
              className="syp-action-btn syp-action-delete"
              onClick={handleDelete}
              disabled={saving || deleting}
              title="Hapus"
            >
              {deleting ? "..." : "🗑️"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
