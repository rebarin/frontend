import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./PajakPage.css";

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

function formatPersentase(v) {
  const n = parseFloat(v);
  if (isNaN(n)) return "0%";
  return `${n}%`;
}

/* ========================================
   MAIN PAGE — multi-tab list + form
======================================== */
export default function PajakPage() {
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
    <div className="pjk-page">
      {/* Sub-tab bar */}
      <div className="pjk-subtab-bar">
        <button
          className={`pjk-subtab ${activeSubTab === "list" ? "active" : ""}`}
          onClick={() => setActiveSubTab("list")}
        >
          <span className="pjk-subtab-icon">📋</span>
        </button>
        {forms.map((f) => (
          <button
            key={f.id}
            className={`pjk-subtab ${activeSubTab === f.id ? "active-form" : ""}`}
            onClick={() => setActiveSubTab(f.id)}
          >
            {f.type === "edit" ? (f.data?.keterangan || "Edit Data") : "Data Baru"}
            <span
              className="pjk-subtab-close"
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
  const [tipeOptions, setTipeOptions] = useState([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef(null);

  const businessId = getBusinessId();

  // Load tipe pajak list untuk dropdown filter
  useEffect(() => {
    api
      .get("/pajak/tipe-list")
      .then((res) => setTipeOptions(res.data || []))
      .catch((err) => console.error("LOAD TIPE PAJAK ERROR:", err));
  }, []);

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
      if (tipeFilter !== "Semua") params.append("tipe", tipeFilter);
      const res = await api.get(`/pajak?${params}`);
      setItems(res.data || []);
    } catch (err) {
      console.error("LOAD PAJAK ERROR:", err);
    } finally {
      setLoading(false);
    }
  }, [businessId, tipeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  const filtered = items.filter((i) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (i.keterangan || "").toLowerCase().includes(q) ||
      (i.tipe_pajak || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="pjk-list">
      {/* Filter bar */}
      <div className="pjk-filter-bar">
        <div className="pjk-filter-wrap" ref={filterRef}>
          <button
            className="pjk-filter-chip"
            onClick={() => setFilterOpen((v) => !v)}
          >
            Tipe Pajak: {tipeFilter} <span className="pjk-chip-caret">▾</span>
          </button>
          {filterOpen && (
            <div className="pjk-filter-popover">
              <label className="pjk-radio-row">
                <input
                  type="radio"
                  name="pjk-tipe"
                  checked={tipeFilter === "Semua"}
                  onChange={() => {
                    setTipeFilter("Semua");
                    setFilterOpen(false);
                  }}
                />
                <span>Semua</span>
              </label>
              {tipeOptions.map((t) => (
                <label key={t} className="pjk-radio-row">
                  <input
                    type="radio"
                    name="pjk-tipe"
                    checked={tipeFilter === t}
                    onChange={() => {
                      setTipeFilter(t);
                      setFilterOpen(false);
                    }}
                  />
                  <span>{t}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="pjk-toolbar">
        <div className="pjk-toolbar-left">
          <button className="pjk-btn-add" onClick={onAdd} title="Tambah">
            ＋
          </button>
          <button className="pjk-btn-refresh" onClick={loadData} title="Refresh">
            ⟳
          </button>
        </div>
        <div className="pjk-toolbar-right">
          <button className="pjk-toolbar-icon" title="Cetak">🖨</button>
          <button className="pjk-toolbar-icon" title="Pengaturan">⚙</button>
          <div className="pjk-search-wrapper">
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pjk-search-input"
            />
            <span className="pjk-search-icon">🔍</span>
          </div>
          <span className="pjk-count">{filtered.length}</span>
        </div>
      </div>

      {/* Table */}
      <div className="pjk-table-wrap">
        <table className="pjk-tbl">
          <thead>
            <tr>
              <th>Keterangan</th>
              <th>Tipe Pajak</th>
              <th style={{ width: 140, textAlign: "right" }}>Persentase</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="3" className="pjk-tbl-empty">Memuat data...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="3" className="pjk-tbl-empty">Belum ada data</td></tr>
            ) : (
              filtered.map((item) => (
                <tr
                  key={item.id}
                  onDoubleClick={() => onEdit(item)}
                  className={item.non_aktif ? "pjk-row-inactive" : ""}
                >
                  <td>
                    {item.keterangan}
                    {item.non_aktif ? <span className="pjk-badge-inactive">Non Aktif</span> : null}
                  </td>
                  <td>{item.tipe_pajak}</td>
                  <td style={{ textAlign: "right" }}>{formatPersentase(item.persentase)}</td>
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
   SEARCHABLE SELECT — reusable (untuk akun perkiraan)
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
    <div className="pjk-ss-wrap" ref={wrapRef}>
      <div
        className="pjk-ss-input"
        onClick={() => setOpen((v) => !v)}
      >
        <span className={displayValue ? "pjk-ss-value" : "pjk-ss-placeholder"}>
          {displayValue || placeholder || "Cari/Pilih..."}
        </span>
        <span className="pjk-ss-icon">🔍</span>
      </div>
      {open && (
        <div className="pjk-ss-dropdown">
          <div className="pjk-ss-search-box">
            <input
              ref={inputRef}
              type="text"
              placeholder="Cari/Pilih..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="pjk-ss-search-icon">🔍</span>
          </div>
          <div className="pjk-ss-list">
            {filtered.length === 0 ? (
              <div className="pjk-ss-empty">Tidak ada data</div>
            ) : (
              filtered.map((opt) => (
                <div
                  key={opt.id}
                  className={`pjk-ss-option ${value === opt.id ? "selected" : ""}`}
                  onClick={() => {
                    onSelect(opt);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  {renderOption ? renderOption(opt) : (
                    <>
                      <div className="pjk-ss-opt-main">{opt.nama}</div>
                      <div className="pjk-ss-opt-sub">{opt.kode}</div>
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
  tipe_pajak: "",
  keterangan: "",
  persentase: "",
  akun_pajak_penjualan_id: "",
  akun_pajak_pembelian_id: "",
  non_aktif: false,
};

function FormView({ data: initialData, onSaved, onCancel }) {
  const businessId = getBusinessId();
  const isEdit = !!initialData?.id;

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [loaded, setLoaded] = useState(!isEdit);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Master data
  const [tipeOptions, setTipeOptions] = useState([]);
  const [akunOptions, setAkunOptions] = useState([]);

  // Load master data
  useEffect(() => {
    if (!businessId) return;
    Promise.all([
      api.get("/pajak/tipe-list"),
      api.get(`/pajak/akun-perkiraan?business_id=${businessId}`),
    ])
      .then(([tp, ak]) => {
        setTipeOptions(tp.data || []);
        setAkunOptions(ak.data || []);
      })
      .catch((err) => console.error("LOAD MASTER PAJAK ERROR:", err));
  }, [businessId]);

  // Load data existing (edit mode)
  useEffect(() => {
    if (!isEdit) {
      setForm({ ...EMPTY_FORM });
      setLoaded(true);
      return;
    }
    api
      .get(`/pajak/${initialData.id}`)
      .then((res) => {
        const d = res.data;
        setForm({
          tipe_pajak: d.tipe_pajak || "",
          keterangan: d.keterangan || "",
          persentase: d.persentase != null ? String(d.persentase) : "",
          akun_pajak_penjualan_id: d.akun_pajak_penjualan_id || "",
          akun_pajak_pembelian_id: d.akun_pajak_pembelian_id || "",
          non_aktif: !!d.non_aktif,
        });
        setLoaded(true);
      })
      .catch((err) => {
        console.error("LOAD PAJAK DETAIL ERROR:", err);
        Swal.fire("Gagal", "Tidak bisa memuat data pajak", "error");
        setLoaded(true);
      });
  }, [isEdit, initialData?.id]);

  const u = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  // Selected akun untuk display
  const selectedAkunJual = useMemo(
    () => akunOptions.find((o) => o.id === form.akun_pajak_penjualan_id),
    [akunOptions, form.akun_pajak_penjualan_id]
  );
  const selectedAkunBeli = useMemo(
    () => akunOptions.find((o) => o.id === form.akun_pajak_pembelian_id),
    [akunOptions, form.akun_pajak_pembelian_id]
  );

  const handleSave = async () => {
    if (!form.tipe_pajak) {
      Swal.fire("Validasi", "Tipe Pajak wajib dipilih", "warning");
      return;
    }
    if (!form.keterangan.trim()) {
      Swal.fire("Validasi", "Keterangan wajib diisi", "warning");
      return;
    }
    if (!form.akun_pajak_penjualan_id) {
      Swal.fire("Validasi", "Akun Pajak Penjualan wajib dipilih", "warning");
      return;
    }
    if (!form.akun_pajak_pembelian_id) {
      Swal.fire("Validasi", "Akun Pajak Pembelian wajib dipilih", "warning");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        business_id: businessId,
        tipe_pajak: form.tipe_pajak,
        keterangan: form.keterangan.trim(),
        persentase: parseFloat(form.persentase) || 0,
        akun_pajak_penjualan_id: form.akun_pajak_penjualan_id,
        akun_pajak_pembelian_id: form.akun_pajak_pembelian_id,
        non_aktif: form.non_aktif,
      };
      if (isEdit) {
        await api.put(`/pajak/${initialData.id}`, payload);
      } else {
        await api.post("/pajak", payload);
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
      title: "Hapus Pajak?",
      text: `Yakin ingin menghapus "${form.keterangan}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e53e3e",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    });
    if (!r.isConfirmed) return;

    try {
      setDeleting(true);
      await api.delete(`/pajak/${initialData.id}`);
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
      <div className="pjk-ss-opt-main">{opt.nama}</div>
      <div className="pjk-ss-opt-sub">
        <span>{opt.kode}</span>
        <span className="pjk-ss-opt-tipe">{opt.tipe_akun_label}</span>
      </div>
    </>
  );

  if (!loaded) {
    return (
      <div className="pjk-form-loading">
        <p>Memuat data...</p>
      </div>
    );
  }

  return (
    <div className="pjk-form">
      {/* Tab bar (1 tab saja) */}
      <div className="pjk-form-tabs">
        <button className="pjk-form-tab active">Pajak</button>
      </div>

      {/* Body */}
      <div className="pjk-form-body">
        <div className="pjk-form-content">
          <div className="pjk-tab-content">
            {/* Tipe Pajak */}
            <div className="pjk-fr">
              <label className="pjk-fl">
                Tipe Pajak <span className="pjk-req">*</span>
              </label>
              <div className="pjk-fv">
                <select
                  value={form.tipe_pajak}
                  onChange={(e) => u("tipe_pajak", e.target.value)}
                  className="pjk-select"
                >
                  <option value="">- Pilih Tipe Pajak -</option>
                  {tipeOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Keterangan */}
            <div className="pjk-fr">
              <label className="pjk-fl">
                Keterangan <span className="pjk-req">*</span>
              </label>
              <div className="pjk-fv">
                <input
                  type="text"
                  value={form.keterangan}
                  onChange={(e) => u("keterangan", e.target.value)}
                />
              </div>
            </div>

            {/* Persentase */}
            <div className="pjk-fr">
              <label className="pjk-fl">Persentase (%)</label>
              <div className="pjk-fv">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={form.persentase}
                  onChange={(e) => u("persentase", e.target.value)}
                  placeholder="0"
                  className="pjk-input-sm"
                />
              </div>
            </div>

            {/* Akun Pajak Penjualan */}
            <div className="pjk-fr">
              <label className="pjk-fl">
                Akun Pajak Penjualan <span className="pjk-req">*</span>
              </label>
              <div className="pjk-fv">
                <SearchableSelect
                  value={form.akun_pajak_penjualan_id}
                  displayValue={
                    selectedAkunJual
                      ? `${selectedAkunJual.kode} - ${selectedAkunJual.nama}`
                      : ""
                  }
                  placeholder="Cari/Pilih Akun Perkiraan..."
                  options={akunOptions}
                  onSelect={(opt) => u("akun_pajak_penjualan_id", opt.id)}
                  renderOption={renderAkunOption}
                />
              </div>
            </div>

            {/* Akun Pajak Pembelian */}
            <div className="pjk-fr">
              <label className="pjk-fl">
                Akun Pajak Pembelian <span className="pjk-req">*</span>
              </label>
              <div className="pjk-fv">
                <SearchableSelect
                  value={form.akun_pajak_pembelian_id}
                  displayValue={
                    selectedAkunBeli
                      ? `${selectedAkunBeli.kode} - ${selectedAkunBeli.nama}`
                      : ""
                  }
                  placeholder="Cari/Pilih Akun Perkiraan..."
                  options={akunOptions}
                  onSelect={(opt) => u("akun_pajak_pembelian_id", opt.id)}
                  renderOption={renderAkunOption}
                />
              </div>
            </div>

            {/* Non Aktif — hanya muncul saat edit */}
            {isEdit && (
              <div className="pjk-fr">
                <label className="pjk-fl">Non Aktif</label>
                <div className="pjk-fv">
                  <label className="pjk-check-item">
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
        <div className="pjk-form-action-panel">
          <button
            className="pjk-action-btn pjk-action-save"
            onClick={handleSave}
            disabled={saving || deleting}
            title="Simpan"
          >
            {saving ? "..." : "💾"}
          </button>
          {isEdit && (
            <button
              className="pjk-action-btn pjk-action-delete"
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
