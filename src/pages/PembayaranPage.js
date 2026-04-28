import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import DokumenTransaksiModal from "../components/DokumenTransaksiModal";
import "./PembayaranPage.css";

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

function formatCurrency(v) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(v || 0);
}

function formatNumber(v) {
  return new Intl.NumberFormat("id-ID", {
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
  const d = new Date();
  const yy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/* ========================================
   MAIN PAGE — sub-tab list + form
======================================== */
export default function PembayaranPage() {
  // activeSubTab: "list" atau ID form tab ("new-<counter>" atau "edit-<id>")
  const [activeSubTab, setActiveSubTab] = useState("list");
  // Array of open form tabs: [{ id, type: "new"|"edit", data }]
  const [forms, setForms] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  // Counter untuk ID unik tab "Data Baru" kalau user klik tambah berkali-kali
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
    // Kalau tab edit untuk record ini sudah terbuka, tinggal focus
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

      // Kalau tab yang ditutup sedang aktif, pindah ke tab sebelahnya
      if (formId === activeSubTab) {
        if (newForms.length > 0) {
          // Pilih tab sebelumnya (atau tab pertama kalau yang ditutup adalah pertama)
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
    // Tutup form tab yang baru saja disimpan & refresh list
    setForms((prev) => prev.filter((f) => f.id !== formId));
    setActiveSubTab("list");
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="pby-page">
      {/* Sub-tab bar */}
      <div className="pby-subtab-bar">
        <button
          className={`pby-subtab ${activeSubTab === "list" ? "active" : ""}`}
          onClick={() => setActiveSubTab("list")}
        >
          Pembayaran
        </button>
        {forms.map((f) => (
          <button
            key={f.id}
            className={`pby-subtab ${activeSubTab === f.id ? "active-form" : ""}`}
            onClick={() => setActiveSubTab(f.id)}
          >
            {f.type === "edit" ? "Edit Data" : "Data Baru"}
            <span
              className="pby-subtab-close"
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

      {/* FORM VIEWS — render semua form tab yang terbuka, tapi hanya tampilkan yang aktif */}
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

  // Filter tanggal
  const [tanggalFilterOpen, setTanggalFilterOpen] = useState(false);
  const [tanggalMode, setTanggalMode] = useState("semua");
  const [tanggalDari, setTanggalDari] = useState("");
  const [tanggalSampai, setTanggalSampai] = useState("");
  const [durasiHari, setDurasiHari] = useState("30");

  // Filter kas/bank
  const [kasBankFilterOpen, setKasBankFilterOpen] = useState(false);
  const [kasBankOptions, setKasBankOptions] = useState([]);
  const [selectedKasBank, setSelectedKasBank] = useState([]);
  const [kasBankSearch, setKasBankSearch] = useState("");

  const businessId = getBusinessId();
  const tanggalFilterRef = useRef(null);
  const kasBankFilterRef = useRef(null);

  // Load kas/bank untuk dropdown filter
  useEffect(() => {
    if (!businessId) return;
    api
      .get(`/pembayaran/akun-kas-bank?business_id=${businessId}`)
      .then((res) => setKasBankOptions(res.data || []))
      .catch((err) => console.error("LOAD KAS BANK ERROR:", err));
  }, [businessId]);

  // Click outside → close popover
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (tanggalFilterRef.current && !tanggalFilterRef.current.contains(e.target)) {
        setTanggalFilterOpen(false);
      }
      if (kasBankFilterRef.current && !kasBankFilterRef.current.contains(e.target)) {
        setKasBankFilterOpen(false);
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

      if (tanggalMode === "dari" && tanggalDari) {
        params.append("tanggal_dari", tanggalDari);
        if (tanggalSampai) params.append("tanggal_sampai", tanggalSampai);
      } else if (tanggalMode === "durasi" && durasiHari) {
        const now = new Date();
        const from = new Date();
        from.setDate(now.getDate() - parseInt(durasiHari, 10));
        params.append("tanggal_dari", from.toISOString().split("T")[0]);
        params.append("tanggal_sampai", now.toISOString().split("T")[0]);
      }

      if (selectedKasBank.length > 0) {
        params.append("akun_kas_bank_ids", selectedKasBank.join(","));
      }

      const res = await api.get(`/pembayaran?${params}`);
      setItems(res.data || []);
    } catch (err) {
      console.error("LOAD PEMBAYARAN ERROR:", err);
    } finally {
      setLoading(false);
    }
  }, [businessId, tanggalMode, tanggalDari, tanggalSampai, durasiHari, selectedKasBank]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshKey]);

  const handleDelete = async (item) => {
    const r = await Swal.fire({
      title: "Hapus Pembayaran?",
      html: `Nomor: <b>${item.nomor || "-"}</b><br/>Tanggal: <b>${formatDate(
        item.tanggal
      )}</b><br/>Nilai: <b>${formatCurrency(item.total_nilai)}</b>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e53e3e",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    });
    if (!r.isConfirmed) return;
    try {
      await api.delete(`/pembayaran/${item.id}`);
      Swal.fire({
        title: "Terhapus!",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
      loadData();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal menghapus", "error");
    }
  };

  const filtered = items.filter((i) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (i.nomor || "").toLowerCase().includes(q) ||
      (i.no_cek || "").toLowerCase().includes(q) ||
      (i.catatan || "").toLowerCase().includes(q) ||
      (i.penerima || "").toLowerCase().includes(q) ||
      (i.akun_kas_bank_nama || "").toLowerCase().includes(q)
    );
  });

  const tanggalLabel = (() => {
    if (tanggalMode === "dari" && tanggalDari) {
      return tanggalSampai
        ? `${formatDate(tanggalDari)} - ${formatDate(tanggalSampai)}`
        : `≥ ${formatDate(tanggalDari)}`;
    }
    if (tanggalMode === "durasi") return `${durasiHari} hari terakhir`;
    return "Semua";
  })();

  const kasBankLabel = (() => {
    if (selectedKasBank.length === 0) return "Semua";
    if (selectedKasBank.length === 1) {
      const found = kasBankOptions.find((o) => o.id === selectedKasBank[0]);
      return found ? found.nama : "1 dipilih";
    }
    return `${selectedKasBank.length} dipilih`;
  })();

  const toggleKasBank = (id) => {
    setSelectedKasBank((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const resetFilters = () => {
    setTanggalMode("semua");
    setTanggalDari("");
    setTanggalSampai("");
    setDurasiHari("30");
    setSelectedKasBank([]);
    setSearch("");
  };

  const filteredKasBankOptions = kasBankOptions.filter((o) =>
    (o.nama || "").toLowerCase().includes(kasBankSearch.toLowerCase())
  );

  return (
    <div className="pby-list">
      {/* FILTER BAR */}
      <div className="pby-filter-bar">
        {/* Filter Tanggal */}
        <div className="pby-filter-item-wrap" ref={tanggalFilterRef}>
          <button
            className="pby-filter-chip"
            onClick={() => setTanggalFilterOpen((v) => !v)}
          >
            Tanggal: {tanggalLabel} <span className="pby-chip-caret">▾</span>
          </button>
          {tanggalFilterOpen && (
            <div className="pby-filter-popover">
              <label className="pby-radio-row">
                <input
                  type="radio"
                  name="pby-tgl"
                  checked={tanggalMode === "semua"}
                  onChange={() => setTanggalMode("semua")}
                />
                <span>Semua</span>
              </label>
              <label className="pby-radio-row">
                <input
                  type="radio"
                  name="pby-tgl"
                  checked={tanggalMode === "dari"}
                  onChange={() => setTanggalMode("dari")}
                />
                <span>Dari tanggal</span>
              </label>
              {tanggalMode === "dari" && (
                <div className="pby-popover-inset">
                  <label className="pby-field-mini">
                    <span>Dari</span>
                    <input
                      type="date"
                      value={tanggalDari}
                      onChange={(e) => setTanggalDari(e.target.value)}
                    />
                  </label>
                  <label className="pby-field-mini">
                    <span>Sampai</span>
                    <input
                      type="date"
                      value={tanggalSampai}
                      onChange={(e) => setTanggalSampai(e.target.value)}
                    />
                  </label>
                </div>
              )}
              <label className="pby-radio-row">
                <input
                  type="radio"
                  name="pby-tgl"
                  checked={tanggalMode === "durasi"}
                  onChange={() => setTanggalMode("durasi")}
                />
                <span>Dalam durasi waktu terakhir</span>
              </label>
              {tanggalMode === "durasi" && (
                <div className="pby-popover-inset">
                  <label className="pby-field-mini">
                    <span>Hari terakhir</span>
                    <input
                      type="number"
                      min="1"
                      value={durasiHari}
                      onChange={(e) => setDurasiHari(e.target.value)}
                    />
                  </label>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Filter Kas/Bank */}
        <div className="pby-filter-item-wrap" ref={kasBankFilterRef}>
          <button
            className="pby-filter-chip"
            onClick={() => setKasBankFilterOpen((v) => !v)}
          >
            Kas/Bank: {kasBankLabel} <span className="pby-chip-caret">▾</span>
          </button>
          {kasBankFilterOpen && (
            <div className="pby-filter-popover">
              <div className="pby-popover-search">
                <input
                  type="text"
                  placeholder="Cari..."
                  value={kasBankSearch}
                  onChange={(e) => setKasBankSearch(e.target.value)}
                />
              </div>
              <div className="pby-popover-list">
                {filteredKasBankOptions.length === 0 ? (
                  <div className="pby-popover-empty">Tidak ada data</div>
                ) : (
                  filteredKasBankOptions.map((opt) => (
                    <label key={opt.id} className="pby-check-row">
                      <input
                        type="checkbox"
                        checked={selectedKasBank.includes(opt.id)}
                        onChange={() => toggleKasBank(opt.id)}
                      />
                      <span>{opt.nama}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <button
          className="pby-filter-reset"
          title="Reset filter"
          onClick={resetFilters}
        >
          ▽
        </button>
      </div>

      {/* TOOLBAR */}
      <div className="pby-toolbar">
        <div className="pby-toolbar-left">
          <button className="pby-btn-add" onClick={onAdd} title="Tambah">
            ＋
          </button>
          <button className="pby-btn-refresh" onClick={loadData} title="Refresh">
            ⟳
          </button>
        </div>
        <div className="pby-toolbar-right">
          <button className="pby-toolbar-icon" title="Export">⬇</button>
          <button className="pby-toolbar-icon" title="Cetak">🖨</button>
          <button className="pby-toolbar-icon" title="Pengaturan">⚙</button>
          <div className="pby-search-wrapper">
            <input
              type="text"
              placeholder="Cari..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pby-search-input"
            />
            <span className="pby-search-icon">🔍</span>
          </div>
          <span className="pby-count">{filtered.length}</span>
        </div>
      </div>

      {/* TABLE */}
      <div className="pby-table-wrap">
        <table className="pby-tbl">
          <thead>
            <tr>
              <th style={{ width: 40 }}>⇅</th>
              <th>Nomor #</th>
              <th style={{ width: 110 }}>Tanggal</th>
              <th>Kas/Bank</th>
              <th style={{ width: 140 }}>No Cek #</th>
              <th>Keterangan</th>
              <th style={{ width: 140, textAlign: "right" }}>Nilai</th>
              <th style={{ width: 80 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="8" className="pby-tbl-empty">Memuat data...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="8" className="pby-tbl-empty">Belum ada data</td></tr>
            ) : (
              filtered.map((item, idx) => (
                <tr key={item.id} onDoubleClick={() => onEdit(item)}>
                  <td className="pby-tbl-num">{idx + 1}</td>
                  <td className="pby-nomor-cell">{item.nomor || "-"}</td>
                  <td>{formatDate(item.tanggal)}</td>
                  <td>
                    {item.akun_kas_bank_nama ? (
                      <span>
                        <span className="pby-akun-kode">{item.akun_kas_bank_kode}</span>{" "}
                        {item.akun_kas_bank_nama}
                      </span>
                    ) : "-"}
                  </td>
                  <td>{item.no_cek || "-"}</td>
                  <td className="pby-keterangan-cell">
                    {item.catatan || item.penerima || "-"}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {formatCurrency(item.total_nilai)}
                  </td>
                  <td>
                    <div className="pby-actions">
                      <button className="pby-btn-edit" onClick={() => onEdit(item)} title="Edit">
                        ✏️
                      </button>
                      <button className="pby-btn-delete" onClick={() => handleDelete(item)} title="Hapus">
                        🗑️
                      </button>
                    </div>
                  </td>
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
   SEARCHABLE DROPDOWN — reusable
   Dipakai oleh: Kas/Bank header, Akun di rincian
======================================== */
function SearchableSelect({
  value,
  displayValue,
  placeholder,
  options,
  onSelect,
  renderOption,
  disabled,
}) {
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
    <div className="pby-ss-wrap" ref={wrapRef}>
      <div
        className={`pby-ss-input ${disabled ? "disabled" : ""}`}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span className={displayValue ? "pby-ss-value" : "pby-ss-placeholder"}>
          {displayValue || placeholder || "Cari/Pilih..."}
        </span>
        <span className="pby-ss-icon">🔍</span>
      </div>
      {open && (
        <div className="pby-ss-dropdown">
          <div className="pby-ss-search-box">
            <input
              ref={inputRef}
              type="text"
              placeholder="Cari/Pilih..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="pby-ss-search-icon">🔍</span>
          </div>
          <div className="pby-ss-list">
            {filtered.length === 0 ? (
              <div className="pby-ss-empty">Tidak ada data</div>
            ) : (
              filtered.map((opt) => (
                <div
                  key={opt.id}
                  className={`pby-ss-option ${value === opt.id ? "selected" : ""}`}
                  onClick={() => {
                    onSelect(opt);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  {renderOption ? renderOption(opt) : (
                    <>
                      <div className="pby-ss-opt-main">{opt.nama}</div>
                      <div className="pby-ss-opt-sub">{opt.kode}</div>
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
  penerima: "",
  catatan: "",
  rincian: [],
};

function FormView({ data: initialData, onSaved, onCancel }) {
  const businessId = getBusinessId();
  const isEdit = !!initialData?.id;

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [loaded, setLoaded] = useState(!isEdit);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("rincian"); // rincian | info
  const [dokumenModalOpen, setDokumenModalOpen] = useState(false);

  // Master data untuk dropdown
  const [kasBankOptions, setKasBankOptions] = useState([]);
  const [akunRincianOptions, setAkunRincianOptions] = useState([]);
  const [penomoranOptions, setPenomoranOptions] = useState([]);

  // Load master data
  useEffect(() => {
    if (!businessId) return;
    Promise.all([
      api.get(`/pembayaran/akun-kas-bank?business_id=${businessId}`),
      api.get(`/pembayaran/akun-rincian?business_id=${businessId}`),
      api.get(`/pembayaran/penomoran-list?business_id=${businessId}`),
    ])
      .then(([kb, ar, pn]) => {
        setKasBankOptions(kb.data || []);
        setAkunRincianOptions(ar.data || []);
        setPenomoranOptions(pn.data || []);
      })
      .catch((err) => console.error("LOAD MASTER DATA ERROR:", err));
  }, [businessId]);

  // Load data existing (edit mode)
  useEffect(() => {
    if (!isEdit) {
      setForm({ ...EMPTY_FORM, rincian: [{ id: `tmp-${Date.now()}`, akun_id: "", nilai: 0 }] });
      setLoaded(true);
      return;
    }
    api
      .get(`/pembayaran/${initialData.id}`)
      .then((res) => {
        const d = res.data;
        const tanggal = d.tanggal
          ? new Date(d.tanggal).toISOString().split("T")[0]
          : todayISO();
        setForm({
          tanggal,
          akun_kas_bank_id: d.akun_kas_bank_id || "",
          no_bukti_auto: !!d.no_bukti_auto,
          penomoran_id: "",
          nomor_manual: d.no_bukti_auto ? "" : (d.nomor || ""),
          no_cek: d.no_cek || "",
          penerima: d.penerima || "",
          catatan: d.catatan || "",
          rincian: (d.rincian || []).map((r) => ({
            id: r.id,
            akun_id: r.akun_id,
            nilai: parseFloat(r.nilai) || 0,
          })),
        });
        setLoaded(true);
      })
      .catch((err) => {
        console.error("LOAD PEMBAYARAN DETAIL ERROR:", err);
        Swal.fire("Gagal", "Tidak bisa memuat data pembayaran", "error");
        setLoaded(true);
      });
  }, [isEdit, initialData?.id]);

  // Preview nomor saat penomoran_id berubah (mode auto & create baru)
  useEffect(() => {
    if (isEdit) return;
    if (!form.no_bukti_auto) return;
    if (!form.penomoran_id) return;
    if (!businessId) return;

    api
      .get(`/pembayaran/next-nomor?business_id=${businessId}&penomoran_id=${form.penomoran_id}`)
      .then((res) => {
        setForm((p) => ({ ...p, nomor_manual: res.data.preview || "" }));
      })
      .catch(() => {});
  }, [form.penomoran_id, form.no_bukti_auto, isEdit, businessId]);

  const u = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  // Total nilai auto-calc
  const totalNilai = useMemo(
    () => (form.rincian || []).reduce((sum, r) => sum + (parseFloat(r.nilai) || 0), 0),
    [form.rincian]
  );

  // Selected kas/bank display
  const selectedKasBank = useMemo(
    () => kasBankOptions.find((o) => o.id === form.akun_kas_bank_id),
    [kasBankOptions, form.akun_kas_bank_id]
  );

  // Rincian handlers
  const addRincian = () => {
    setForm((p) => ({
      ...p,
      rincian: [...p.rincian, { id: `tmp-${Date.now()}-${Math.random()}`, akun_id: "", nilai: 0 }],
    }));
  };

  const updateRincian = (index, field, value) => {
    setForm((p) => {
      const arr = [...p.rincian];
      arr[index] = { ...arr[index], [field]: value };
      return { ...p, rincian: arr };
    });
  };

  const removeRincian = (index) => {
    setForm((p) => {
      const arr = [...p.rincian];
      arr.splice(index, 1);
      return { ...p, rincian: arr };
    });
  };

  const handleSave = async () => {
    // Validasi
    if (!form.akun_kas_bank_id) {
      Swal.fire("Validasi", "Kas/Bank wajib dipilih", "warning");
      return;
    }
    if (!form.tanggal) {
      Swal.fire("Validasi", "Tanggal wajib diisi", "warning");
      return;
    }
    const validRincian = form.rincian.filter((r) => r.akun_id && parseFloat(r.nilai) > 0);
    if (validRincian.length === 0) {
      Swal.fire("Validasi", "Minimal 1 rincian dengan akun & nilai > 0", "warning");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        business_id: businessId,
        tanggal: form.tanggal,
        akun_kas_bank_id: form.akun_kas_bank_id,
        no_cek: form.no_cek || null,
        penerima: form.penerima || null,
        catatan: form.catatan || null,
        rincian: validRincian.map((r) => ({
          akun_id: r.akun_id,
          nilai: parseFloat(r.nilai),
        })),
      };

      if (!isEdit) {
        payload.no_bukti_auto = form.no_bukti_auto;
        if (form.no_bukti_auto) {
          if (!form.penomoran_id) {
            Swal.fire("Validasi", "Pilih kategori nomor bukti atau matikan No Bukti auto", "warning");
            setSaving(false);
            return;
          }
          payload.penomoran_id = form.penomoran_id;
        } else {
          payload.nomor_manual = form.nomor_manual || null;
        }
      }

      if (isEdit) {
        await api.put(`/pembayaran/${initialData.id}`, payload);
      } else {
        await api.post("/pembayaran", payload);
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

  const handleDokumenClick = () => {
    if (!isEdit) {
      Swal.fire({
        title: "Info",
        text: "Simpan pembayaran terlebih dahulu sebelum menambahkan dokumen lampiran.",
        icon: "info",
      });
      return;
    }
    setDokumenModalOpen(true);
  };

  if (!loaded) {
    return (
      <div className="pby-form-loading">
        <p>Memuat data...</p>
      </div>
    );
  }

  return (
    <div className="pby-form">
      {/* ============ HEADER FORM ============ */}
      <div className="pby-form-header">
        <div className="pby-form-header-left">
          {/* Kas/Bank */}
          <div className="pby-form-row">
            <label className="pby-form-label">
              Kas/Bank <span className="pby-req">*</span>
            </label>
            <div className="pby-form-control pby-form-control-md">
              <SearchableSelect
                value={form.akun_kas_bank_id}
                displayValue={
                  selectedKasBank ? `${selectedKasBank.kode} - ${selectedKasBank.nama}` : ""
                }
                placeholder="Cari/Pilih..."
                options={kasBankOptions}
                onSelect={(opt) => u("akun_kas_bank_id", opt.id)}
                renderOption={(opt) => (
                  <>
                    <div className="pby-ss-opt-main">{opt.nama}</div>
                    <div className="pby-ss-opt-sub">
                      <span>{opt.kode}</span>
                      <span className="pby-ss-opt-saldo">
                        {opt.mata_uang || "IDR"} {formatNumber(opt.saldo_nilai)}
                      </span>
                    </div>
                  </>
                )}
              />
            </div>

            {/* No Bukti # */}
            <div className="pby-form-nobukti">
              <span className="pby-form-label-inline">
                No Bukti # <span className="pby-req">*</span>
              </span>
              <label className="pby-toggle">
                <input
                  type="checkbox"
                  checked={form.no_bukti_auto}
                  onChange={(e) => u("no_bukti_auto", e.target.checked)}
                  disabled={isEdit}
                />
                <span className="pby-toggle-slider"></span>
              </label>

              {form.no_bukti_auto && !isEdit ? (
                <select
                  className="pby-form-select"
                  value={form.penomoran_id}
                  onChange={(e) => u("penomoran_id", e.target.value)}
                >
                  <option value="">— Pilih Kategori —</option>
                  {penomoranOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  className="pby-form-input"
                  value={form.nomor_manual}
                  onChange={(e) => u("nomor_manual", e.target.value)}
                  placeholder="Nomor manual"
                  readOnly={isEdit}
                />
              )}
            </div>
          </div>

          {/* Tanggal */}
          <div className="pby-form-row">
            <label className="pby-form-label">
              Tanggal <span className="pby-req">*</span>
            </label>
            <div className="pby-form-control pby-form-control-sm">
              <input
                type="date"
                value={form.tanggal}
                onChange={(e) => u("tanggal", e.target.value)}
              />
            </div>

            <button className="pby-btn-ambil">Ambil ▾</button>
          </div>
        </div>
      </div>

      {/* ============ BODY (sidebar tab kiri + content + panel aksi kanan) ============ */}
      <div className="pby-form-body">
        {/* Sidebar tab kiri */}
        <div className="pby-form-sidebar-left">
          <button
            className={`pby-sidebar-tab ${activeTab === "rincian" ? "active" : ""}`}
            onClick={() => setActiveTab("rincian")}
            title="Rincian Pembayaran"
          >
            <span className="pby-sidebar-icon pby-sidebar-icon-rincian">📋</span>
          </button>
          <button
            className={`pby-sidebar-tab ${activeTab === "info" ? "active" : ""}`}
            onClick={() => setActiveTab("info")}
            title="Info Lainnya"
          >
            <span className="pby-sidebar-icon pby-sidebar-icon-info">ℹ️</span>
          </button>
        </div>

        {/* Content area */}
        <div className="pby-form-content">
          {/* TAB: Rincian Pembayaran */}
          {activeTab === "rincian" && (
            <RincianTab
              rincian={form.rincian}
              akunOptions={akunRincianOptions}
              onAdd={addRincian}
              onUpdate={updateRincian}
              onRemove={removeRincian}
            />
          )}

          {/* TAB: Info Lainnya */}
          {activeTab === "info" && (
            <InfoLainnyaTab
              noCek={form.no_cek}
              penerima={form.penerima}
              catatan={form.catatan}
              onChange={u}
            />
          )}
        </div>

        {/* Panel aksi kanan */}
        <div className="pby-form-action-panel">
          <button
            className="pby-action-btn pby-action-save"
            onClick={handleSave}
            disabled={saving}
            title="Simpan"
          >
            {saving ? "..." : "💾"}
          </button>
          <button
            className="pby-action-btn pby-action-doc"
            onClick={handleDokumenClick}
            title="Dokumen"
          >
            📄
          </button>
          <button
            className="pby-action-btn pby-action-attach"
            onClick={handleDokumenClick}
            title="Lampiran"
          >
            📎
          </button>
          <button
            className="pby-action-btn pby-action-more"
            onClick={onCancel}
            title="Lainnya / Tutup"
          >
            ⋯
          </button>
        </div>
      </div>

      {/* ============ FOOTER — Total Nilai ============ */}
      <div className="pby-form-footer">
        <div className="pby-total-box">
          <span className="pby-total-label">Nilai</span>
          <span className="pby-total-value">{formatNumber(totalNilai)}</span>
        </div>
      </div>

      {/* ============ DOKUMEN MODAL ============ */}
      {dokumenModalOpen && isEdit && (
        <DokumenTransaksiModal
          pembayaranId={initialData.id}
          onClose={() => setDokumenModalOpen(false)}
        />
      )}
    </div>
  );
}

/* ========================================
   RINCIAN TAB
======================================== */
function RincianTab({ rincian, akunOptions, onAdd, onUpdate, onRemove }) {
  return (
    <div className="pby-rincian-tab">
      <div className="pby-rincian-header">
        <div className="pby-rincian-search">
          <SearchableSelect
            value=""
            displayValue=""
            placeholder="Cari/Pilih Akun Perkiraan..."
            options={akunOptions}
            onSelect={(opt) => {
              // Cari baris kosong → isi, atau tambah baris baru
              const emptyIdx = rincian.findIndex((r) => !r.akun_id);
              if (emptyIdx >= 0) {
                onUpdate(emptyIdx, "akun_id", opt.id);
              } else {
                onAdd();
                // Update di baris baru (index terakhir + 1)
                setTimeout(() => {
                  onUpdate(rincian.length, "akun_id", opt.id);
                }, 0);
              }
            }}
            renderOption={(opt) => (
              <>
                <div className="pby-ss-opt-main">{opt.nama}</div>
                <div className="pby-ss-opt-sub">
                  <span>{opt.kode}</span>
                  <span className="pby-ss-opt-tipe">{opt.tipe_akun_label}</span>
                </div>
              </>
            )}
          />
        </div>
        <h3 className="pby-rincian-title">
          Rincian Pembayaran <span className="pby-req">*</span>
        </h3>
      </div>

      <table className="pby-rincian-tbl">
        <thead>
          <tr>
            <th style={{ width: 30 }}></th>
            <th style={{ width: 120 }}>Akun</th>
            <th>Nama Akun</th>
            <th style={{ width: 180, textAlign: "right" }}>Nilai</th>
            <th style={{ width: 40 }}></th>
          </tr>
        </thead>
        <tbody>
          {rincian.length === 0 ? (
            <tr>
              <td colSpan="5" className="pby-rincian-empty">
                Belum ada data
              </td>
            </tr>
          ) : (
            rincian.map((r, idx) => {
              const akun = akunOptions.find((o) => o.id === r.akun_id);
              return (
                <tr key={r.id}>
                  <td className="pby-rincian-drag">☰</td>
                  <td>
                    <span className="pby-rincian-kode">{akun?.kode || "-"}</span>
                  </td>
                  <td>
                    <SearchableSelect
                      value={r.akun_id}
                      displayValue={akun ? akun.nama : ""}
                      placeholder="Pilih akun..."
                      options={akunOptions}
                      onSelect={(opt) => onUpdate(idx, "akun_id", opt.id)}
                      renderOption={(opt) => (
                        <>
                          <div className="pby-ss-opt-main">{opt.nama}</div>
                          <div className="pby-ss-opt-sub">
                            <span>{opt.kode}</span>
                            <span className="pby-ss-opt-tipe">{opt.tipe_akun_label}</span>
                          </div>
                        </>
                      )}
                    />
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <input
                      type="number"
                      className="pby-rincian-nilai-input"
                      value={r.nilai || ""}
                      onChange={(e) =>
                        onUpdate(idx, "nilai", parseFloat(e.target.value) || 0)
                      }
                      min="0"
                      step="any"
                    />
                  </td>
                  <td>
                    <button
                      className="pby-btn-remove-row"
                      onClick={() => onRemove(idx)}
                      title="Hapus baris"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      <div className="pby-rincian-addrow">
        <button className="pby-btn-addrow" onClick={onAdd}>
          ＋ Tambah Baris
        </button>
      </div>
    </div>
  );
}

/* ========================================
   INFO LAINNYA TAB
======================================== */
function InfoLainnyaTab({ noCek, penerima, catatan, onChange }) {
  return (
    <div className="pby-info-tab">
      <h3 className="pby-info-title">
        <span className="pby-info-icon">🗒️</span> Info lainnya
      </h3>

      <div className="pby-info-row">
        <label className="pby-info-label">No Cek #</label>
        <input
          type="text"
          className="pby-info-input pby-info-input-sm"
          value={noCek || ""}
          onChange={(e) => onChange("no_cek", e.target.value)}
        />
      </div>

      <div className="pby-info-row">
        <label className="pby-info-label">Penerima</label>
        <textarea
          className="pby-info-textarea"
          rows={2}
          value={penerima || ""}
          onChange={(e) => onChange("penerima", e.target.value)}
        />
      </div>

      <div className="pby-info-row">
        <label className="pby-info-label">Catatan</label>
        <textarea
          className="pby-info-textarea"
          rows={3}
          value={catatan || ""}
          onChange={(e) => onChange("catatan", e.target.value)}
        />
      </div>
    </div>
  );
}
