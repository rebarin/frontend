import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./FobPage.css";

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
export default function FobPage() {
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
    <div className="fob-page">
      {/* Sub-tab bar */}
      <div className="fob-subtab-bar">
        <button
          className={`fob-subtab ${activeSubTab === "list" ? "active" : ""}`}
          onClick={() => setActiveSubTab("list")}
        >
          <span className="fob-subtab-icon">📋</span>
        </button>
        {forms.map((f) => (
          <button
            key={f.id}
            className={`fob-subtab ${activeSubTab === f.id ? "active-form" : ""}`}
            onClick={() => setActiveSubTab(f.id)}
          >
            {f.type === "edit" ? (f.data?.nama || "Edit Data") : "Data Baru"}
            <span
              className="fob-subtab-close"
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

  const businessId = getBusinessId();

  const loadData = useCallback(async () => {
    if (!businessId) return;
    try {
      setLoading(true);
      const res = await api.get(`/fob?business_id=${businessId}`);
      setItems(res.data || []);
    } catch (err) {
      console.error("LOAD FOB ERROR:", err);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  const filtered = items.filter((i) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (i.nama || "").toLowerCase().includes(q);
  });

  return (
    <div className="fob-list">
      {/* Toolbar */}
      <div className="fob-toolbar">
        <div className="fob-toolbar-left">
          <button className="fob-btn-add" onClick={onAdd} title="Tambah">
            ＋
          </button>
          <button className="fob-btn-refresh" onClick={loadData} title="Refresh">
            ⟳
          </button>
        </div>
        <div className="fob-toolbar-right">
          <button className="fob-toolbar-icon" title="Cetak">🖨</button>
          <div className="fob-search-wrapper">
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="fob-search-input"
            />
            <span className="fob-search-icon">🔍</span>
          </div>
          <span className="fob-count">{filtered.length}</span>
        </div>
      </div>

      {/* Table */}
      <div className="fob-table-wrap">
        <table className="fob-tbl">
          <thead>
            <tr>
              <th style={{ textAlign: "center" }}>Nama</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="fob-tbl-empty">Memuat data...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td className="fob-tbl-empty">Belum ada data</td></tr>
            ) : (
              filtered.map((item) => (
                <tr
                  key={item.id}
                  onDoubleClick={() => onEdit(item)}
                >
                  <td style={{ textAlign: "center" }}>{item.nama}</td>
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
function FormView({ data: initialData, onSaved, onCancel }) {
  const businessId = getBusinessId();
  const isEdit = !!initialData?.id;

  const [nama, setNama] = useState("");
  const [loaded, setLoaded] = useState(!isEdit);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isEdit) {
      setNama("");
      setLoaded(true);
      return;
    }
    api
      .get(`/fob/${initialData.id}`)
      .then((res) => {
        setNama(res.data.nama || "");
        setLoaded(true);
      })
      .catch((err) => {
        console.error("LOAD FOB DETAIL ERROR:", err);
        Swal.fire("Gagal", "Tidak bisa memuat data", "error");
        setLoaded(true);
      });
  }, [isEdit, initialData?.id]);

  const handleSave = async () => {
    if (!nama.trim()) {
      Swal.fire("Validasi", "Nama FOB wajib diisi", "warning");
      return;
    }
    if (!businessId) {
      Swal.fire("Error", "Business ID tidak ditemukan", "error");
      return;
    }

    try {
      setSaving(true);
      const payload = { business_id: businessId, nama: nama.trim() };
      if (isEdit) {
        await api.put(`/fob/${initialData.id}`, payload);
      } else {
        await api.post("/fob", payload);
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
      title: "Hapus FOB?",
      text: `Yakin ingin menghapus "${nama}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e53e3e",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    });
    if (!r.isConfirmed) return;

    try {
      setDeleting(true);
      await api.delete(`/fob/${initialData.id}`);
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
      <div className="fob-form-loading">
        <p>Memuat data...</p>
      </div>
    );
  }

  return (
    <div className="fob-form">
      {/* Tab bar (1 tab saja) */}
      <div className="fob-form-tabs">
        <button className="fob-form-tab active">FOB</button>
      </div>

      {/* Body */}
      <div className="fob-form-body">
        <div className="fob-form-content">
          <div className="fob-tab-content">
            {/* Nama */}
            <div className="fob-fr">
              <label className="fob-fl">
                Nama <span className="fob-req">*</span>
              </label>
              <div className="fob-fv">
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="fob-input-md"
                  autoFocus
                />
              </div>
            </div>
          </div>
        </div>

        {/* Panel aksi kanan */}
        <div className="fob-form-action-panel">
          <button
            className="fob-action-btn fob-action-save"
            onClick={handleSave}
            disabled={saving || deleting}
            title="Simpan"
          >
            {saving ? "..." : "💾"}
          </button>
          {isEdit && (
            <button
              className="fob-action-btn fob-action-delete"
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
