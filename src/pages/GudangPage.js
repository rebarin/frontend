import { useState, useEffect, useCallback, useRef } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./GudangPage.css";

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
export default function GudangPage() {
  // activeSubTab: "list" atau ID form tab ("new-<counter>" atau "edit-<id>")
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
    <div className="gdg-page">
      {/* Sub-tab bar */}
      <div className="gdg-subtab-bar">
        <button
          className={`gdg-subtab ${activeSubTab === "list" ? "active" : ""}`}
          onClick={() => setActiveSubTab("list")}
        >
          <span className="gdg-subtab-icon">📋</span>
        </button>
        {forms.map((f) => (
          <button
            key={f.id}
            className={`gdg-subtab ${activeSubTab === f.id ? "active-form" : ""}`}
            onClick={() => setActiveSubTab(f.id)}
          >
            {f.type === "edit" ? (f.data?.nama || "Edit Data") : "Data Baru"}
            <span
              className="gdg-subtab-close"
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
  const [statusFilter, setStatusFilter] = useState("semua"); // semua | aktif | nonaktif
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef(null);

  const businessId = getBusinessId();

  // Close dropdown saat klik di luar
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
      const res = await api.get(`/gudang?${params}`);
      setItems(res.data || []);
    } catch (err) {
      console.error("LOAD GUDANG ERROR:", err);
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
      (i.alamat_lengkap || "").toLowerCase().includes(q) ||
      (i.penanggung_jawab || "").toLowerCase().includes(q)
    );
  });

  const statusLabel =
    statusFilter === "semua" ? "Semua" : statusFilter === "aktif" ? "Aktif" : "Non Aktif";

  return (
    <div className="gdg-list">
      {/* Filter bar */}
      <div className="gdg-filter-bar">
        <div className="gdg-filter-wrap" ref={filterRef}>
          <button
            className="gdg-filter-chip"
            onClick={() => setFilterOpen((v) => !v)}
          >
            Non Aktif: {statusLabel} <span className="gdg-chip-caret">▾</span>
          </button>
          {filterOpen && (
            <div className="gdg-filter-popover">
              <label className="gdg-radio-row">
                <input
                  type="radio"
                  name="gdg-status"
                  checked={statusFilter === "semua"}
                  onChange={() => {
                    setStatusFilter("semua");
                    setFilterOpen(false);
                  }}
                />
                <span>Semua</span>
              </label>
              <label className="gdg-radio-row">
                <input
                  type="radio"
                  name="gdg-status"
                  checked={statusFilter === "aktif"}
                  onChange={() => {
                    setStatusFilter("aktif");
                    setFilterOpen(false);
                  }}
                />
                <span>Hanya Aktif</span>
              </label>
              <label className="gdg-radio-row">
                <input
                  type="radio"
                  name="gdg-status"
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
        <button
          className="gdg-filter-reset"
          title="Reset filter"
          onClick={() => setStatusFilter("semua")}
        >
          ▽
        </button>
      </div>

      {/* Toolbar */}
      <div className="gdg-toolbar">
        <div className="gdg-toolbar-left">
          <button className="gdg-btn-add" onClick={onAdd} title="Tambah">
            ＋
          </button>
          <button className="gdg-btn-refresh" onClick={loadData} title="Refresh">
            ⟳
          </button>
        </div>
        <div className="gdg-toolbar-right">
          <button className="gdg-toolbar-icon" title="Cetak">🖨</button>
          <button className="gdg-toolbar-icon" title="Pengaturan">⚙</button>
          <div className="gdg-search-wrapper">
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="gdg-search-input"
            />
            <span className="gdg-search-icon">🔍</span>
          </div>
          <span className="gdg-count">{filtered.length}</span>
        </div>
      </div>

      {/* Table */}
      <div className="gdg-table-wrap">
        <table className="gdg-tbl">
          <thead>
            <tr>
              <th style={{ width: "30%" }}>Nama</th>
              <th>Alamat</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="2" className="gdg-tbl-empty">Memuat data...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="2" className="gdg-tbl-empty">Belum ada data</td></tr>
            ) : (
              filtered.map((item) => (
                <tr
                  key={item.id}
                  onDoubleClick={() => onEdit(item)}
                  className={item.non_aktif ? "gdg-row-inactive" : ""}
                >
                  <td>
                    {item.nama}
                    {item.non_aktif ? <span className="gdg-badge-inactive">Non Aktif</span> : null}
                  </td>
                  <td>{item.alamat_lengkap || "-"}</td>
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
   FORM VIEW — 3 tab (Gudang, Alamat, Pengguna)
======================================== */
const EMPTY_FORM = {
  nama: "",
  deskripsi: "",
  penanggung_jawab: "",
  gudang_barang_rusak: false,
  non_aktif: false,
  akses_semua_pengguna: true,
  user_akses_ids: [],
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
  const [activeTab, setActiveTab] = useState("gudang"); // gudang | alamat | pengguna

  // User list untuk tab Pengguna
  const [userList, setUserList] = useState([]);

  // Load user list (untuk tab Pengguna)
  useEffect(() => {
    if (!businessId) return;
    api
      .get(`/gudang/users-in-business?business_id=${businessId}`)
      .then((res) => setUserList(res.data || []))
      .catch((err) => console.error("LOAD USERS ERROR:", err));
  }, [businessId]);

  // Load data existing (edit mode)
  useEffect(() => {
    if (!isEdit) {
      setForm({ ...EMPTY_FORM });
      setLoaded(true);
      return;
    }
    api
      .get(`/gudang/${initialData.id}`)
      .then((res) => {
        const d = res.data;
        setForm({
          nama: d.nama || "",
          deskripsi: d.deskripsi || "",
          penanggung_jawab: d.penanggung_jawab || "",
          gudang_barang_rusak: !!d.gudang_barang_rusak,
          non_aktif: !!d.non_aktif,
          akses_semua_pengguna: !!d.akses_semua_pengguna,
          user_akses_ids: d.user_akses_ids || [],
          alamat_jalan: d.alamat_jalan || "",
          alamat_kota: d.alamat_kota || "",
          alamat_kpos: d.alamat_kpos || "",
          alamat_provinsi: d.alamat_provinsi || "",
          alamat_negara: d.alamat_negara || "Indonesia",
        });
        setLoaded(true);
      })
      .catch((err) => {
        console.error("LOAD GUDANG DETAIL ERROR:", err);
        Swal.fire("Gagal", "Tidak bisa memuat data gudang", "error");
        setLoaded(true);
      });
  }, [isEdit, initialData?.id]);

  const u = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  const toggleUserAkses = (userId) => {
    setForm((p) => {
      const ids = p.user_akses_ids.includes(userId)
        ? p.user_akses_ids.filter((x) => x !== userId)
        : [...p.user_akses_ids, userId];
      return { ...p, user_akses_ids: ids };
    });
  };

  const handleSave = async () => {
    if (!form.nama.trim()) {
      Swal.fire("Validasi", "Nama gudang wajib diisi", "warning");
      setActiveTab("gudang");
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
        ...form,
      };
      if (isEdit) {
        await api.put(`/gudang/${initialData.id}`, payload);
      } else {
        await api.post("/gudang", payload);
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
      title: "Hapus Gudang?",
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
      await api.delete(`/gudang/${initialData.id}`);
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
      <div className="gdg-form-loading">
        <p>Memuat data...</p>
      </div>
    );
  }

  return (
    <div className="gdg-form">
      {/* Tab bar di atas form */}
      <div className="gdg-form-tabs">
        <button
          className={`gdg-form-tab ${activeTab === "gudang" ? "active" : ""}`}
          onClick={() => setActiveTab("gudang")}
        >
          Gudang
        </button>
        <button
          className={`gdg-form-tab ${activeTab === "alamat" ? "active" : ""}`}
          onClick={() => setActiveTab("alamat")}
        >
          Alamat
        </button>
        <button
          className={`gdg-form-tab ${activeTab === "pengguna" ? "active" : ""}`}
          onClick={() => setActiveTab("pengguna")}
        >
          Pengguna
        </button>
      </div>

      {/* Body */}
      <div className="gdg-form-body">
        <div className="gdg-form-content">
          {/* TAB: Gudang */}
          {activeTab === "gudang" && (
            <div className="gdg-tab-content">
              <div className="gdg-fr">
                <label className="gdg-fl">Nama <span className="gdg-req">*</span></label>
                <div className="gdg-fv">
                  <input
                    type="text"
                    value={form.nama}
                    onChange={(e) => u("nama", e.target.value)}
                    className="gdg-input-lg"
                  />
                </div>
              </div>

              <div className="gdg-fr">
                <label className="gdg-fl">Deskripsi</label>
                <div className="gdg-fv">
                  <textarea
                    rows={4}
                    value={form.deskripsi}
                    onChange={(e) => u("deskripsi", e.target.value)}
                    className="gdg-input-lg"
                  />
                </div>
              </div>

              <div className="gdg-fr">
                <label className="gdg-fl">Penanggung Jawab</label>
                <div className="gdg-fv">
                  <input
                    type="text"
                    value={form.penanggung_jawab}
                    onChange={(e) => u("penanggung_jawab", e.target.value)}
                    className="gdg-input-md"
                  />
                </div>
              </div>

              <div className="gdg-fr">
                <label className="gdg-fl">Gudang Barang Rusak</label>
                <div className="gdg-fv">
                  <label className="gdg-check-item">
                    <input
                      type="checkbox"
                      checked={form.gudang_barang_rusak}
                      onChange={(e) => u("gudang_barang_rusak", e.target.checked)}
                    />
                    <span>Ya. Merupakan gudang penyimpanan barang rusak</span>
                  </label>
                </div>
              </div>

              {/* Non Aktif hanya muncul di mode edit */}
              {isEdit && (
                <div className="gdg-fr">
                  <label className="gdg-fl">Non Aktif</label>
                  <div className="gdg-fv">
                    <label className="gdg-check-item">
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
          )}

          {/* TAB: Alamat */}
          {activeTab === "alamat" && (
            <div className="gdg-tab-content">
              <div className="gdg-fr">
                <label className="gdg-fl">Alamat</label>
                <div className="gdg-fv gdg-alamat-block">
                  <textarea
                    rows={3}
                    placeholder="Jalan"
                    value={form.alamat_jalan}
                    onChange={(e) => u("alamat_jalan", e.target.value)}
                    className="gdg-input-lg"
                  />
                  <div className="gdg-inline-row">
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
                    className="gdg-input-lg"
                  />
                  <input
                    type="text"
                    placeholder="Negara"
                    value={form.alamat_negara}
                    onChange={(e) => u("alamat_negara", e.target.value)}
                    className="gdg-input-lg"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB: Pengguna */}
          {activeTab === "pengguna" && (
            <div className="gdg-tab-content">
              <h3 className="gdg-section-title-plain">Akses Pengguna</h3>
              <div className="gdg-user-list">
                <label className="gdg-check-item">
                  <input
                    type="checkbox"
                    checked={form.akses_semua_pengguna}
                    onChange={(e) => u("akses_semua_pengguna", e.target.checked)}
                  />
                  <span>Semua Pengguna</span>
                </label>

                {!form.akses_semua_pengguna && (
                  <div className="gdg-user-grid">
                    {userList.length === 0 ? (
                      <p className="gdg-empty-inline">Tidak ada user dalam business ini</p>
                    ) : (
                      userList.map((u_) => (
                        <label key={u_.id} className="gdg-check-item">
                          <input
                            type="checkbox"
                            checked={form.user_akses_ids.includes(u_.id)}
                            onChange={() => toggleUserAkses(u_.id)}
                          />
                          <span>
                            {u_.first_name || u_.username}
                            {u_.last_name ? ` ${u_.last_name}` : ""}
                            <span className="gdg-user-email"> ({u_.email})</span>
                          </span>
                        </label>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Panel aksi kanan */}
        <div className="gdg-form-action-panel">
          <button
            className="gdg-action-btn gdg-action-save"
            onClick={handleSave}
            disabled={saving || deleting}
            title="Simpan"
          >
            {saving ? "..." : "💾"}
          </button>
          {isEdit && (
            <button
              className="gdg-action-btn gdg-action-delete"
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
