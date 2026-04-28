import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./GajiTunjanganPage.css";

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
export default function GajiTunjanganPage() {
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
    <div className="gtj-page">
      {/* Sub-tab bar */}
      <div className="gtj-subtab-bar">
        <button
          className={`gtj-subtab ${activeSubTab === "list" ? "active" : ""}`}
          onClick={() => setActiveSubTab("list")}
        >
          <span className="gtj-subtab-icon">📋</span>
        </button>
        {forms.map((f) => (
          <button
            key={f.id}
            className={`gtj-subtab ${activeSubTab === f.id ? "active-form" : ""}`}
            onClick={() => setActiveSubTab(f.id)}
          >
            {f.type === "edit" ? (f.data?.nama || "Edit Data") : "Data Baru"}
            <span
              className="gtj-subtab-close"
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
  const [tipeFilter, setTipeFilter] = useState("Semua");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [tipeOptions, setTipeOptions] = useState([]);
  const [tipeFilterOpen, setTipeFilterOpen] = useState(false);
  const [statusFilterOpen, setStatusFilterOpen] = useState(false);

  const tipeFilterRef = useRef(null);
  const statusFilterRef = useRef(null);
  const businessId = getBusinessId();

  // Load tipe list
  useEffect(() => {
    api
      .get("/gaji-tunjangan/tipe-list")
      .then((res) => setTipeOptions(res.data || []))
      .catch((err) => console.error("LOAD TIPE ERROR:", err));
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (tipeFilterRef.current && !tipeFilterRef.current.contains(e.target)) {
        setTipeFilterOpen(false);
      }
      if (statusFilterRef.current && !statusFilterRef.current.contains(e.target)) {
        setStatusFilterOpen(false);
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
      if (tipeFilter !== "Semua") params.append("tipe", tipeFilter);
      if (statusFilter !== "semua") params.append("status", statusFilter);
      const res = await api.get(`/gaji-tunjangan?${params}`);
      setItems(res.data || []);
    } catch (err) {
      console.error("LOAD GAJI TUNJANGAN ERROR:", err);
    } finally {
      setLoading(false);
    }
  }, [businessId, tipeFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  const filtered = items.filter((i) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (i.nama || "").toLowerCase().includes(q) ||
      (i.tipe_gaji_tunjangan || "").toLowerCase().includes(q)
    );
  });

  const statusLabel =
    statusFilter === "semua" ? "Semua" : statusFilter === "aktif" ? "Aktif" : "Non Aktif";

  return (
    <div className="gtj-list">
      {/* Filter bar */}
      <div className="gtj-filter-bar">
        {/* Filter Tipe */}
        <div className="gtj-filter-wrap" ref={tipeFilterRef}>
          <button
            className="gtj-filter-chip"
            onClick={() => setTipeFilterOpen((v) => !v)}
          >
            Tipe Gaji/Tunjangan: {tipeFilter === "Semua" ? "Semua" : tipeFilter.substring(0, 30) + (tipeFilter.length > 30 ? "..." : "")}
            <span className="gtj-chip-caret">▾</span>
          </button>
          {tipeFilterOpen && (
            <div className="gtj-filter-popover gtj-popover-wide">
              <label className="gtj-radio-row">
                <input
                  type="radio"
                  name="gtj-tipe"
                  checked={tipeFilter === "Semua"}
                  onChange={() => {
                    setTipeFilter("Semua");
                    setTipeFilterOpen(false);
                  }}
                />
                <span>Semua</span>
              </label>
              {tipeOptions.map((t) => (
                <label key={t} className="gtj-radio-row">
                  <input
                    type="radio"
                    name="gtj-tipe"
                    checked={tipeFilter === t}
                    onChange={() => {
                      setTipeFilter(t);
                      setTipeFilterOpen(false);
                    }}
                  />
                  <span>{t}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Filter Non Aktif */}
        <div className="gtj-filter-wrap" ref={statusFilterRef}>
          <button
            className="gtj-filter-chip"
            onClick={() => setStatusFilterOpen((v) => !v)}
          >
            Non Aktif: {statusLabel} <span className="gtj-chip-caret">▾</span>
          </button>
          {statusFilterOpen && (
            <div className="gtj-filter-popover">
              <label className="gtj-radio-row">
                <input
                  type="radio"
                  name="gtj-status"
                  checked={statusFilter === "semua"}
                  onChange={() => {
                    setStatusFilter("semua");
                    setStatusFilterOpen(false);
                  }}
                />
                <span>Semua</span>
              </label>
              <label className="gtj-radio-row">
                <input
                  type="radio"
                  name="gtj-status"
                  checked={statusFilter === "aktif"}
                  onChange={() => {
                    setStatusFilter("aktif");
                    setStatusFilterOpen(false);
                  }}
                />
                <span>Hanya Aktif</span>
              </label>
              <label className="gtj-radio-row">
                <input
                  type="radio"
                  name="gtj-status"
                  checked={statusFilter === "nonaktif"}
                  onChange={() => {
                    setStatusFilter("nonaktif");
                    setStatusFilterOpen(false);
                  }}
                />
                <span>Hanya Non Aktif</span>
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="gtj-toolbar">
        <div className="gtj-toolbar-left">
          <button className="gtj-btn-add" onClick={onAdd} title="Tambah">
            ＋
          </button>
          <button className="gtj-btn-refresh" onClick={loadData} title="Refresh">
            ⟳
          </button>
        </div>
        <div className="gtj-toolbar-right">
          <button className="gtj-toolbar-icon" title="Cetak">🖨</button>
          <div className="gtj-search-wrapper">
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="gtj-search-input"
            />
            <span className="gtj-search-icon">🔍</span>
          </div>
          <span className="gtj-count">{filtered.length}</span>
        </div>
      </div>

      {/* Table */}
      <div className="gtj-table-wrap">
        <table className="gtj-tbl">
          <thead>
            <tr>
              <th style={{ width: "30%" }}>Nama</th>
              <th>Tipe Gaji/Tunjangan</th>
              <th style={{ width: 100 }}>Non Aktif</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="3" className="gtj-tbl-empty">Memuat data...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="3" className="gtj-tbl-empty">Belum ada data</td></tr>
            ) : (
              filtered.map((item) => (
                <tr
                  key={item.id}
                  onDoubleClick={() => onEdit(item)}
                  className={item.non_aktif ? "gtj-row-inactive" : ""}
                >
                  <td>{item.nama}</td>
                  <td>{item.tipe_gaji_tunjangan}</td>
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
   SEARCHABLE SELECT — reusable untuk Akun Beban
======================================== */
function SearchableSelect({ value, displayValue, placeholder, options, onSelect, renderOption }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const filtered = useMemo(() => {
    if (!search) return options;
    const q = search.toLowerCase();
    return options.filter(
      (o) =>
        (o.nama || "").toLowerCase().includes(q) ||
        (o.kode || "").toLowerCase().includes(q)
    );
  }, [options, search]);

  return (
    <div className="gtj-ss-wrap" ref={wrapRef}>
      <div
        className="gtj-ss-input"
        onClick={() => setOpen((v) => !v)}
      >
        <span className={displayValue ? "gtj-ss-value" : "gtj-ss-placeholder"}>
          {displayValue || placeholder || "Cari/Pilih..."}
        </span>
        <span className="gtj-ss-icon">🔍</span>
      </div>
      {open && (
        <div className="gtj-ss-dropdown">
          <div className="gtj-ss-search-box">
            <input
              ref={inputRef}
              type="text"
              placeholder="Cari/Pilih..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="gtj-ss-search-icon">🔍</span>
          </div>
          <div className="gtj-ss-list">
            {filtered.length === 0 ? (
              <div className="gtj-ss-empty">Tidak ada data</div>
            ) : (
              filtered.map((opt) => (
                <div
                  key={opt.id}
                  className={`gtj-ss-option ${value === opt.id ? "selected" : ""}`}
                  onClick={() => {
                    onSelect(opt);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  {renderOption ? renderOption(opt) : (
                    <>
                      <div className="gtj-ss-opt-main">{opt.nama}</div>
                      <div className="gtj-ss-opt-sub">{opt.kode}</div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================================
   FORM VIEW
======================================== */
const EMPTY_FORM = {
  nama: "",
  tipe_gaji_tunjangan: "Gaji/Pensiun atau THT/JHT",
  akun_beban_id: "",
  non_aktif: false,
};

function FormView({ data: initialData, onSaved, onCancel }) {
  const businessId = getBusinessId();
  const isEdit = !!initialData?.id;

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [loaded, setLoaded] = useState(!isEdit);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [tipeOptions, setTipeOptions] = useState([]);
  const [akunOptions, setAkunOptions] = useState([]);

  // Load master data
  useEffect(() => {
    if (!businessId) return;
    Promise.all([
      api.get("/gaji-tunjangan/tipe-list"),
      api.get(`/gaji-tunjangan/akun-perkiraan?business_id=${businessId}`),
    ])
      .then(([tp, ak]) => {
        setTipeOptions(tp.data || []);
        setAkunOptions(ak.data || []);
      })
      .catch((err) => console.error("LOAD MASTER ERROR:", err));
  }, [businessId]);

  // Load data existing (edit mode)
  useEffect(() => {
    if (!isEdit) {
      setForm({ ...EMPTY_FORM });
      setLoaded(true);
      return;
    }
    api
      .get(`/gaji-tunjangan/${initialData.id}`)
      .then((res) => {
        const d = res.data;
        setForm({
          nama: d.nama || "",
          tipe_gaji_tunjangan: d.tipe_gaji_tunjangan || "Gaji/Pensiun atau THT/JHT",
          akun_beban_id: d.akun_beban_id || "",
          non_aktif: !!d.non_aktif,
        });
        setLoaded(true);
      })
      .catch((err) => {
        console.error("LOAD GAJI TUNJANGAN DETAIL ERROR:", err);
        Swal.fire("Gagal", "Tidak bisa memuat data", "error");
        setLoaded(true);
      });
  }, [isEdit, initialData?.id]);

  const u = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  const selectedAkun = useMemo(
    () => akunOptions.find((o) => o.id === form.akun_beban_id),
    [akunOptions, form.akun_beban_id]
  );

  const handleSave = async () => {
    if (!form.nama.trim()) {
      Swal.fire("Validasi", "Nama wajib diisi", "warning");
      return;
    }
    if (!form.tipe_gaji_tunjangan) {
      Swal.fire("Validasi", "Tipe Gaji/Tunjangan wajib dipilih", "warning");
      return;
    }
    if (!form.akun_beban_id) {
      Swal.fire("Validasi", "Akun Beban wajib dipilih", "warning");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        business_id: businessId,
        nama: form.nama.trim(),
        tipe_gaji_tunjangan: form.tipe_gaji_tunjangan,
        akun_beban_id: form.akun_beban_id,
        non_aktif: form.non_aktif,
      };
      if (isEdit) {
        await api.put(`/gaji-tunjangan/${initialData.id}`, payload);
      } else {
        await api.post("/gaji-tunjangan", payload);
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
      title: "Hapus Gaji/Tunjangan?",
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
      await api.delete(`/gaji-tunjangan/${initialData.id}`);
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

  const renderAkunOption = (opt) => (
    <>
      <div className="gtj-ss-opt-main">{opt.nama}</div>
      <div className="gtj-ss-opt-sub">
        <span>{opt.kode}</span>
        <span className="gtj-ss-opt-tipe">{opt.tipe_akun_label}</span>
      </div>
    </>
  );

  if (!loaded) {
    return (
      <div className="gtj-form-loading">
        <p>Memuat data...</p>
      </div>
    );
  }

  return (
    <div className="gtj-form">
      {/* Tab bar (1 tab saja) */}
      <div className="gtj-form-tabs">
        <button className="gtj-form-tab active">Gaji/Tunjangan</button>
      </div>

      {/* Body */}
      <div className="gtj-form-body">
        <div className="gtj-form-content">
          <div className="gtj-tab-content">
            {/* Nama */}
            <div className="gtj-fr">
              <label className="gtj-fl">
                Nama <span className="gtj-req">*</span>
              </label>
              <div className="gtj-fv">
                <input
                  type="text"
                  value={form.nama}
                  onChange={(e) => u("nama", e.target.value)}
                  className="gtj-input-md"
                />
              </div>
            </div>

            {/* Tipe Gaji/Tunjangan */}
            <div className="gtj-fr">
              <label className="gtj-fl">Tipe Gaji/Tunjangan</label>
              <div className="gtj-fv">
                <select
                  value={form.tipe_gaji_tunjangan}
                  onChange={(e) => u("tipe_gaji_tunjangan", e.target.value)}
                  className="gtj-select"
                >
                  {tipeOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Bayar/Potong — display only */}
            <div className="gtj-fr">
              <label className="gtj-fl">Bayar/Potong</label>
              <div className="gtj-fv">
                <input
                  type="text"
                  value="Bulanan"
                  readOnly
                  className="gtj-input-md gtj-input-readonly"
                />
              </div>
            </div>

            {/* Akun Beban */}
            <div className="gtj-fr">
              <label className="gtj-fl">
                Akun Beban <span className="gtj-req">*</span>
              </label>
              <div className="gtj-fv">
                <SearchableSelect
                  value={form.akun_beban_id}
                  displayValue={
                    selectedAkun ? `${selectedAkun.kode} - ${selectedAkun.nama}` : ""
                  }
                  placeholder="Cari/Pilih Akun Perkiraan..."
                  options={akunOptions}
                  onSelect={(opt) => u("akun_beban_id", opt.id)}
                  renderOption={renderAkunOption}
                />
              </div>
            </div>

            {/* Non Aktif — hanya saat edit */}
            {isEdit && (
              <div className="gtj-fr">
                <label className="gtj-fl">Non Aktif</label>
                <div className="gtj-fv">
                  <label className="gtj-check-item">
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
        <div className="gtj-form-action-panel">
          <button
            className="gtj-action-btn gtj-action-save"
            onClick={handleSave}
            disabled={saving || deleting}
            title="Simpan"
          >
            {saving ? "..." : "💾"}
          </button>
          {isEdit && (
            <button
              className="gtj-action-btn gtj-action-delete"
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
