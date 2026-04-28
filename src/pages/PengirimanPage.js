import { useState, useEffect, useCallback, useRef } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./PengirimanPage.css";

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
export default function PengirimanPage() {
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
    <div className="pgm-page">
      {/* Sub-tab bar */}
      <div className="pgm-subtab-bar">
        <button
          className={`pgm-subtab ${activeSubTab === "list" ? "active" : ""}`}
          onClick={() => setActiveSubTab("list")}
        >
          <span className="pgm-subtab-icon">📋</span>
        </button>
        {forms.map((f) => (
          <button
            key={f.id}
            className={`pgm-subtab ${activeSubTab === f.id ? "active-form" : ""}`}
            onClick={() => setActiveSubTab(f.id)}
          >
            {f.type === "edit" ? (f.data?.nama || "Edit Data") : "Data Baru"}
            <span
              className="pgm-subtab-close"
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
      const res = await api.get(`/pengiriman?${params}`);
      setItems(res.data || []);
    } catch (err) {
      console.error("LOAD PENGIRIMAN ERROR:", err);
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
      (i.pic || "").toLowerCase().includes(q) ||
      (i.no_telp || "").toLowerCase().includes(q) ||
      (i.alamat_lengkap || "").toLowerCase().includes(q)
    );
  });

  const statusLabel =
    statusFilter === "semua" ? "Semua" : statusFilter === "aktif" ? "Aktif" : "Non Aktif";

  return (
    <div className="pgm-list">
      {/* Filter bar */}
      <div className="pgm-filter-bar">
        <div className="pgm-filter-wrap" ref={filterRef}>
          <button
            className="pgm-filter-chip"
            onClick={() => setFilterOpen((v) => !v)}
          >
            Non Aktif: {statusLabel} <span className="pgm-chip-caret">▾</span>
          </button>
          {filterOpen && (
            <div className="pgm-filter-popover">
              <label className="pgm-radio-row">
                <input
                  type="radio"
                  name="pgm-status"
                  checked={statusFilter === "semua"}
                  onChange={() => {
                    setStatusFilter("semua");
                    setFilterOpen(false);
                  }}
                />
                <span>Semua</span>
              </label>
              <label className="pgm-radio-row">
                <input
                  type="radio"
                  name="pgm-status"
                  checked={statusFilter === "aktif"}
                  onChange={() => {
                    setStatusFilter("aktif");
                    setFilterOpen(false);
                  }}
                />
                <span>Hanya Aktif</span>
              </label>
              <label className="pgm-radio-row">
                <input
                  type="radio"
                  name="pgm-status"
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
      <div className="pgm-toolbar">
        <div className="pgm-toolbar-left">
          <button className="pgm-btn-add" onClick={onAdd} title="Tambah">
            ＋
          </button>
          <button className="pgm-btn-refresh" onClick={loadData} title="Refresh">
            ⟳
          </button>
        </div>
        <div className="pgm-toolbar-right">
          <button className="pgm-toolbar-icon" title="Export">⬇</button>
          <button className="pgm-toolbar-icon" title="Cetak">🖨</button>
          <div className="pgm-search-wrapper">
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pgm-search-input"
            />
            <span className="pgm-search-icon">🔍</span>
          </div>
          <span className="pgm-count">{filtered.length}</span>
        </div>
      </div>

      {/* Table */}
      <div className="pgm-table-wrap">
        <table className="pgm-tbl">
          <thead>
            <tr>
              <th style={{ width: "18%" }}>Nama</th>
              <th style={{ width: "16%" }}>PIC</th>
              <th style={{ width: "14%" }}>No. Telp</th>
              <th>Alamat Lengkap</th>
              <th style={{ width: 100 }}>Non Aktif</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" className="pgm-tbl-empty">Memuat data...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="5" className="pgm-tbl-empty">Belum ada data</td></tr>
            ) : (
              filtered.map((item) => (
                <tr
                  key={item.id}
                  onDoubleClick={() => onEdit(item)}
                  className={item.non_aktif ? "pgm-row-inactive" : ""}
                >
                  <td>{item.nama}</td>
                  <td>{item.pic || "-"}</td>
                  <td>{item.no_telp || "-"}</td>
                  <td className="pgm-alamat-cell">{item.alamat_lengkap || "-"}</td>
                  <td>{item.non_aktif ? "Ya" : "Tidak"}</td>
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
  pic: "",
  no_telp: "",
  non_aktif: false,
  alamat_jalan: "",
  alamat_kota: "",
  alamat_kpos: "",
  alamat_provinsi: "",
  alamat_negara: "Indonesia",
};

function FormView({ data: initialData, onSaved, onCancel }) {
  const businessId = getBusinessId();
  const isEdit = !!initialData?.id;

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [loaded, setLoaded] = useState(!isEdit);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isEdit) {
      setForm({ ...EMPTY_FORM });
      setLoaded(true);
      return;
    }
    api
      .get(`/pengiriman/${initialData.id}`)
      .then((res) => {
        const d = res.data;
        setForm({
          nama: d.nama || "",
          pic: d.pic || "",
          no_telp: d.no_telp || "",
          non_aktif: !!d.non_aktif,
          alamat_jalan: d.alamat_jalan || "",
          alamat_kota: d.alamat_kota || "",
          alamat_kpos: d.alamat_kpos || "",
          alamat_provinsi: d.alamat_provinsi || "",
          alamat_negara: d.alamat_negara || "Indonesia",
        });
        setLoaded(true);
      })
      .catch((err) => {
        console.error("LOAD PENGIRIMAN DETAIL ERROR:", err);
        Swal.fire("Gagal", "Tidak bisa memuat data", "error");
        setLoaded(true);
      });
  }, [isEdit, initialData?.id]);

  const u = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  const handleSave = async () => {
    if (!form.nama.trim()) {
      Swal.fire("Validasi", "Nama wajib diisi", "warning");
      return;
    }
    if (!businessId) {
      Swal.fire("Error", "Business ID tidak ditemukan", "error");
      return;
    }

    try {
      setSaving(true);
      const payload = { business_id: businessId, ...form };
      if (isEdit) {
        await api.put(`/pengiriman/${initialData.id}`, payload);
      } else {
        await api.post("/pengiriman", payload);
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
      title: "Hapus Pengiriman?",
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
      await api.delete(`/pengiriman/${initialData.id}`);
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
      <div className="pgm-form-loading">
        <p>Memuat data...</p>
      </div>
    );
  }

  return (
    <div className="pgm-form">
      {/* Tab bar (1 tab saja) */}
      <div className="pgm-form-tabs">
        <button className="pgm-form-tab active">Pengiriman</button>
      </div>

      {/* Body */}
      <div className="pgm-form-body">
        <div className="pgm-form-content">
          <div className="pgm-tab-content">
            {/* Nama */}
            <div className="pgm-fr">
              <label className="pgm-fl">
                Nama <span className="pgm-req">*</span>
              </label>
              <div className="pgm-fv">
                <input
                  type="text"
                  value={form.nama}
                  onChange={(e) => u("nama", e.target.value)}
                  className="pgm-input-md"
                />
              </div>
            </div>

            {/* PIC */}
            <div className="pgm-fr">
              <label className="pgm-fl">PIC</label>
              <div className="pgm-fv">
                <input
                  type="text"
                  value={form.pic}
                  onChange={(e) => u("pic", e.target.value)}
                  className="pgm-input-md"
                />
              </div>
            </div>

            {/* No. Telp */}
            <div className="pgm-fr">
              <label className="pgm-fl">No. Telp</label>
              <div className="pgm-fv">
                <input
                  type="text"
                  value={form.no_telp}
                  onChange={(e) => u("no_telp", e.target.value)}
                  className="pgm-input-md"
                />
              </div>
            </div>

            {/* Alamat Pengiriman */}
            <div className="pgm-fr">
              <label className="pgm-fl">Alamat Pengiriman</label>
              <div className="pgm-fv pgm-alamat-block">
                <textarea
                  rows={3}
                  placeholder="Jalan"
                  value={form.alamat_jalan}
                  onChange={(e) => u("alamat_jalan", e.target.value)}
                  className="pgm-input-md"
                />
                <div className="pgm-inline-row">
                  <input
                    type="text"
                    placeholder="Kota"
                    value={form.alamat_kota}
                    onChange={(e) => u("alamat_kota", e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="K.Pos"
                    value={form.alamat_kpos}
                    onChange={(e) => u("alamat_kpos", e.target.value)}
                    style={{ maxWidth: 160 }}
                  />
                </div>
                <input
                  type="text"
                  placeholder="Provinsi"
                  value={form.alamat_provinsi}
                  onChange={(e) => u("alamat_provinsi", e.target.value)}
                  className="pgm-input-md"
                />
                <input
                  type="text"
                  placeholder="Negara"
                  value={form.alamat_negara}
                  onChange={(e) => u("alamat_negara", e.target.value)}
                  className="pgm-input-md"
                />
              </div>
            </div>

            {/* Non Aktif — hanya saat edit */}
            {isEdit && (
              <div className="pgm-fr">
                <label className="pgm-fl">Non Aktif</label>
                <div className="pgm-fv">
                  <label className="pgm-check-item">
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
        <div className="pgm-form-action-panel">
          <button
            className="pgm-action-btn pgm-action-save"
            onClick={handleSave}
            disabled={saving || deleting}
            title="Simpan"
          >
            {saving ? "..." : "💾"}
          </button>
          {isEdit && (
            <button
              className="pgm-action-btn pgm-action-delete"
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
