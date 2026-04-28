import { useState, useEffect, useCallback, useRef } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./PenerimaanPage.css";
import DokumenPenerimaanModal from "../components/DokumenPenerimaanModal";

function getBusinessId() {
  try {
    const s = localStorage.getItem("activeBusiness");
    if (s) return JSON.parse(s).id;
  } catch {}
  return null;
}

function formatCurrency(v) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(v || 0);
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "-";
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yy = d.getFullYear();
    return `${dd}/${mm}/${yy}`;
  } catch {
    return "-";
  }
}

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

/* ========================================
   MAIN PAGE — struktur sub-tab (list + form)
======================================== */
export default function PenerimaanPage() {
  const [activeSubTab, setActiveSubTab] = useState("list");
  const [formOpen, setFormOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleAdd = () => {
    setEditData(null);
    setFormOpen(true);
    setActiveSubTab("form");
  };

  const handleEdit = (item) => {
    setEditData(item);
    setFormOpen(true);
    setActiveSubTab("form");
  };

  const handleCloseForm = () => {
    setEditData(null);
    setFormOpen(false);
    setActiveSubTab("list");
  };

  const handleSaved = () => {
    setEditData(null);
    setFormOpen(false);
    setActiveSubTab("list");
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="pnr-page">
      {/* Sub-tab bar */}
      <div className="pnr-subtab-bar">
        <button
  className={`pnr-subtab ${activeSubTab === "list" ? "pnr-subtab--active" : ""}`}
  onClick={() => setActiveSubTab("list")}
>
  Penerimaan
</button>

        {formOpen && (
          <button
            className={`pnr-subtab ${activeSubTab === "form" ? "pnr-subtab--active" : ""}`}
            onClick={() => setActiveSubTab("form")}
          >
            {editData ? `Edit #${editData.nomor || "..."}` : "Data Baru"}
            <span
              className="pnr-subtab-close"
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

      {/* Content area */}
      <div className="pnr-content">
        {/* List — always mounted, hidden when form active */}
        <div style={{ display: activeSubTab === "list" ? "flex" : "none", flex: 1, flexDirection: "column", overflow: "hidden" }}>
          <ListView
            key={refreshKey}
            onAdd={handleAdd}
            onEdit={handleEdit}
            onRefresh={() => setRefreshKey((k) => k + 1)}
          />
        </div>

        {/* Form — mounted when open */}
        {formOpen && (
          <div style={{ display: activeSubTab === "form" ? "flex" : "none", flex: 1, flexDirection: "column", overflow: "hidden" }}>
            <FormView
              data={editData}
              onSaved={handleSaved}
              onCancel={handleCloseForm}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================
   SEARCHABLE SELECT — reusable dropdown
======================================== */
function SearchableSelect({ value, displayValue, options, onSelect, placeholder, disabled, renderOption }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const inputRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = options.filter((o) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (o.nama || "").toLowerCase().includes(q) ||
      (o.kode || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className={`pnr-ss-wrap ${disabled ? "pnr-ss-wrap--disabled" : ""}`} ref={wrapRef}>
      <div
        className={`pnr-ss-trigger ${open ? "pnr-ss-trigger--open" : ""} ${disabled ? "disabled" : ""}`}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span className={displayValue ? "pnr-ss-value" : "pnr-ss-placeholder"}>
          {displayValue || placeholder || "Cari/Pilih..."}
        </span>
        <span className="pnr-ss-icon">🔍</span>
      </div>
      {open && (
        <div className="pnr-ss-dropdown">
          <div className="pnr-ss-search-box">
            <input
              ref={inputRef}
              type="text"
              placeholder="Cari/Pilih..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="pnr-ss-search-icon">🔍</span>
          </div>
          <div className="pnr-ss-list">
            {filtered.length === 0 ? (
              <div className="pnr-ss-empty">Tidak ada data</div>
            ) : (
              filtered.map((opt) => (
                <div
                  key={opt.id}
                  className={`pnr-ss-option ${value === opt.id ? "selected" : ""}`}
                  onClick={() => {
                    onSelect(opt);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  {renderOption ? renderOption(opt) : (
                    <>
                      <div className="pnr-ss-opt-main">{opt.nama}</div>
                      <div className="pnr-ss-opt-sub">{opt.kode}</div>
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
  tanggal: todayISO(),
  akun_kas_bank_id: "",
  no_bukti_auto: true,
  penomoran_id: "",
  nomor_manual: "",
  no_cek: "",
  pemberi: "",
  catatan: "",
  rincian: [],
};

function FormView({ data: initialData, onSaved, onCancel }) {
  const businessId = getBusinessId();
  const isEdit = !!(initialData && initialData.id);

  // Form state
  const [form, setForm] = useState(EMPTY_FORM);
  const [savedId, setSavedId] = useState(null); // id setelah simpan pertama (untuk dokumen)

  // Dropdown options
  const [akunKasOptions, setAkunKasOptions] = useState([]);
  const [penomoranOptions, setPenomoranOptions] = useState([]);
  const [akunRincianOptions, setAkunRincianOptions] = useState([]);
  const [akunRincianSearch, setAkunRincianSearch] = useState("");
  const akunRincianTimer = useRef(null);

  // UI state
  const [activeTab, setActiveTab] = useState("rincian"); // rincian | info
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewNomor, setPreviewNomor] = useState("");

  // Dokumen modal
  const [dokumenModalOpen, setDokumenModalOpen] = useState(false);

  /* ---- Load dropdown options ---- */
  useEffect(() => {
    if (!businessId) return;
    const headers = { "x-business-id": businessId };

    api.get("/penerimaan/akun-kas-bank", { headers })
      .then((r) => setAkunKasOptions(r.data || []))
      .catch(() => {});

    api.get("/penerimaan/penomoran-list", { headers })
      .then((r) => setPenomoranOptions(r.data || []))
      .catch(() => {});
  }, [businessId]);

  /* ---- Load edit data ---- */
  useEffect(() => {
    if (!isEdit || !initialData?.id) return;
    setLoading(true);
    api.get(`/penerimaan/${initialData.id}`, {
      headers: { "x-business-id": businessId },
    })
      .then((r) => {
        const d = r.data;
        setForm({
          tanggal: d.tanggal ? d.tanggal.split("T")[0] : todayISO(),
          akun_kas_bank_id: d.akun_kas_bank_id || "",
          no_bukti_auto: false, // saat edit, nomor sudah ada
          penomoran_id: d.penomoran_id || "",
          nomor_manual: d.nomor || "",
          no_cek: d.no_cek || "",
          pemberi: d.pemberi || "",
          catatan: d.catatan || "",
          rincian: (d.rincian || []).map((rin) => ({
            id: rin.id,
            akun_id: rin.akun_id,
            akun_kode: rin.akun_kode,
            akun_nama: rin.akun_nama,
            nilai: rin.nilai || 0,
          })),
        });
        setSavedId(d.id);
      })
      .catch(() => {
        Swal.fire("Error", "Gagal memuat data penerimaan", "error");
      })
      .finally(() => setLoading(false));
  }, [isEdit, initialData, businessId]);

  /* ---- Preview nomor otomatis ---- */
  useEffect(() => {
    if (!form.no_bukti_auto || !form.penomoran_id || isEdit) return;
    api.get(`/penerimaan/preview-nomor/${form.penomoran_id}`, {
      headers: { "x-business-id": businessId },
    })
      .then((r) => setPreviewNomor(r.data?.preview || ""))
      .catch(() => setPreviewNomor(""));
  }, [form.no_bukti_auto, form.penomoran_id, isEdit, businessId]);

  /* ---- Load akun rincian (debounced search) ---- */
  useEffect(() => {
    clearTimeout(akunRincianTimer.current);
    akunRincianTimer.current = setTimeout(() => {
      if (!businessId) return;
      api.get("/penerimaan/akun-rincian", {
        headers: { "x-business-id": businessId },
        params: { search: akunRincianSearch },
      })
        .then((r) => setAkunRincianOptions(r.data || []))
        .catch(() => {});
    }, 280);
    return () => clearTimeout(akunRincianTimer.current);
  }, [akunRincianSearch, businessId]);

  /* ---- Helpers ---- */
  const setField = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const totalNilai = form.rincian.reduce((s, r) => s + (parseFloat(r.nilai) || 0), 0);

  const addRincian = () => {
    setForm((f) => ({
      ...f,
      rincian: [...f.rincian, { akun_id: "", akun_kode: "", akun_nama: "", nilai: 0 }],
    }));
  };

  const removeRincian = (idx) => {
    setForm((f) => ({ ...f, rincian: f.rincian.filter((_, i) => i !== idx) }));
  };

  const updateRincian = (idx, key, val) => {
    setForm((f) => {
      const rincian = f.rincian.map((r, i) =>
        i === idx ? { ...r, [key]: val } : r
      );
      return { ...f, rincian };
    });
  };

  const setRincianAkun = (idx, opt) => {
    setForm((f) => {
      const rincian = f.rincian.map((r, i) =>
        i === idx
          ? { ...r, akun_id: opt.id, akun_kode: opt.kode, akun_nama: opt.nama }
          : r
      );
      return { ...f, rincian };
    });
  };

  /* ---- Validate ---- */
  const validate = () => {
    if (!form.akun_kas_bank_id) return "Kas/Bank harus dipilih";
    if (!form.tanggal) return "Tanggal harus diisi";
    if (form.no_bukti_auto && !form.penomoran_id) return "Kategori penomoran harus dipilih";
    if (!form.no_bukti_auto && !form.nomor_manual.trim()) return "Nomor bukti harus diisi";
    if (form.rincian.length === 0) return "Tambahkan minimal 1 baris rincian";
    for (let i = 0; i < form.rincian.length; i++) {
      const r = form.rincian[i];
      if (!r.akun_id) return `Rincian baris ${i + 1}: Akun harus dipilih`;
      if (!r.nilai || parseFloat(r.nilai) <= 0) return `Rincian baris ${i + 1}: Nilai harus lebih dari 0`;
    }
    return null;
  };

  /* ---- Save ---- */
  const handleSave = async () => {
    const err = validate();
    if (err) {
      Swal.fire({ title: "Validasi", text: err, icon: "warning", confirmButtonColor: "#38a169" });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        tanggal: form.tanggal,
        akun_kas_bank_id: form.akun_kas_bank_id,
        no_bukti_auto: form.no_bukti_auto,
        penomoran_id: form.no_bukti_auto ? form.penomoran_id : undefined,
        nomor: form.no_bukti_auto ? undefined : form.nomor_manual,
        no_cek: form.no_cek || null,
        pemberi: form.pemberi || null,
        catatan: form.catatan || null,
        rincian: form.rincian.map((r, i) => ({
          akun_id: r.akun_id,
          nilai: parseFloat(r.nilai) || 0,
          urutan: i + 1,
        })),
      };

      if (isEdit) {
        await api.put(`/penerimaan/${initialData.id}`, payload, {
          headers: { "x-business-id": businessId },
        });
        Swal.fire({ title: "Tersimpan!", icon: "success", timer: 1500, showConfirmButton: false });
        onSaved();
      } else {
        const res = await api.post("/penerimaan", payload, {
          headers: { "x-business-id": businessId },
        });
        setSavedId(res.data?.id);
        Swal.fire({
          title: "Berhasil Disimpan!",
          html: `<b>Nomor:</b> ${res.data?.nomor || "-"}`,
          icon: "success",
          timer: 2000,
          showConfirmButton: false,
        });
        onSaved();
      }
    } catch (e) {
      Swal.fire("Gagal", e.response?.data?.message || "Gagal menyimpan penerimaan", "error");
    } finally {
      setSaving(false);
    }
  };

  /* ---- Kas/Bank display value ---- */
  const selectedKas = akunKasOptions.find((a) => a.id === form.akun_kas_bank_id);
  const kasDisplayValue = selectedKas
    ? `${selectedKas.kode} — ${selectedKas.nama}`
    : "";

  if (loading) {
    return (
      <div className="pnr-form-loading">
        <span className="pnr-spinner" />
        <span>Memuat data...</span>
      </div>
    );
  }

  return (
    <div className="pnr-form">
      {/* ---- Header form ---- */}
      <div className="pnr-form-header">
        <div className="pnr-form-header-row">
          {/* Kas/Bank */}
          <div className="pnr-fh-group pnr-fh-group--kas">
            <label className="pnr-fh-label">Kas/Bank</label>
            <SearchableSelect
              value={form.akun_kas_bank_id}
              displayValue={kasDisplayValue}
              options={akunKasOptions}
              onSelect={(opt) => setField("akun_kas_bank_id", opt.id)}
              placeholder="Pilih Kas/Bank..."
              renderOption={(opt) => (
                <div className="pnr-ss-kas-option">
                  <span className="pnr-ss-kas-kode">{opt.kode}</span>
                  <span className="pnr-ss-kas-nama">{opt.nama}</span>
                </div>
              )}
            />
          </div>

          {/* Tanggal */}
          <div className="pnr-fh-group pnr-fh-group--tanggal">
            <label className="pnr-fh-label">Tanggal</label>
            <input
              type="date"
              className="pnr-fh-input"
              value={form.tanggal}
              onChange={(e) => setField("tanggal", e.target.value)}
            />
          </div>

          {/* No Bukti */}
          <div className="pnr-fh-group pnr-fh-group--nobukti">
            <label className="pnr-fh-label">No. Bukti #</label>
            <div className="pnr-nobukti-row">
              <label className="pnr-toggle-label">
                <input
                  type="checkbox"
                  className="pnr-toggle-check"
                  checked={form.no_bukti_auto}
                  onChange={(e) => setField("no_bukti_auto", e.target.checked)}
                />
                <span className="pnr-toggle-slider" />
                <span className="pnr-toggle-text">
                  {form.no_bukti_auto ? "Otomatis" : "Manual"}
                </span>
              </label>

              {form.no_bukti_auto ? (
                <>
                  <select
                    className="pnr-fh-select"
                    value={form.penomoran_id}
                    onChange={(e) => setField("penomoran_id", e.target.value)}
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {penomoranOptions.map((p) => (
                      <option key={p.id} value={p.id}>{p.nama}</option>
                    ))}
                  </select>
                  {previewNomor && (
                    <span className="pnr-nomor-preview">{previewNomor}</span>
                  )}
                </>
              ) : (
                <input
                  type="text"
                  className="pnr-fh-input pnr-fh-input--nomor"
                  placeholder="Masukkan nomor..."
                  value={form.nomor_manual}
                  onChange={(e) => setField("nomor_manual", e.target.value)}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ---- Body: sidebar tab + content ---- */}
      <div className="pnr-form-body">
        {/* Sidebar tab kiri */}
        <div className="pnr-form-sidebar">
          <button
            className={`pnr-sidebar-tab ${activeTab === "rincian" ? "pnr-sidebar-tab--active" : ""}`}
            onClick={() => setActiveTab("rincian")}
            title="Rincian Penerimaan"
          >
            📋
            <span>Rincian</span>
          </button>
          <button
            className={`pnr-sidebar-tab ${activeTab === "info" ? "pnr-sidebar-tab--active" : ""}`}
            onClick={() => setActiveTab("info")}
            title="Info lainnya"
          >
            ℹ
            <span>Info</span>
          </button>
        </div>

        {/* Content area */}
        <div className="pnr-form-content">

          {/* ---- TAB RINCIAN ---- */}
          {activeTab === "rincian" && (
            <div className="pnr-rincian-panel">
              {/* Akun search bar */}
              <div className="pnr-rincian-searchbar">
                <input
                  type="text"
                  className="pnr-rincian-search-input"
                  placeholder="🔍 Cari Akun Perkiraan untuk ditambahkan..."
                  value={akunRincianSearch}
                  onChange={(e) => setAkunRincianSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && akunRincianOptions.length > 0) {
                      const opt = akunRincianOptions[0];
                      addRincian();
                      setTimeout(() => {
                        setForm((f) => {
                          const rincian = [...f.rincian];
                          const last = rincian.length - 1;
                          rincian[last] = {
                            ...rincian[last],
                            akun_id: opt.id,
                            akun_kode: opt.kode,
                            akun_nama: opt.nama,
                          };
                          return { ...f, rincian };
                        });
                        setAkunRincianSearch("");
                      }, 0);
                    }
                  }}
                />
                <button className="pnr-btn pnr-btn--sm pnr-btn--primary" onClick={addRincian}>
                  ＋ Tambah Baris
                </button>
              </div>

              {/* Dropdown akun saat ada hasil pencarian */}
              {akunRincianSearch && akunRincianOptions.length > 0 && (
                <div className="pnr-rincian-akun-dropdown">
                  {akunRincianOptions.slice(0, 8).map((opt) => (
                    <div
                      key={opt.id}
                      className="pnr-rincian-akun-opt"
                      onClick={() => {
                        addRincian();
                        setTimeout(() => {
                          setForm((f) => {
                            const rincian = [...f.rincian];
                            const last = rincian.length - 1;
                            rincian[last] = {
                              ...rincian[last],
                              akun_id: opt.id,
                              akun_kode: opt.kode,
                              akun_nama: opt.nama,
                            };
                            return { ...f, rincian };
                          });
                          setAkunRincianSearch("");
                        }, 0);
                      }}
                    >
                      <span className="pnr-rincian-akun-opt-kode">{opt.kode}</span>
                      <span className="pnr-rincian-akun-opt-nama">{opt.nama}</span>
                      {opt.tipe_akun_label && (
                        <span className="pnr-rincian-akun-opt-tipe">{opt.tipe_akun_label}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Tabel rincian */}
              <div className="pnr-rincian-table-wrap">
                <table className="pnr-rincian-table">
                  <thead>
                    <tr>
                      <th className="pnr-rth pnr-rth--no">No</th>
                      <th className="pnr-rth pnr-rth--akun">Akun</th>
                      <th className="pnr-rth pnr-rth--nama">Nama Akun</th>
                      <th className="pnr-rth pnr-rth--nilai">Nilai</th>
                      <th className="pnr-rth pnr-rth--del"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.rincian.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="pnr-rtd-empty">
                          Belum ada rincian. Gunakan pencarian di atas atau klik ＋ Tambah Baris.
                        </td>
                      </tr>
                    ) : (
                      form.rincian.map((rin, idx) => (
                        <tr key={idx} className="pnr-rtr">
                          <td className="pnr-rtd pnr-rtd--no">{idx + 1}</td>
                          <td className="pnr-rtd pnr-rtd--akun">
                            <SearchableSelect
                              value={rin.akun_id}
                              displayValue={rin.akun_kode ? `${rin.akun_kode}` : ""}
                              options={akunRincianOptions}
                              onSelect={(opt) => setRincianAkun(idx, opt)}
                              placeholder="Pilih Akun..."
                              renderOption={(opt) => (
                                <div className="pnr-ss-akun-opt">
                                  <span className="pnr-ss-akun-kode">{opt.kode}</span>
                                  <span className="pnr-ss-akun-nama">{opt.nama}</span>
                                  {opt.tipe_akun_label && (
                                    <span className="pnr-ss-akun-tipe">{opt.tipe_akun_label}</span>
                                  )}
                                </div>
                              )}
                            />
                          </td>
                          <td className="pnr-rtd pnr-rtd--nama">
                            <span className="pnr-rtd-nama-text">
                              {rin.akun_nama || <span className="pnr-rtd-nama-empty">—</span>}
                            </span>
                          </td>
                          <td className="pnr-rtd pnr-rtd--nilai">
                            <input
                              type="number"
                              className="pnr-nilai-input"
                              min="0"
                              step="1000"
                              value={rin.nilai || ""}
                              onChange={(e) => updateRincian(idx, "nilai", e.target.value)}
                              placeholder="0"
                            />
                          </td>
                          <td className="pnr-rtd pnr-rtd--del">
                            <button
                              className="pnr-del-row-btn"
                              onClick={() => removeRincian(idx)}
                              title="Hapus baris"
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Footer total */}
              <div className="pnr-rincian-footer">
                <span className="pnr-rincian-footer-label">Total Penerimaan</span>
                <span className="pnr-rincian-footer-nilai">
                  {formatCurrency(totalNilai)}
                </span>
              </div>
            </div>
          )}

          {/* ---- TAB INFO LAINNYA ---- */}
          {activeTab === "info" && (
            <div className="pnr-info-panel">
              <div className="pnr-info-group">
                <label className="pnr-info-label">No. Cek #</label>
                <input
                  type="text"
                  className="pnr-info-input"
                  placeholder="Nomor cek / giro (opsional)"
                  value={form.no_cek}
                  onChange={(e) => setField("no_cek", e.target.value)}
                />
              </div>

              <div className="pnr-info-group">
                <label className="pnr-info-label">Pemberi</label>
                <input
                  type="text"
                  className="pnr-info-input"
                  placeholder="Nama pemberi penerimaan (opsional)"
                  value={form.pemberi}
                  onChange={(e) => setField("pemberi", e.target.value)}
                />
              </div>

              <div className="pnr-info-group">
                <label className="pnr-info-label">Catatan</label>
                <textarea
                  className="pnr-info-textarea"
                  rows={4}
                  placeholder="Keterangan tambahan (opsional)"
                  value={form.catatan}
                  onChange={(e) => setField("catatan", e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* ---- Panel kanan (action buttons) ---- */}
        <div className="pnr-form-actions">
          <button
            className="pnr-action-btn pnr-action-btn--save"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "⏳" : "💾"} {saving ? "Menyimpan..." : "Simpan"}
          </button>

          <button
            className="pnr-action-btn pnr-action-btn--dokumen"
            onClick={() => {
              const id = savedId || (isEdit ? initialData?.id : null);
              if (!id) {
                Swal.fire({
                  title: "Simpan Dulu",
                  text: "Simpan penerimaan terlebih dahulu sebelum menambahkan dokumen lampiran.",
                  icon: "info",
                  confirmButtonColor: "#38a169",
                });
                return;
              }
              setDokumenModalOpen(true);
            }}
          >
            📄 Dokumen
          </button>

          <button className="pnr-action-btn pnr-action-btn--lampiran">
            📎 Lampiran
          </button>

          <button className="pnr-action-btn pnr-action-btn--more">
            ··· More
          </button>

          <div className="pnr-form-actions-divider" />

          <button
            className="pnr-action-btn pnr-action-btn--cancel"
            onClick={onCancel}
          >
            ✕ Tutup
          </button>
        </div>
      </div>

      {/* Modal Dokumen */}
      {dokumenModalOpen && (
        <DokumenPenerimaanModal
          penerimaanId={savedId || (isEdit ? initialData?.id : null)}
          onClose={() => setDokumenModalOpen(false)}
        />
      )}
    </div>
  );
}

/* ========================================
   LIST VIEW
======================================== */
function ListView({ onAdd, onEdit, onRefresh }) {
  const businessId = getBusinessId();

  // Data state
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalRows, setTotalRows] = useState(0);
  const perPage = 50;

  // Search
  const [searchText, setSearchText] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const searchRef = useRef(null);

  // Filter — Tanggal
  const [filterTanggalOpen, setFilterTanggalOpen] = useState(false);
  const [filterTanggalMode, setFilterTanggalMode] = useState("semua");
  const [filterTanggalDari, setFilterTanggalDari] = useState("");
  const [filterTanggalSampai, setFilterTanggalSampai] = useState("");
  const [filterDurasi, setFilterDurasi] = useState("");
  const filterTanggalRef = useRef(null);

  // Filter — Kas/Bank
  const [filterKasOpen, setFilterKasOpen] = useState(false);
  const [akunKasOptions, setAkunKasOptions] = useState([]);
  const [filterKasIds, setFilterKasIds] = useState([]);
  const [kasSearch, setKasSearch] = useState("");
  const filterKasRef = useRef(null);

  // ---- Load akun kas/bank options ----
  useEffect(() => {
    if (!businessId) return;
    api
      .get("/penerimaan/akun-kas-bank", {
        headers: { "x-business-id": businessId },
      })
      .then((r) => setAkunKasOptions(r.data || []))
      .catch(() => {});
  }, [businessId]);

  // ---- Build query params ----
  const buildParams = useCallback(() => {
    const p = { page, per_page: perPage };
    if (filterTanggalMode === "dari" && filterTanggalDari) {
      p.tanggal_dari = filterTanggalDari;
      if (filterTanggalSampai) p.tanggal_sampai = filterTanggalSampai;
    } else if (filterTanggalMode === "durasi" && filterDurasi) {
      const today = new Date();
      const from = new Date(today);
      from.setDate(from.getDate() - parseInt(filterDurasi, 10));
      p.tanggal_dari = from.toISOString().split("T")[0];
      p.tanggal_sampai = today.toISOString().split("T")[0];
    }
    if (filterKasIds.length > 0) {
      p.akun_kas_bank_id = filterKasIds.join(",");
    }
    return p;
  }, [page, filterTanggalMode, filterTanggalDari, filterTanggalSampai, filterDurasi, filterKasIds]);

  // ---- Fetch data ----
  const fetchData = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    setError(null);
    try {
      const params = buildParams();
      const res = await api.get("/penerimaan", {
        headers: { "x-business-id": businessId },
        params,
      });
      const data = res.data;
      setRows(data.data || []);
      setTotalRows(data.meta?.total || 0);
    } catch (e) {
      setError(e.response?.data?.message || "Gagal memuat data penerimaan");
    } finally {
      setLoading(false);
    }
  }, [businessId, buildParams]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ---- Click outside popover ----
  useEffect(() => {
    const handler = (e) => {
      if (filterTanggalRef.current && !filterTanggalRef.current.contains(e.target)) {
        setFilterTanggalOpen(false);
      }
      if (filterKasRef.current && !filterKasRef.current.contains(e.target)) {
        setFilterKasOpen(false);
        setKasSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (showSearch && searchRef.current) searchRef.current.focus();
  }, [showSearch]);

  const isTanggalFiltered =
    filterTanggalMode !== "semua" &&
    ((filterTanggalMode === "dari" && filterTanggalDari) ||
      (filterTanggalMode === "durasi" && filterDurasi));

  const isKasFiltered = filterKasIds.length > 0;

  const resetAllFilters = () => {
    setFilterTanggalMode("semua");
    setFilterTanggalDari("");
    setFilterTanggalSampai("");
    setFilterDurasi("");
    setFilterKasIds([]);
    setSearchText("");
    setPage(1);
  };

  const toggleKasId = (id) => {
    setFilterKasIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setPage(1);
  };

  const filteredRows = rows.filter((r) => {
    if (!searchText) return true;
    const q = searchText.toLowerCase();
    return (
      (r.nomor || "").toLowerCase().includes(q) ||
      (r.no_cek || "").toLowerCase().includes(q) ||
      (r.catatan || "").toLowerCase().includes(q) ||
      (r.pemberi || "").toLowerCase().includes(q) ||
      (r.akun_kas_bank_nama || "").toLowerCase().includes(q)
    );
  });

  const handleDelete = async (item) => {
    const result = await Swal.fire({
      title: "Hapus Penerimaan?",
      html: `<div style="text-align:left;font-size:14px;">
        <b>Nomor:</b> ${item.nomor || "-"}<br/>
        <b>Pemberi:</b> ${item.pemberi || "-"}<br/>
        <b>Nilai:</b> ${formatCurrency(item.total_nilai)}
      </div>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e53e3e",
      cancelButtonColor: "#718096",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    });
    if (!result.isConfirmed) return;

    try {
      await api.delete(`/penerimaan/${item.id}`, {
        headers: { "x-business-id": businessId },
      });
      Swal.fire({ title: "Terhapus!", text: `Penerimaan ${item.nomor} berhasil dihapus.`, icon: "success", timer: 1800, showConfirmButton: false });
      fetchData();
    } catch (e) {
      Swal.fire("Gagal", e.response?.data?.message || "Gagal menghapus penerimaan", "error");
    }
  };

  const totalPages = Math.ceil(totalRows / perPage);

  const filteredKasOptions = akunKasOptions.filter(
    (a) => !kasSearch || a.nama.toLowerCase().includes(kasSearch.toLowerCase()) || a.kode.toLowerCase().includes(kasSearch.toLowerCase())
  );

  const kasLabel =
    filterKasIds.length === 0 ? "Kas/Bank" :
    filterKasIds.length === 1 ? akunKasOptions.find((a) => a.id === filterKasIds[0])?.nama || "Kas/Bank" :
    `${filterKasIds.length} Kas/Bank`;

  const tanggalLabel =
    filterTanggalMode === "semua" ? "Tanggal" :
    filterTanggalMode === "durasi" && filterDurasi ? `${filterDurasi} hari terakhir` :
    filterTanggalDari ? (filterTanggalSampai ? `${formatDate(filterTanggalDari)} – ${formatDate(filterTanggalSampai)}` : `≥ ${formatDate(filterTanggalDari)}`) :
    "Tanggal";

  return (
    <div className="pnr-list">
      {/* ---- Toolbar ---- */}
      <div className="pnr-toolbar">
        <div className="pnr-toolbar-left">
          <button className="pnr-btn pnr-btn--primary" onClick={onAdd}>＋ Tambah</button>
          <button className="pnr-btn pnr-btn--icon" onClick={fetchData} title="Refresh">⟳</button>
          <button className="pnr-btn pnr-btn--icon" title="Export">↓</button>
          <button className="pnr-btn pnr-btn--icon" title="Cetak">🖨</button>
          <button className="pnr-btn pnr-btn--icon" title="Pengaturan kolom">⚙</button>
        </div>
        <div className="pnr-toolbar-right">
          <span className="pnr-row-count">{loading ? "Memuat..." : `${totalRows} data`}</span>
          {showSearch ? (
            <div className="pnr-search-wrap">
              <input ref={searchRef} className="pnr-search-input" placeholder="Cari nomor, pemberi, keterangan..." value={searchText} onChange={(e) => setSearchText(e.target.value)} />
              <button className="pnr-btn pnr-btn--icon" onClick={() => { setShowSearch(false); setSearchText(""); }}>✕</button>
            </div>
          ) : (
            <button className="pnr-btn pnr-btn--icon" onClick={() => setShowSearch(true)} title="Cari">🔍</button>
          )}
        </div>
      </div>

      {/* ---- Filter chips ---- */}
      <div className="pnr-filter-bar">
        {/* Chip Tanggal */}
        <div className="pnr-chip-wrap" ref={filterTanggalRef}>
          <button className={`pnr-chip ${isTanggalFiltered ? "pnr-chip--active" : ""}`} onClick={() => { setFilterTanggalOpen((o) => !o); setFilterKasOpen(false); }}>
            📅 {tanggalLabel} ▾
          </button>
          {filterTanggalOpen && (
            <div className="pnr-popover pnr-popover--tanggal">
              <div className="pnr-popover-title">Filter Tanggal</div>
              <label className="pnr-radio-label"><input type="radio" name="pnr-tgl-mode" value="semua" checked={filterTanggalMode === "semua"} onChange={() => { setFilterTanggalMode("semua"); setPage(1); }} /> Semua tanggal</label>
              <label className="pnr-radio-label"><input type="radio" name="pnr-tgl-mode" value="dari" checked={filterTanggalMode === "dari"} onChange={() => { setFilterTanggalMode("dari"); setPage(1); }} /> Dari tanggal</label>
              {filterTanggalMode === "dari" && (
                <div className="pnr-date-range">
                  <input type="date" className="pnr-date-input" value={filterTanggalDari} onChange={(e) => { setFilterTanggalDari(e.target.value); setPage(1); }} />
                  <span className="pnr-date-sep">–</span>
                  <input type="date" className="pnr-date-input" value={filterTanggalSampai} onChange={(e) => { setFilterTanggalSampai(e.target.value); setPage(1); }} />
                </div>
              )}
              <label className="pnr-radio-label"><input type="radio" name="pnr-tgl-mode" value="durasi" checked={filterTanggalMode === "durasi"} onChange={() => { setFilterTanggalMode("durasi"); setPage(1); }} /> Durasi waktu terakhir</label>
              {filterTanggalMode === "durasi" && (
                <div className="pnr-durasi-wrap">
                  <input type="number" className="pnr-durasi-input" min="1" max="365" placeholder="jumlah hari" value={filterDurasi} onChange={(e) => { setFilterDurasi(e.target.value); setPage(1); }} />
                  <span className="pnr-durasi-label">hari terakhir</span>
                </div>
              )}
              <div className="pnr-popover-actions">
                <button className="pnr-btn pnr-btn--sm pnr-btn--ghost" onClick={() => { setFilterTanggalMode("semua"); setFilterTanggalDari(""); setFilterTanggalSampai(""); setFilterDurasi(""); setPage(1); }}>Reset</button>
                <button className="pnr-btn pnr-btn--sm pnr-btn--primary" onClick={() => { setFilterTanggalOpen(false); fetchData(); }}>Terapkan</button>
              </div>
            </div>
          )}
        </div>

        {/* Chip Kas/Bank */}
        <div className="pnr-chip-wrap" ref={filterKasRef}>
          <button className={`pnr-chip ${isKasFiltered ? "pnr-chip--active" : ""}`} onClick={() => { setFilterKasOpen((o) => !o); setFilterTanggalOpen(false); }}>
            🏦 {kasLabel} ▾
          </button>
          {filterKasOpen && (
            <div className="pnr-popover pnr-popover--kas">
              <div className="pnr-popover-title">Filter Kas/Bank</div>
              <input className="pnr-kas-search" placeholder="Cari akun..." value={kasSearch} onChange={(e) => setKasSearch(e.target.value)} autoFocus />
              <div className="pnr-kas-list">
                {filteredKasOptions.length === 0 ? <div className="pnr-kas-empty">Tidak ada akun</div> :
                  filteredKasOptions.map((a) => (
                    <label key={a.id} className="pnr-kas-item">
                      <input type="checkbox" checked={filterKasIds.includes(a.id)} onChange={() => toggleKasId(a.id)} />
                      <span className="pnr-kas-kode">{a.kode}</span>
                      <span className="pnr-kas-nama">{a.nama}</span>
                    </label>
                  ))}
              </div>
              <div className="pnr-popover-actions">
                <button className="pnr-btn pnr-btn--sm pnr-btn--ghost" onClick={() => { setFilterKasIds([]); setPage(1); }}>Reset</button>
                <button className="pnr-btn pnr-btn--sm pnr-btn--primary" onClick={() => { setFilterKasOpen(false); setKasSearch(""); fetchData(); }}>Terapkan</button>
              </div>
            </div>
          )}
        </div>

        {(isTanggalFiltered || isKasFiltered || searchText) && (
          <button className="pnr-chip pnr-chip--reset" onClick={resetAllFilters}>▽ Reset Filter</button>
        )}
      </div>

      {/* ---- Table ---- */}
      {error && <div className="pnr-error">{error}</div>}
      <div className="pnr-table-wrap">
        <table className="pnr-table">
          <thead>
            <tr>
              <th className="pnr-th pnr-th--no">No.</th>
              <th className="pnr-th pnr-th--nomor">Nomor #</th>
              <th className="pnr-th pnr-th--tanggal">Tanggal</th>
              <th className="pnr-th pnr-th--kas">Kas/Bank</th>
              <th className="pnr-th pnr-th--nocek">No Cek #</th>
              <th className="pnr-th pnr-th--pemberi">Pemberi</th>
              <th className="pnr-th pnr-th--ket">Keterangan</th>
              <th className="pnr-th pnr-th--nilai">Nilai</th>
              <th className="pnr-th pnr-th--aksi">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className="pnr-td-center"><div className="pnr-loading"><span className="pnr-spinner" />Memuat data...</div></td></tr>
            ) : filteredRows.length === 0 ? (
              <tr><td colSpan={9} className="pnr-td-center"><div className="pnr-empty"><div className="pnr-empty-icon">📭</div><div className="pnr-empty-text">{searchText || isTanggalFiltered || isKasFiltered ? "Tidak ada data yang cocok dengan filter" : "Belum ada penerimaan. Klik ＋ Tambah untuk mulai."}</div></div></td></tr>
            ) : (
              filteredRows.map((item, idx) => (
                <tr key={item.id} className="pnr-tr" onDoubleClick={() => onEdit(item)}>
                  <td className="pnr-td pnr-td--no">{(page - 1) * perPage + idx + 1}</td>
                  <td className="pnr-td pnr-td--nomor"><span className="pnr-nomor">{item.nomor || "-"}</span></td>
                  <td className="pnr-td pnr-td--tanggal">{formatDate(item.tanggal)}</td>
                  <td className="pnr-td pnr-td--kas">
                    <span className="pnr-kas-badge">{item.akun_kas_bank_kode || ""}</span>
                    <span className="pnr-kas-text">{item.akun_kas_bank_nama || "-"}</span>
                  </td>
                  <td className="pnr-td pnr-td--nocek">{item.no_cek ? <span className="pnr-nocek">{item.no_cek}</span> : <span className="pnr-nocek--empty">-</span>}</td>
                  <td className="pnr-td pnr-td--pemberi"><span className="pnr-pemberi">{item.pemberi || "-"}</span></td>
                  <td className="pnr-td pnr-td--ket"><span className="pnr-ket" title={item.catatan || ""}>{item.catatan || "-"}</span></td>
                  <td className="pnr-td pnr-td--nilai">{formatCurrency(item.total_nilai)}</td>
                  <td className="pnr-td pnr-td--aksi">
                    <button className="pnr-aksi-btn pnr-aksi-btn--edit" title="Edit" onClick={() => onEdit(item)}>✏</button>
                    <button className="pnr-aksi-btn pnr-aksi-btn--del" title="Hapus" onClick={() => handleDelete(item)}>🗑</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ---- Pagination ---- */}
      {totalPages > 1 && (
        <div className="pnr-pagination">
          <button className="pnr-page-btn" disabled={page <= 1} onClick={() => setPage(1)}>«</button>
          <button className="pnr-page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>‹</button>
          <span className="pnr-page-info">Halaman {page} / {totalPages}</span>
          <button className="pnr-page-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>›</button>
          <button className="pnr-page-btn" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>»</button>
        </div>
      )}
    </div>
  );
}
