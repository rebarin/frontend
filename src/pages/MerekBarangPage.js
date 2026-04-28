import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./MerekBarangPage.css";

function getBusinessId() {
  try {
    const saved = localStorage.getItem("activeBusiness");
    if (saved) return JSON.parse(saved).id;
  } catch {}
  return null;
}

export default function MerekBarangPage() {
  const [activeSubTab, setActiveSubTab] = useState("list"); // "list" | "form"
  const [formOpen, setFormOpen] = useState(false); // apakah tab form terbuka
  const [editData, setEditData] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Buka form Data Baru
  const handleAdd = () => {
    setEditData(null);
    setFormOpen(true);
    setActiveSubTab("form");
  };

  // Buka form Edit
  const handleEdit = (item) => {
    setEditData(item);
    setFormOpen(true);
    setActiveSubTab("form");
  };

  // ✅ Close form HANYA saat klik tombol ✕
  const handleCloseForm = () => {
    setEditData(null);
    setFormOpen(false);
    setActiveSubTab("list");
  };

  // Setelah berhasil simpan
  const handleSaved = () => {
    setEditData(null);
    setFormOpen(false);
    setActiveSubTab("list");
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="merek-page">
      {/* Sub-tab bar */}
      <div className="merek-subtab-bar">
        {/* Tab List — klik hanya pindah fokus, TIDAK close form */}
        <button
          className={`merek-subtab ${activeSubTab === "list" ? "active" : ""}`}
          onClick={() => setActiveSubTab("list")}
        >
          Merek Barang
        </button>

        {/* Tab Form — hanya muncul kalau formOpen === true */}
        {formOpen && (
          <button
            className={`merek-subtab ${activeSubTab === "form" ? "active-form" : ""}`}
            onClick={() => setActiveSubTab("form")}
          >
            {editData ? "Edit Data" : "Data Baru"}
            <span
              className="merek-subtab-close"
              onClick={(e) => {
                e.stopPropagation();
                handleCloseForm();
              }}
            >
              ✕
            </span>
          </button>
        )}
      </div>

      {/* Content — kedua view tetap mounted, toggle via display */}
      <div style={{ display: activeSubTab === "list" ? "block" : "none", flex: 1 }}>
        <ListView
          onAdd={handleAdd}
          onEdit={handleEdit}
          refreshKey={refreshKey}
        />
      </div>

      {formOpen && (
        <div style={{ display: activeSubTab === "form" ? "flex" : "none", flex: 1, flexDirection: "column" }}>
          <FormView
            key={editData?.id || "new"}
            data={editData}
            onSaved={handleSaved}
          />
        </div>
      )}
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
      const res = await api.get(`/merek-barang?business_id=${businessId}`);
      setItems(res.data || []);
    } catch (err) {
      console.error("LOAD MEREK BARANG ERROR:", err);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => { loadData(); }, [loadData, refreshKey]);

  const handleDelete = async (item) => {
    const result = await Swal.fire({
      title: "Hapus Merek Barang?",
      text: `Yakin ingin menghapus "${item.name}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e53e3e",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal"
    });

    if (!result.isConfirmed) return;

    try {
      await api.delete(`/merek-barang/${item.id}`);
      Swal.fire({ title: "Terhapus!", text: "Merek barang berhasil dihapus", icon: "success", timer: 1500, showConfirmButton: false });
      loadData();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal menghapus merek barang", "error");
    }
  };

  const filtered = items.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="merek-list">
      {/* Toolbar */}
      <div className="merek-toolbar">
        <div className="merek-toolbar-left">
          <button className="merek-btn-add" onClick={onAdd}>＋</button>
          <button className="merek-btn-refresh" onClick={loadData}>⟳</button>
        </div>
        <div className="merek-toolbar-right">
          <div className="merek-search-wrapper">
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="merek-search-input"
            />
            <span className="merek-search-icon">🔍</span>
          </div>
          <span className="merek-count">{filtered.length}</span>
        </div>
      </div>

      {/* Table */}
      <table className="merek-tbl">
        <thead>
          <tr>
            <th style={{ width: 40 }}>⇅</th>
            <th>Nama</th>
            <th style={{ width: 120 }}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan="3" className="merek-tbl-empty">Memuat data...</td>
            </tr>
          ) : filtered.length === 0 ? (
            <tr>
              <td colSpan="3" className="merek-tbl-empty">Belum ada data</td>
            </tr>
          ) : (
            filtered.map((item, idx) => (
              <tr key={item.id}>
                <td className="merek-tbl-num">{idx + 1}</td>
                <td>{item.name}</td>
                <td>
                  <div className="merek-actions">
                    <button className="merek-btn-edit" title="Edit" onClick={() => onEdit(item)}>✏️</button>
                    <button className="merek-btn-delete" title="Hapus" onClick={() => handleDelete(item)}>🗑️</button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

/* ========================================
   FORM VIEW (Add / Edit)
======================================== */
function FormView({ data, onSaved }) {
  const [name, setName] = useState(data?.name || "");
  const [saving, setSaving] = useState(false);
  const businessId = getBusinessId();

  const handleSave = async () => {
    if (!name.trim()) {
      Swal.fire("Validasi", "Nama merek barang wajib diisi", "warning");
      return;
    }

    if (!businessId) {
      Swal.fire("Error", "Business ID tidak ditemukan", "error");
      return;
    }

    try {
      setSaving(true);

      if (data?.id) {
        await api.put(`/merek-barang/${data.id}`, { name: name.trim() });
        Swal.fire({ title: "Tersimpan!", text: "Merek barang berhasil diperbarui", icon: "success", timer: 1500, showConfirmButton: false });
      } else {
        await api.post("/merek-barang", { name: name.trim(), business_id: businessId });
        Swal.fire({ title: "Tersimpan!", text: "Merek barang berhasil ditambahkan", icon: "success", timer: 1500, showConfirmButton: false });
      }

      onSaved();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal menyimpan merek barang", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="merek-form">
      <div className="merek-form-section">
        <h4 className="merek-form-title">Merek Barang</h4>

        <div className="merek-form-row">
          <label className="merek-form-label">
            Nama <span className="merek-required">*</span>
          </label>
          <input
            type="text"
            className="merek-form-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Masukkan nama merek barang"
            autoFocus
          />
        </div>
      </div>

      <div className="merek-form-footer">
        <button className="merek-btn-save" onClick={handleSave} disabled={saving}>
          {saving ? "Menyimpan..." : "💾 Simpan"}
        </button>
      </div>
    </div>
  );
}
