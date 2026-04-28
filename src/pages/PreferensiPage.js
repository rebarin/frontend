import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./PreferensiPage.css";

const sidebarSections = [
  { key: "perusahaan", label: "Perusahaan" },
  { key: "fitur", label: "Fitur" },
  { key: "pajak", label: "Pajak", accent: true },
  { key: "penjualan", label: "Penjualan" },
  { key: "pembelian", label: "Pembelian" },
  { key: "pembatasan", label: "Pembatasan" },
  { key: "persetujuan", label: "Persetujuan" },
  { key: "lampiran", label: "Lampiran" },
  { key: "atribut-tambahan", label: "Atribut Tambahan" },
  { key: "akun-perkiraan", label: "Akun Perkiraan" },
  { key: "lain-lain", label: "Lain-lain" },
];

/**
 * ✅ Sections yang menyimpan ke /preferences (tabel businesses langsung)
 * Section lain menyimpan ke /settings/:section
 */
const PREFERENCES_SECTIONS = ["perusahaan", "pajak"];

function getBusinessId() {
  try {
    const saved = localStorage.getItem("activeBusiness");
    if (saved) return JSON.parse(saved).id;
  } catch {}
  return null;
}

export default function PreferensiPage() {
  const [activeSection, setActiveSection] = useState("perusahaan");
  const [activeSubTab, setActiveSubTab] = useState(null);
  const [prefData, setPrefData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ✅ Refs untuk section-level save functions
  const [sectionSaveFn, setSectionSaveFn] = useState(null);

  const businessId = getBusinessId();

  // Load preferences
  const loadPreferences = useCallback(async () => {
    if (!businessId) { setLoading(false); return; }
    try {
      const res = await api.get(`/businesses/${businessId}/preferences`);
      setPrefData(res.data);
    } catch (err) {
      console.error("LOAD PREF ERROR:", err);
    } finally {
      setLoading(false);
    }
  }, [businessId]);

  useEffect(() => { loadPreferences(); }, [loadPreferences]);

  /**
   * ✅ FIX: Smart save — routes ke endpoint yang benar berdasarkan section aktif
   */
  const handleSave = async () => {
    if (!businessId || saving) return;

    // Jika section punya save function sendiri (fitur, penjualan, pembelian, dll)
    if (sectionSaveFn) {
      await sectionSaveFn();
      return;
    }

    // Untuk section perusahaan & pajak → simpan ke /preferences
    if (PREFERENCES_SECTIONS.includes(activeSection)) {
      if (!prefData) return;
      try {
        setSaving(true);

        // ✅ FIX: Format tanggal sebelum dikirim ke backend
        const dataToSend = { ...prefData };
        if (dataToSend.tgl_mulai_data && dataToSend.tgl_mulai_data.includes("T")) {
          dataToSend.tgl_mulai_data = dataToSend.tgl_mulai_data.split("T")[0];
        }

        await api.put(`/businesses/${businessId}/preferences`, dataToSend);
        Swal.fire({ title: "Tersimpan!", text: "Preferensi perusahaan berhasil disimpan", icon: "success", timer: 1500, showConfirmButton: false });
      } catch (err) {
        Swal.fire("Gagal", err.response?.data?.message || "Gagal menyimpan preferensi", "error");
      } finally {
        setSaving(false);
      }
      return;
    }

    // Untuk section lain yang belum punya handler → tampilkan info
    Swal.fire({ title: "Info", text: "Gunakan tombol Simpan di dalam section ini", icon: "info", timer: 1500, showConfirmButton: false });
  };

  const updateField = (key, value) => {
    setPrefData(prev => ({ ...prev, [key]: value }));
  };

  // ✅ Register/unregister section save function
  const registerSave = useCallback((fn) => {
    setSectionSaveFn(() => fn);
  }, []);

  const unregisterSave = useCallback(() => {
    setSectionSaveFn(null);
  }, []);

  const renderContent = () => {
    switch (activeSection) {
      case "perusahaan": return <PerusahaanSection data={prefData} updateField={updateField} activeSubTab={activeSubTab} setActiveSubTab={setActiveSubTab} loading={loading} />;
      case "fitur": return <FiturSection activeSubTab={activeSubTab} setActiveSubTab={setActiveSubTab} registerSave={registerSave} unregisterSave={unregisterSave} />;
      case "pajak": return <PajakSection data={prefData} updateField={updateField} activeSubTab={activeSubTab} setActiveSubTab={setActiveSubTab} />;
      case "penjualan": return <PenjualanSection registerSave={registerSave} unregisterSave={unregisterSave} />;
      case "pembelian": return <PembelianSection registerSave={registerSave} unregisterSave={unregisterSave} />;
      case "pembatasan": return <PembatasanSection activeSubTab={activeSubTab} setActiveSubTab={setActiveSubTab} registerSave={registerSave} unregisterSave={unregisterSave} />;
      case "persetujuan": return <PersetujuanSection activeSubTab={activeSubTab} setActiveSubTab={setActiveSubTab} registerSave={registerSave} unregisterSave={unregisterSave} />;
      case "lampiran": return <LampiranSection activeSubTab={activeSubTab} setActiveSubTab={setActiveSubTab} registerSave={registerSave} unregisterSave={unregisterSave} />;
      case "atribut-tambahan": return <AtributTambahanSection />;
      case "akun-perkiraan": return <AkunPerkiraanSection registerSave={registerSave} unregisterSave={unregisterSave} />;
      case "lain-lain": return <LainLainSection registerSave={registerSave} unregisterSave={unregisterSave} />;
      default: return <Placeholder name={activeSection} />;
    }
  };

  return (
    <div className="pref-layout">
      <div className="pref-sidebar">
        {sidebarSections.map((s) => (
          <div key={s.key} className={`pref-sidebar-item ${activeSection === s.key ? "active" : ""} ${s.accent ? "accent" : ""}`} onClick={() => { setActiveSection(s.key); setActiveSubTab(null); setSectionSaveFn(null); }}>{s.label}</div>
        ))}
      </div>
      <div className="pref-content">{renderContent()}</div>
      <div className="pref-footer">
        <button className="pref-help-btn">💡</button>
        <button className="pref-save-btn" onClick={handleSave} disabled={saving}>
          {saving ? "Menyimpan..." : "💾 Simpan"}
        </button>
      </div>
    </div>
  );
}

/* ============ HELPERS ============ */
function Placeholder({ name }) { return <div style={{ padding: 40, textAlign: "center", color: "#999" }}><p>{name}</p></div>; }
function FormRow({ label, children }) { return <div className="pref-form-row"><label className="pref-form-label">{label}</label><div className="pref-form-field">{children}</div></div>; }
function Check({ label, checked, onChange, link }) { return <label className="pref-check-item"><input type="checkbox" checked={checked || false} onChange={onChange} /><span>{label}</span>{link && <span className="pref-link">(Pelajari lebih lanjut)</span>}</label>; }
function Radio({ name, label, checked, onChange }) { return <label className="pref-radio-item"><input type="radio" name={name} checked={checked || false} onChange={onChange || (() => {})} /><span>{label}</span></label>; }
function SubTabs({ tabs, active, onChange }) { return <div className="pref-tabs">{tabs.map(t => <button key={t.key} className={`pref-tab ${active === t.key ? "active" : ""}`} onClick={() => onChange(t.key)}>{t.label}</button>)}</div>; }
function Warning({ text }) { return <div className="pref-warning">⚠️ {text}</div>; }

/* ============ PERUSAHAAN (connected to API) ============ */
function PerusahaanSection({ data, updateField, activeSubTab, setActiveSubTab, loading }) {
  const tab = activeSubTab || "info";

  if (loading) return <p style={{ color: "#999", padding: 20 }}>Memuat data perusahaan...</p>;
  if (!data) return <p style={{ color: "#999", padding: 20 }}>Tidak ada data business aktif. Pilih business dari Manage terlebih dahulu.</p>;

  return (
    <div>
      <SubTabs tabs={[{ key: "info", label: "Info Perusahaan" }, { key: "alamat", label: "Alamat" }]} active={tab} onChange={setActiveSubTab} />
      {tab === "info" ? (
        <div className="pref-form">
          <FormRow label="Nama">
            <input value={data.name || ""} onChange={(e) => updateField("name", e.target.value)} />
          </FormRow>
          <FormRow label="Kategori Usaha">
            <input value={data.kategori_usaha || ""} onChange={(e) => updateField("kategori_usaha", e.target.value)} placeholder="Cari kategori..." />
          </FormRow>
          <FormRow label="Bidang Usaha">
            <input value={data.bidang_usaha || ""} onChange={(e) => updateField("bidang_usaha", e.target.value)} placeholder="Cari bidang usaha..." />
          </FormRow>
          <FormRow label="Telepon">
            <input value={data.telepon || ""} onChange={(e) => updateField("telepon", e.target.value)} placeholder="Telepon" />
          </FormRow>
          <FormRow label="Faksimili">
            <input value={data.faksimili || ""} onChange={(e) => updateField("faksimili", e.target.value)} placeholder="Faksimili" />
          </FormRow>
          <FormRow label="Email">
            <input value={data.email || ""} onChange={(e) => updateField("email", e.target.value)} placeholder="Email" />
          </FormRow>
          <FormRow label="Tgl Mulai Data">
            <input type="date" value={data.tgl_mulai_data ? data.tgl_mulai_data.split("T")[0] : ""} onChange={(e) => updateField("tgl_mulai_data", e.target.value)} />
          </FormRow>
          <FormRow label="Periode Akuntansi">
            <select value={data.periode_akuntansi || "Januari - Desember"} onChange={(e) => updateField("periode_akuntansi", e.target.value)}>
              <option>Januari - Desember</option>
              <option>Februari - Januari</option>
              <option>Maret - Februari</option>
              <option>April - Maret</option>
            </select>
          </FormRow>
          <FormRow label="Mata Uang">
            <input value={data.mata_uang || "Indonesian Rupiah"} readOnly style={{ background: "#f3f5f8" }} />
          </FormRow>
        </div>
      ) : (
        <div className="pref-form">
          <FormRow label="Alamat">
            <textarea value={data.alamat_jalan || ""} onChange={(e) => updateField("alamat_jalan", e.target.value)} placeholder="Jalan" rows={3} />
          </FormRow>
          <FormRow label="">
            <input value={data.alamat_kota_kabupaten || ""} onChange={(e) => updateField("alamat_kota_kabupaten", e.target.value)} placeholder="Cari Kota/Kabupaten..." />
          </FormRow>
          <FormRow label="">
            <input value={data.alamat_kota || ""} onChange={(e) => updateField("alamat_kota", e.target.value)} placeholder="Kota" />
          </FormRow>
          <div className="pref-form-row-inline">
            <input value={data.alamat_provinsi || ""} onChange={(e) => updateField("alamat_provinsi", e.target.value)} placeholder="Provinsi" />
            <input value={data.alamat_kpos || ""} onChange={(e) => updateField("alamat_kpos", e.target.value)} placeholder="K.Pos" />
          </div>
          <FormRow label="">
            <input value={data.alamat_negara || "Indonesia"} onChange={(e) => updateField("alamat_negara", e.target.value)} placeholder="Negara" />
          </FormRow>
        </div>
      )}
    </div>
  );
}

/* ============ FITUR (✅ NOW connected to API via /settings/fitur) ============ */
function FiturSection({ activeSubTab, setActiveSubTab, registerSave, unregisterSave }) {
  const businessId = getBusinessId();
  const tab = activeSubTab || "perusahaan";

  const [data, setData] = useState({
    // Perusahaan - Fitur Dasar
    multi_cabang: false,
    multi_mata_uang: false,
    pajak: true,
    persetujuan: true,
    pencatatan_aset: true,
    anggaran_dan_target: true,
    // Metode Biaya Persediaan
    metode_biaya: "rata_rata",
    // Pusat Laba & Biaya
    departemen: false,
    proyek: false,
    kategori_keuangan: false,
    // Lainnya
    pinjaman_karyawan: false,
    // Penjualan
    penawaran_pesanan_penjualan: true,
    retur_penjualan: true,
    tukar_faktur: false,
    penyesuaian_harga_diskon: true,
    faktur_dimuka: false,
    tenaga_penjual: true,
    klaim_pelanggan: false,
    pengepakan_barang: false,
    pembayaran_kode_unik: false,
    konsinyasi_barang: true,
    jasa_pengiriman: true,
    syarat_pembayaran: true,
    pengaturan_pos: false,
    bca_smartlink: false,
    uob_smartlink: false,
    mandiri_smartlink: false,
    // Pembelian
    pesanan_pembelian: true,
    klaim_pemasok: false,
    daftar_harga_pemasok: true,
    tagihan_dimuka: false,
    biaya_pembelian_pemasok_lain: true,
    // Persediaan
    permintaan_barang: true,
    multi_gudang: true,
    multi_satuan_barang: true,
    nomor_serial_produksi: true,
    produksi_sederhana: true,
    manufaktur: false,
  });

  useEffect(() => {
    if (!businessId) return;
    api.get(`/businesses/${businessId}/settings/fitur`)
      .then(res => { if (res.data && Object.keys(res.data).length > 0) setData(prev => ({ ...prev, ...res.data })); })
      .catch(console.error);
  }, [businessId]);

  const save = async () => {
    if (!businessId) return;
    try {
      await api.put(`/businesses/${businessId}/settings/fitur`, data);
      Swal.fire({ title: "Tersimpan!", text: "Pengaturan fitur berhasil disimpan", icon: "success", timer: 1500, showConfirmButton: false });
    } catch { Swal.fire("Gagal", "Gagal menyimpan pengaturan fitur", "error"); }
  };

  // ✅ Register save ke footer button
  useEffect(() => {
    registerSave(save);
    return () => unregisterSave();
  }, [data, businessId]);

  const toggle = (key) => setData(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div>
      <SubTabs tabs={[{ key: "perusahaan", label: "Perusahaan" }, { key: "penjualan", label: "Penjualan" }, { key: "pembelian", label: "Pembelian" }, { key: "persediaan", label: "Persediaan" }]} active={tab} onChange={setActiveSubTab} />

      {tab === "perusahaan" && (
        <div className="pref-columns">
          <div>
            <h4 className="pref-section-title blue">📊 Fitur Dasar</h4>
            <Check label="Multi Cabang" checked={data.multi_cabang} onChange={() => toggle("multi_cabang")} link />
            <Check label="Multi Mata Uang" checked={data.multi_mata_uang} onChange={() => toggle("multi_mata_uang")} />
            <Check label="Pajak" checked={data.pajak} onChange={() => toggle("pajak")} />
            <Check label="Persetujuan (Approval)" checked={data.persetujuan} onChange={() => toggle("persetujuan")} />
            <Check label="Pencatatan Aset" checked={data.pencatatan_aset} onChange={() => toggle("pencatatan_aset")} />
            <Check label="Anggaran dan Target" checked={data.anggaran_dan_target} onChange={() => toggle("anggaran_dan_target")} />

            <h4 className="pref-section-title blue" style={{ marginTop: 20 }}>📊 Metode Biaya Persediaan</h4>
            <Radio name="metode" label="Rata-rata" checked={data.metode_biaya === "rata_rata"} onChange={() => setData(prev => ({ ...prev, metode_biaya: "rata_rata" }))} />
            <Radio name="metode" label="FIFO (First In First Out)" checked={data.metode_biaya === "fifo"} onChange={() => setData(prev => ({ ...prev, metode_biaya: "fifo" }))} />
          </div>
          <div>
            <h4 className="pref-section-title blue">📊 Pusat Laba & Biaya</h4>
            <Check label="Departemen" checked={data.departemen} onChange={() => toggle("departemen")} />
            <Check label="Proyek" checked={data.proyek} onChange={() => toggle("proyek")} />
            <Check label="Kategori Keuangan" checked={data.kategori_keuangan} onChange={() => toggle("kategori_keuangan")} link />

            <h4 className="pref-section-title blue" style={{ marginTop: 20 }}>📋 Lainnya</h4>
            <Check label="Pinjaman Karyawan" checked={data.pinjaman_karyawan} onChange={() => toggle("pinjaman_karyawan")} />
          </div>
        </div>
      )}

      {tab === "penjualan" && (
        <div className="pref-columns">
          <div>
            <h4 className="pref-section-title blue">📊 Penjualan</h4>
            <Check label="Penawaran dan Pesanan Penjualan" checked={data.penawaran_pesanan_penjualan} onChange={() => toggle("penawaran_pesanan_penjualan")} />
            <Check label="Retur Penjualan" checked={data.retur_penjualan} onChange={() => toggle("retur_penjualan")} />
            <Check label="Tukar Faktur" checked={data.tukar_faktur} onChange={() => toggle("tukar_faktur")} />
            <Check label="Penyesuaian Harga/Diskon" checked={data.penyesuaian_harga_diskon} onChange={() => toggle("penyesuaian_harga_diskon")} />
            <Check label="Faktur Dimuka (Mendahului Pengiriman)" checked={data.faktur_dimuka} onChange={() => toggle("faktur_dimuka")} />
            <Check label="Tenaga Penjual (Salesman)" checked={data.tenaga_penjual} onChange={() => toggle("tenaga_penjual")} />
            <Check label="Klaim Pelanggan" checked={data.klaim_pelanggan} onChange={() => toggle("klaim_pelanggan")} />
            <Check label="Pengepakan Barang" checked={data.pengepakan_barang} onChange={() => toggle("pengepakan_barang")} />
            <Check label="Pembayaran dengan Kode Unik" checked={data.pembayaran_kode_unik} onChange={() => toggle("pembayaran_kode_unik")} link />
          </div>
          <div>
            <h4 className="pref-section-title blue">📋 Lainnya</h4>
            <Check label="Konsinyasi Barang" checked={data.konsinyasi_barang} onChange={() => toggle("konsinyasi_barang")} />
            <Check label="Jasa Pengiriman" checked={data.jasa_pengiriman} onChange={() => toggle("jasa_pengiriman")} />
            <Check label="Syarat Pembayaran" checked={data.syarat_pembayaran} onChange={() => toggle("syarat_pembayaran")} />
            <Check label="Pengaturan POS" checked={data.pengaturan_pos} onChange={() => toggle("pengaturan_pos")} link />
            <Check label="BCA SmartLink Integration" checked={data.bca_smartlink} onChange={() => toggle("bca_smartlink")} link />
            <Check label="UOB SmartLink Integration" checked={data.uob_smartlink} onChange={() => toggle("uob_smartlink")} link />
            <Check label="Mandiri SmartLink Integration" checked={data.mandiri_smartlink} onChange={() => toggle("mandiri_smartlink")} link />
          </div>
        </div>
      )}

      {tab === "pembelian" && (
        <div>
          <h4 className="pref-section-title blue">🛒 Pembelian</h4>
          <Check label="Pesanan Pembelian" checked={data.pesanan_pembelian} onChange={() => toggle("pesanan_pembelian")} />
          <Check label="Klaim Pemasok" checked={data.klaim_pemasok} onChange={() => toggle("klaim_pemasok")} />
          <Check label="Daftar Harga Pemasok" checked={data.daftar_harga_pemasok} onChange={() => toggle("daftar_harga_pemasok")} />
          <Check label="Tagihan Dimuka (Mendahului Terima Barang)" checked={data.tagihan_dimuka} onChange={() => toggle("tagihan_dimuka")} />
          <Check label="Biaya Pembelian oleh Pemasok lain" checked={data.biaya_pembelian_pemasok_lain} onChange={() => toggle("biaya_pembelian_pemasok_lain")} />
        </div>
      )}

      {tab === "persediaan" && (
        <div>
          <h4 className="pref-section-title blue">📦 Persediaan</h4>
          <Check label="Permintaan Barang" checked={data.permintaan_barang} onChange={() => toggle("permintaan_barang")} />
          <Check label="Multi Gudang" checked={data.multi_gudang} onChange={() => toggle("multi_gudang")} />
          <Check label="Multi Satuan Barang" checked={data.multi_satuan_barang} onChange={() => toggle("multi_satuan_barang")} />
          <Check label="Nomor Serial/Produksi" checked={data.nomor_serial_produksi} onChange={() => toggle("nomor_serial_produksi")} />
          <Check label="Produksi Sederhana" checked={data.produksi_sederhana} onChange={() => toggle("produksi_sederhana")} />
          <Check label="Manufaktur" checked={data.manufaktur} onChange={() => toggle("manufaktur")} link />
        </div>
      )}
    </div>
  );
}

/* ============ PAJAK ============ */
function PajakSection({ data, updateField, activeSubTab, setActiveSubTab }) {
  const tab = activeSubTab || "info";
  return (
    <div>
      <SubTabs tabs={[{ key: "info", label: "Info Perusahaan" }, { key: "alamat", label: "Alamat" }, { key: "lainnya", label: "Lainnya" }]} active={tab} onChange={setActiveSubTab} />
      {tab === "info" && <div className="pref-form"><FormRow label="Nama"><input value={data?.name || ""} onChange={(e) => updateField("name", e.target.value)} /></FormRow><FormRow label="NPWP"><input placeholder="NPWP" /></FormRow></div>}
      {tab === "alamat" && <div className="pref-form"><FormRow label="Alamat"><textarea value={data?.alamat_jalan || ""} onChange={(e) => updateField("alamat_jalan", e.target.value)} placeholder="Jalan" rows={3} /></FormRow><div className="pref-form-row-inline"><input value={data?.alamat_kota || ""} onChange={(e) => updateField("alamat_kota", e.target.value)} placeholder="Kota" /><input value={data?.alamat_kpos || ""} onChange={(e) => updateField("alamat_kpos", e.target.value)} placeholder="K.Pos" /></div><FormRow label=""><input value={data?.alamat_provinsi || ""} onChange={(e) => updateField("alamat_provinsi", e.target.value)} placeholder="Provinsi" /></FormRow><FormRow label=""><input value={data?.alamat_negara || "Indonesia"} onChange={(e) => updateField("alamat_negara", e.target.value)} placeholder="Negara" /></FormRow></div>}
      {tab === "lainnya" && <div className="pref-form"><FormRow label="Menggunakan alamat"><div style={{ display: "flex", gap: 24 }}><Radio name="alamat-pajak" label="Pajak Pelanggan" /><Radio name="alamat-pajak" label="Faktur Penjualan" checked /></div></FormRow><FormRow label="Referensi e-Faktur"><Check label="Sertakan Nomor Faktur" checked /><Check label="Sertakan Nomor PO" /></FormRow><FormRow label="Tampilkan Kuantitas dan Harga secara Default"><Check label="Ya" /></FormRow><FormRow label="Default DPP 11/12"><Check label="Ya" /></FormRow></div>}
    </div>
  );
}

/* ============ PENJUALAN (connected to API) ============ */
function PenjualanSection({ registerSave, unregisterSave }) {
  const businessId = getBusinessId();
  const [data, setData] = useState({
    tutup_otomatis: false,
    tutup_otomatis_hari: 30,
    opsi_nilai_retur: "bpp_faktur",
    opsi_barang_tidak_kembali: "hpp_barang",
    opsi_barang_tidak_kembali_akun: "",
    perbarui_biaya_retur: false,
    pelanggan_baru_termasuk_pajak: false
  });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!businessId) return;
    api.get(`/businesses/${businessId}/settings/penjualan`)
      .then(res => { if (res.data && Object.keys(res.data).length > 0) setData(prev => ({ ...prev, ...res.data })); })
      .catch(console.error)
      .finally(() => setLoaded(true));
  }, [businessId]);

  const save = async () => {
    if (!businessId) return;
    try {
      await api.put(`/businesses/${businessId}/settings/penjualan`, data);
      Swal.fire({ title: "Tersimpan!", text: "Pengaturan penjualan berhasil disimpan", icon: "success", timer: 1500, showConfirmButton: false });
    } catch { Swal.fire("Gagal", "Gagal menyimpan pengaturan", "error"); }
  };

  useEffect(() => {
    registerSave(save);
    return () => unregisterSave();
  }, [data, businessId]);

  const update = (key, val) => setData(prev => ({ ...prev, [key]: val }));

  return (
    <div>
      <SubTabs tabs={[{ key: "p", label: "Penjualan" }]} active="p" onChange={() => {}} />

      <h4 className="pref-section-title blue">📋 Pesanan Penjualan</h4>
      <div className="pref-setting-row">
        <label className="pref-check-item">
          <input type="checkbox" checked={data.tutup_otomatis} onChange={(e) => update("tutup_otomatis", e.target.checked)} />
          <span>Tutup otomatis</span>
        </label>
        <p className="pref-desc">Menutup otomatis pesanan penjualan yang tidak diproses selama jumlah hari yang ditentukan setelah tanggal kirim.</p>
        {data.tutup_otomatis && (
          <div className="pref-inline-input">
            <span>Setelah</span>
            <input type="number" value={data.tutup_otomatis_hari} onChange={(e) => update("tutup_otomatis_hari", parseInt(e.target.value) || 0)} style={{ width: 60 }} />
            <span>hari dari tanggal kirim</span>
          </div>
        )}
      </div>

      <h4 className="pref-section-title blue">↩️ Retur Penjualan</h4>

      <div className="pref-setting-row">
        <p className="pref-bold-text">Opsi Nilai Barang yang di Retur (Nilai pengembalian yang dijurnal)</p>
        <p className="pref-desc">Menentukan nilai barang/persediaan yang akan dijurnal (dijadikan nilai persediaan) pada transaksi retur penjualan.</p>
        <label className="pref-radio-item">
          <input type="radio" name="opsi-retur" checked={data.opsi_nilai_retur === "harga_beli"} onChange={() => update("opsi_nilai_retur", "harga_beli")} />
          <span>Harga Beli/Biaya masuk terakhir</span>
        </label>
        <label className="pref-radio-item">
          <input type="radio" name="opsi-retur" checked={data.opsi_nilai_retur === "bpp_faktur"} onChange={() => update("opsi_nilai_retur", "bpp_faktur")} />
          <span>BPP Faktur Penjualan</span>
        </label>
        <p className="pref-desc" style={{ marginLeft: 24 }}>Nilai persediaan yang dijurnal atau yang dikembalikan dalam stok gudang sesuai dengan nilai BPP dari Faktur Penjualannya.</p>
      </div>

      <div className="pref-setting-row">
        <p className="pref-bold-text">Opsi Jika barang TIDAK dikembalikan saat Retur</p>
        <p className="pref-desc">Menentukan alokasi jurnal pada transaksi retur penjualan jika barang tidak dikembalikan.</p>
        <label className="pref-radio-item">
          <input type="radio" name="opsi-no-return" checked={data.opsi_barang_tidak_kembali === "hpp_barang"} onChange={() => update("opsi_barang_tidak_kembali", "hpp_barang")} />
          <span>Dibebankan ke akun HPP barang</span>
        </label>
        <label className="pref-radio-item">
          <input type="radio" name="opsi-no-return" checked={data.opsi_barang_tidak_kembali === "akun_lain"} onChange={() => update("opsi_barang_tidak_kembali", "akun_lain")} />
          <span>Dibebankan ke akun</span>
        </label>
        {data.opsi_barang_tidak_kembali === "akun_lain" && (
          <div style={{ marginLeft: 24, marginTop: 4 }}>
            <input value={data.opsi_barang_tidak_kembali_akun} onChange={(e) => update("opsi_barang_tidak_kembali_akun", e.target.value)} placeholder="Cari/Pilih Akun..." style={{ width: 300, padding: "6px 10px", border: "1px solid #ccc", borderRadius: 3, fontSize: 13 }} />
          </div>
        )}
      </div>

      <div className="pref-setting-row">
        <label className="pref-check-item">
          <input type="checkbox" checked={data.perbarui_biaya_retur} onChange={(e) => update("perbarui_biaya_retur", e.target.checked)} />
          <span>Perbarui biaya barang saat simpan ulang Retur Penjualan</span>
        </label>
        <p className="pref-desc">Nilai biaya barang yang diretur akan mengikuti biaya barang terbaru saat transaksi retur tersebut dilakukan pengubahan.</p>
      </div>

      <h4 className="pref-section-title blue">👤 Pelanggan</h4>
      <div className="pref-setting-row">
        <label className="pref-check-item">
          <input type="checkbox" checked={data.pelanggan_baru_termasuk_pajak} onChange={(e) => update("pelanggan_baru_termasuk_pajak", e.target.checked)} />
          <span>Pelanggan baru selalu termasuk pajak</span>
        </label>
        <p className="pref-desc">Dengan mencentang fitur ini, maka setiap membuat data pelanggan baru, nilai harga jualnya akan termasuk nilai PPN.</p>
      </div>

      <div style={{ marginTop: 20 }}>
        <button className="pref-section-save-btn" onClick={save}>💾 Simpan Pengaturan Penjualan</button>
      </div>
    </div>
  );
}

/* ============ PEMBELIAN (connected to API) ============ */
function PembelianSection({ registerSave, unregisterSave }) {
  const businessId = getBusinessId();
  const [data, setData] = useState({
    tutup_otomatis: false,
    tutup_otomatis_hari: 30,
    penerimaan_barang: "diperbarui_periode_sama",
    akun_selisih_belum_tertagih: "[5101] Beban Pokok Penjualan",
    pembelian_aset: "",
    akun_selisih_biaya: "[5101] Beban Pokok Penjualan",
    tanggal_jurnal: "tanggal_tagihan_biaya",
    akun_kas_penampung: ""
  });

  useEffect(() => {
    if (!businessId) return;
    api.get(`/businesses/${businessId}/settings/pembelian`)
      .then(res => { if (res.data && Object.keys(res.data).length > 0) setData(prev => ({ ...prev, ...res.data })); })
      .catch(console.error);
  }, [businessId]);

  const save = async () => {
    if (!businessId) return;
    try {
      await api.put(`/businesses/${businessId}/settings/pembelian`, data);
      Swal.fire({ title: "Tersimpan!", text: "Pengaturan pembelian berhasil disimpan", icon: "success", timer: 1500, showConfirmButton: false });
    } catch { Swal.fire("Gagal", "Gagal menyimpan pengaturan", "error"); }
  };

  useEffect(() => {
    registerSave(save);
    return () => unregisterSave();
  }, [data, businessId]);

  const update = (key, val) => setData(prev => ({ ...prev, [key]: val }));

  return (
    <div>
      <SubTabs tabs={[{ key: "p", label: "Pembelian" }]} active="p" onChange={() => {}} />

      {/* ===== PESANAN PEMBELIAN ===== */}
      <h4 className="pref-section-title blue">🛒 Pesanan Pembelian</h4>
      <div className="pref-setting-row">
        <label className="pref-check-item">
          <input type="checkbox" checked={data.tutup_otomatis} onChange={(e) => update("tutup_otomatis", e.target.checked)} />
          <span>Tutup otomatis</span>
        </label>
        <p className="pref-desc">Melakukan pengaturan untuk menutup otomatis pesanan pembelian yang tidak diproses selama jumlah hari yang ditentukan setelah tanggal kirim.</p>
        {data.tutup_otomatis && (
          <div className="pref-inline-input">
            <span>Setelah</span>
            <input type="number" value={data.tutup_otomatis_hari} onChange={(e) => update("tutup_otomatis_hari", parseInt(e.target.value) || 0)} style={{ width: 60 }} />
            <span>hari dari tanggal kirim</span>
          </div>
        )}
      </div>

      {/* ===== PENERIMAAN BARANG ===== */}
      <h4 className="pref-section-title blue">📦 Penerimaan Barang</h4>
      <div className="pref-setting-row">
        <p className="pref-bold-text">Biaya Penerimaan Barang akan di update oleh Tagihan dengan pilihan berikut</p>
        <label className="pref-radio-item">
          <input type="radio" name="penerimaan" checked={data.penerimaan_barang === "diperbarui"} onChange={() => update("penerimaan_barang", "diperbarui")} />
          <span>Diperbarui oleh Tagihan</span>
        </label>
        <p className="pref-desc">Nilai persediaan akan mengikuti nilai harga beli pada Faktur Pembeliannya.</p>
        <label className="pref-radio-item">
          <input type="radio" name="penerimaan" checked={data.penerimaan_barang === "tidak_diperbarui"} onChange={() => update("penerimaan_barang", "tidak_diperbarui")} />
          <span>Tidak diperbarui oleh Tagihan</span>
        </label>
        <p className="pref-desc">Nilai persediaan tidak akan mengikuti nilai harga beli pada Faktur Pembeliannya.</p>
        <label className="pref-radio-item">
          <input type="radio" name="penerimaan" checked={data.penerimaan_barang === "diperbarui_periode_sama"} onChange={() => update("penerimaan_barang", "diperbarui_periode_sama")} />
          <span>Diperbarui jika tanggal tagihan pertama dalam periode yang sama dengan penerimaan barang</span>
        </label>
        <p className="pref-desc">Nilai persediaan akan mengikuti nilai harga beli pada Faktur Pembelian, jika transaksi Faktur Pembelian dan Penerimaan Barang berada dalam periode yang sama.</p>
      </div>

      <div className="pref-setting-row">
        <p className="pref-bold-text">Akun selisih pembelian belum tertagih</p>
        <p className="pref-desc">Akun ini berfungsi untuk menampung selisih nilai persediaan pada transaksi penerimaan barang dengan faktur pembeliannya. Secara default otomatis terisi dengan akun beban pokok penjualan, namun Anda bisa melakukan pengubahan ke akun lainnya.</p>
        <div className="pref-form" style={{ maxWidth: 500 }}>
          <input value={data.akun_selisih_belum_tertagih} onChange={(e) => update("akun_selisih_belum_tertagih", e.target.value)} placeholder="Cari/Pilih Akun Perkiraan..." />
        </div>
      </div>

      {/* ===== FAKTUR PEMBELIAN ===== */}
      <h4 className="pref-section-title blue">🧾 Faktur Pembelian</h4>
      <div className="pref-setting-row">
        <p className="pref-bold-text">Pembelian Aset</p>
        <p className="pref-desc">Akan terisi dengan akun perantara saat melakukan pencatatan pembelian Aset Tetap melalui modul pembelian.</p>
        <div className="pref-form" style={{ maxWidth: 500 }}>
          <input value={data.pembelian_aset} onChange={(e) => update("pembelian_aset", e.target.value)} placeholder="Cari/Pilih Akun..." />
        </div>
      </div>

      <div className="pref-setting-row">
        <p className="pref-bold-text">Akun Selisih pada transaksi pembelian dimana biaya ditagihkan ke pemasok lain</p>
        <p className="pref-desc">Akun ini terkait dengan fitur Biaya Pembelian oleh Pemasok Lain, yang berfungsi menampung selisih nilai biaya atas pembelian barang.</p>
        <div className="pref-form" style={{ maxWidth: 500 }}>
          <input value={data.akun_selisih_biaya} onChange={(e) => update("akun_selisih_biaya", e.target.value)} placeholder="Cari/Pilih Akun Perkiraan..." />
        </div>
      </div>

      <div className="pref-setting-row">
        <p className="pref-bold-text">Tanggal Jurnal</p>
        <p className="pref-desc">Untuk menentukan tanggal jurnal atas selisih yang terjadi.</p>
        <div className="pref-form" style={{ maxWidth: 500 }}>
          <select value={data.tanggal_jurnal} onChange={(e) => update("tanggal_jurnal", e.target.value)}>
            <option value="tanggal_tagihan_biaya">Tanggal Tagihan Biaya</option>
            <option value="tanggal_faktur_pembelian">Tanggal Faktur Pembelian</option>
          </select>
        </div>
        <p className="pref-desc" style={{ marginTop: 4 }}>
          {data.tanggal_jurnal === "tanggal_tagihan_biaya"
            ? "Nilai selisih akan dijurnal sesuai dengan tanggal diterimanya tagihan biaya pembelian dari pemasoknya."
            : "Nilai selisih akan dijurnal sesuai dengan tanggal faktur pembelian barangnya."}
        </p>
      </div>

      {/* ===== PERINTAH PEMBAYARAN ===== */}
      <h4 className="pref-section-title blue">💳 Perintah Pembayaran ke Pemasok</h4>
      <div className="pref-setting-row">
        <p className="pref-bold-text">Akun Kas Penampungan Pembayaran Sementara</p>
        <p className="pref-desc">Akun yang digunakan sebagai akun kas penampung sementara dalam proses pembayaran pembelian.</p>
        <div className="pref-form" style={{ maxWidth: 500 }}>
          <input value={data.akun_kas_penampung} onChange={(e) => update("akun_kas_penampung", e.target.value)} placeholder="Cari/Pilih Akun Perkiraan..." />
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <button className="pref-section-save-btn" onClick={save}>💾 Simpan Pengaturan Pembelian</button>
      </div>
    </div>
  );
}

/* ============ PEMBATASAN (✅ NOW connected to API) ============ */
function PembatasanSection({ activeSubTab, setActiveSubTab, registerSave, unregisterSave }) {
  const businessId = getBusinessId();
  const tab = activeSubTab || "akses";

  const [data, setData] = useState({
    akses_database: "tidak_dibatasi",
    pembatasan_tanggal: "tidak_dibatasi",
    dapat_proses_draf: false,
    dapat_cetak_draf: false,
    nomor_serial_wajib: true,
    nomor_serial_tanpa_stok: false,
    retur_penjualan_faktur_lunas: false,
    retur_penjualan_um_lunas: false,
    retur_penjualan_tanpa_faktur: true,
    retur_pembelian_tagihan_lunas: false,
    retur_pembelian_um_lunas: false,
    cegah_pab_stok_minus: false,
    um_hanya_lunas: false,
  });

  useEffect(() => {
    if (!businessId) return;
    api.get(`/businesses/${businessId}/settings/pembatasan`)
      .then(res => { if (res.data && Object.keys(res.data).length > 0) setData(prev => ({ ...prev, ...res.data })); })
      .catch(console.error);
  }, [businessId]);

  const save = async () => {
    if (!businessId) return;
    try {
      await api.put(`/businesses/${businessId}/settings/pembatasan`, data);
      Swal.fire({ title: "Tersimpan!", text: "Pengaturan pembatasan berhasil disimpan", icon: "success", timer: 1500, showConfirmButton: false });
    } catch { Swal.fire("Gagal", "Gagal menyimpan pengaturan", "error"); }
  };

  useEffect(() => {
    registerSave(save);
    return () => unregisterSave();
  }, [data, businessId]);

  const toggle = (key) => setData(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div>
      <SubTabs tabs={[{ key: "akses", label: "Akses Operator" }, { key: "tanggal", label: "Tanggal Transaksi" }, { key: "lainnya", label: "Lainnya" }]} active={tab} onChange={setActiveSubTab} />

      {tab === "akses" && (
        <div>
          <h4 className="pref-section-title blue">🔒 Pembatasan Akses Database Level Operator</h4>
          <Radio name="akses" label="Tidak dibatasi" checked={data.akses_database === "tidak_dibatasi"} onChange={() => setData(prev => ({ ...prev, akses_database: "tidak_dibatasi" }))} />
          <Radio name="akses" label="Dibatasi semua" checked={data.akses_database === "dibatasi_semua"} onChange={() => setData(prev => ({ ...prev, akses_database: "dibatasi_semua" }))} />
          <Radio name="akses" label="Akses terbatas hanya pada waktu" checked={data.akses_database === "terbatas_waktu"} onChange={() => setData(prev => ({ ...prev, akses_database: "terbatas_waktu" }))} />
        </div>
      )}

      {tab === "tanggal" && (
        <div>
          <h4 className="pref-section-title blue">ℹ️ Pembatasan Tanggal Transaksi</h4>
          <Radio name="tgl" label="Tidak dibatasi" checked={data.pembatasan_tanggal === "tidak_dibatasi"} onChange={() => setData(prev => ({ ...prev, pembatasan_tanggal: "tidak_dibatasi" }))} />
          <Radio name="tgl" label="Berdasarkan rentang waktu" checked={data.pembatasan_tanggal === "rentang_waktu"} onChange={() => setData(prev => ({ ...prev, pembatasan_tanggal: "rentang_waktu" }))} />
          <Radio name="tgl" label="Berdasarkan tanggal tertentu" checked={data.pembatasan_tanggal === "tanggal_tertentu"} onChange={() => setData(prev => ({ ...prev, pembatasan_tanggal: "tanggal_tertentu" }))} />
          <Radio name="tgl" label="Berdasarkan jumlah hari setelah akhir periode tanggal transaksi" checked={data.pembatasan_tanggal === "jumlah_hari"} onChange={() => setData(prev => ({ ...prev, pembatasan_tanggal: "jumlah_hari" }))} />
        </div>
      )}

      {tab === "lainnya" && (
        <div>
          <h4 className="pref-section-title blue">⚠️ Pembatasan Umum</h4>
          <Check label="Dapat memproses transaksi berstatus Draf/Pengajuan" checked={data.dapat_proses_draf} onChange={() => toggle("dapat_proses_draf")} />
          <Check label="Dapat mencetak/e-mail transaksi berstatus Draf/Pengajuan" checked={data.dapat_cetak_draf} onChange={() => toggle("dapat_cetak_draf")} />

          <h4 className="pref-section-title blue">📋 Nomor Seri/Produksi Barang</h4>
          <Check label="Nomor Seri/Produksi harus diisi saat transaksi" checked={data.nomor_serial_wajib} onChange={() => toggle("nomor_serial_wajib")} />
          <Check label="Dapat mengisi nomor meski tidak ada stok" checked={data.nomor_serial_tanpa_stok} onChange={() => toggle("nomor_serial_tanpa_stok")} />

          <h4 className="pref-section-title blue">↩️ Formulir Retur</h4>
          <Check label="Retur Penjualan dapat meretur faktur lunas" checked={data.retur_penjualan_faktur_lunas} onChange={() => toggle("retur_penjualan_faktur_lunas")} />
          <Check label="Retur Penjualan dapat meretur uang muka lunas" checked={data.retur_penjualan_um_lunas} onChange={() => toggle("retur_penjualan_um_lunas")} />
          <Check label="Dapat membuat Retur Penjualan tanpa Faktur" checked={data.retur_penjualan_tanpa_faktur} onChange={() => toggle("retur_penjualan_tanpa_faktur")} />
          <Check label="Retur Pembelian dapat meretur tagihan lunas" checked={data.retur_pembelian_tagihan_lunas} onChange={() => toggle("retur_pembelian_tagihan_lunas")} />
          <Check label="Retur Pembelian dapat meretur uang muka pembelian lunas" checked={data.retur_pembelian_um_lunas} onChange={() => toggle("retur_pembelian_um_lunas")} />

          <h4 className="pref-section-title blue">📅 Proses Akhir Bulan</h4>
          <Check label="Cegah Proses Akhir Bulan jika ada barang stok minus" checked={data.cegah_pab_stok_minus} onChange={() => toggle("cegah_pab_stok_minus")} />

          <h4 className="pref-section-title blue">💵 Uang Muka Penjualan/Pembelian</h4>
          <Check label="Hanya dapat menggunakan Uang Muka yang sudah lunas" checked={data.um_hanya_lunas} onChange={() => toggle("um_hanya_lunas")} />
        </div>
      )}
    </div>
  );
}

/* ============ PERSETUJUAN (connected to API) ============ */
function PersetujuanSection({ activeSubTab, setActiveSubTab, registerSave, unregisterSave }) {
  const businessId = getBusinessId();
  const tab = activeSubTab || "penjualan";
  const [data, setData] = useState({
    penjualan: {
      penawaran_penjualan: false, pesanan_penjualan: false, pengiriman_pesanan: false,
      faktur_penjualan: false, penerimaan_penjualan: false, retur_penjualan: false,
      tukar_faktur: false, klaim_pelanggan: false, pengepakan_barang: false,
      penyesuaian_harga_diskon: false
    },
    pembelian: {
      pesanan_pembelian: false, penerimaan_barang: false, faktur_pembelian: false,
      pembayaran_pembelian: false, retur_pembelian: false, harga_pemasok: false,
      klaim_pemasok: false
    },
    persediaan: {
      permintaan_barang: false, penyesuaian_persediaan: false, pemindahan_barang: false,
      pekerjaan_pesanan: false, penambahan_bahan_baku: false, penyelesaian_pesanan: false,
      hasil_stok_opname: false
    },
    lainnya: {
      kas_pembayaran: false, kas_penerimaan: false, kas_transfer_bank: false,
      bb_pencatatan_beban: false, bb_pencatatan_gaji: false,
      aset_pindah_aset: false
    }
  });

  useEffect(() => {
    if (!businessId) return;
    api.get(`/businesses/${businessId}/settings/persetujuan`)
      .then(res => { if (res.data && Object.keys(res.data).length > 0) setData(prev => ({ ...prev, ...res.data })); })
      .catch(console.error);
  }, [businessId]);

  const save = async () => {
    if (!businessId) return;
    try {
      await api.put(`/businesses/${businessId}/settings/persetujuan`, data);
      Swal.fire({ title: "Tersimpan!", text: "Pengaturan persetujuan berhasil disimpan", icon: "success", timer: 1500, showConfirmButton: false });
    } catch { Swal.fire("Gagal", "Gagal menyimpan pengaturan", "error"); }
  };

  useEffect(() => {
    registerSave(save);
    return () => unregisterSave();
  }, [data, businessId]);

  const toggle = (section, key) => {
    setData(prev => ({
      ...prev,
      [section]: { ...prev[section], [key]: !prev[section][key] }
    }));
  };

  const ApprovalCheck = ({ section, field, label }) => (
    <label className="pref-check-item">
      <input type="checkbox" checked={data[section]?.[field] || false} onChange={() => toggle(section, field)} />
      <span>{label}</span>
    </label>
  );

  return (
    <div>
      <SubTabs tabs={[
        { key: "penjualan", label: "Penjualan" }, { key: "pembelian", label: "Pembelian" },
        { key: "persediaan", label: "Persediaan" }, { key: "lainnya", label: "Lainnya" }
      ]} active={tab} onChange={setActiveSubTab} />

      <p className="pref-desc" style={{ marginLeft: 0, marginBottom: 16 }}>
        Berikan tanda centang pada setiap jenis transaksi yang memerlukan fitur persetujuan, kemudian klik Simpan.
      </p>

      {tab === "penjualan" && (
        <div>
          <h4 className="pref-section-title blue">📋 Penjualan</h4>
          <ApprovalCheck section="penjualan" field="penawaran_penjualan" label="Penawaran Penjualan" />
          <ApprovalCheck section="penjualan" field="pesanan_penjualan" label="Pesanan Penjualan" />
          <ApprovalCheck section="penjualan" field="pengiriman_pesanan" label="Pengiriman Pesanan" />
          <ApprovalCheck section="penjualan" field="faktur_penjualan" label="Faktur Penjualan" />
          <ApprovalCheck section="penjualan" field="penerimaan_penjualan" label="Penerimaan Penjualan" />
          <ApprovalCheck section="penjualan" field="retur_penjualan" label="Retur Penjualan" />
          <ApprovalCheck section="penjualan" field="tukar_faktur" label="Tukar Faktur" />
          <ApprovalCheck section="penjualan" field="klaim_pelanggan" label="Klaim Pelanggan" />
          <ApprovalCheck section="penjualan" field="pengepakan_barang" label="Pengepakan Barang" />
          <ApprovalCheck section="penjualan" field="penyesuaian_harga_diskon" label="Penyesuaian Harga/Diskon" />
        </div>
      )}

      {tab === "pembelian" && (
        <div>
          <h4 className="pref-section-title blue">🛒 Pembelian</h4>
          <ApprovalCheck section="pembelian" field="pesanan_pembelian" label="Pesanan Pembelian" />
          <ApprovalCheck section="pembelian" field="penerimaan_barang" label="Penerimaan Barang" />
          <ApprovalCheck section="pembelian" field="faktur_pembelian" label="Faktur Pembelian" />
          <ApprovalCheck section="pembelian" field="pembayaran_pembelian" label="Pembayaran Pembelian" />
          <ApprovalCheck section="pembelian" field="retur_pembelian" label="Retur Pembelian" />
          <ApprovalCheck section="pembelian" field="harga_pemasok" label="Harga Pemasok" />
          <ApprovalCheck section="pembelian" field="klaim_pemasok" label="Klaim Pemasok" />
        </div>
      )}

      {tab === "persediaan" && (
        <div>
          <h4 className="pref-section-title blue">📦 Persediaan</h4>
          <ApprovalCheck section="persediaan" field="permintaan_barang" label="Permintaan Barang" />
          <ApprovalCheck section="persediaan" field="penyesuaian_persediaan" label="Penyesuaian Persediaan" />
          <ApprovalCheck section="persediaan" field="pemindahan_barang" label="Pemindahan Barang" />
          <ApprovalCheck section="persediaan" field="pekerjaan_pesanan" label="Pekerjaan Pesanan" />
          <ApprovalCheck section="persediaan" field="penambahan_bahan_baku" label="Penambahan Bahan Baku" />
          <ApprovalCheck section="persediaan" field="penyelesaian_pesanan" label="Penyelesaian Pesanan" />
          <ApprovalCheck section="persediaan" field="hasil_stok_opname" label="Hasil Stok Opname" />
        </div>
      )}

      {tab === "lainnya" && (
        <div className="pref-columns">
          <div>
            <h4 className="pref-section-title blue">🏦 Kas & Bank</h4>
            <ApprovalCheck section="lainnya" field="kas_pembayaran" label="Pembayaran" />
            <ApprovalCheck section="lainnya" field="kas_penerimaan" label="Penerimaan" />
            <ApprovalCheck section="lainnya" field="kas_transfer_bank" label="Transfer Bank" />
          </div>
          <div>
            <h4 className="pref-section-title blue">📒 Buku Besar</h4>
            <ApprovalCheck section="lainnya" field="bb_pencatatan_beban" label="Pencatatan Beban" />
            <ApprovalCheck section="lainnya" field="bb_pencatatan_gaji" label="Pencatatan Gaji" />
            <h4 className="pref-section-title blue" style={{ marginTop: 20 }}>🏗️ Aset Tetap</h4>
            <ApprovalCheck section="lainnya" field="aset_pindah_aset" label="Pindah Aset" />
          </div>
        </div>
      )}

      <div style={{ marginTop: 20 }}>
        <button className="pref-section-save-btn" onClick={save}>💾 Simpan Pengaturan Persetujuan</button>
      </div>
    </div>
  );
}

/* ============ LAMPIRAN (✅ NOW connected to API) ============ */
function LampiranSection({ activeSubTab, setActiveSubTab, registerSave, unregisterSave }) {
  const businessId = getBusinessId();
  const tab = activeSubTab || "penjualan";

  const [data, setData] = useState({
    penjualan: { penawaran: false, pesanan: false, pengiriman: false, faktur: false, penerimaan: false, retur: false, pelanggan: false, penyesuaian_harga: false },
    pembelian: { pesanan: false, penerimaan_barang: false, faktur: false, pembayaran: false, retur: false, harga_pemasok: false, pemasok: false },
    persediaan: { permintaan: false, pemindahan: false, penyesuaian: false, pekerjaan_pesanan: false, penambahan_bahan: false, penyelesaian: false, perintah_stok_opname: false, hasil_stok_opname: false, minimum_stok: false },
    lainnya: { bb_pencatatan_beban: false, bb_pencatatan_gaji: false, bb_pinjaman_karyawan: false, bb_pencairan: false, bb_angsuran: false, bb_pelunasan: false, bb_jurnal_umum: false, kas_pembayaran: false, kas_penerimaan: false, kas_transfer: false, aset_tetap: false, aset_perubahan: false, aset_disposisi: false, aset_pindah: false }
  });

  useEffect(() => {
    if (!businessId) return;
    api.get(`/businesses/${businessId}/settings/lampiran`)
      .then(res => { if (res.data && Object.keys(res.data).length > 0) setData(prev => ({ ...prev, ...res.data })); })
      .catch(console.error);
  }, [businessId]);

  const save = async () => {
    if (!businessId) return;
    try {
      await api.put(`/businesses/${businessId}/settings/lampiran`, data);
      Swal.fire({ title: "Tersimpan!", text: "Pengaturan lampiran berhasil disimpan", icon: "success", timer: 1500, showConfirmButton: false });
    } catch { Swal.fire("Gagal", "Gagal menyimpan pengaturan", "error"); }
  };

  useEffect(() => {
    registerSave(save);
    return () => unregisterSave();
  }, [data, businessId]);

  const toggle = (section, key) => {
    setData(prev => ({ ...prev, [section]: { ...prev[section], [key]: !prev[section][key] } }));
  };

  const LampiranCheck = ({ section, field, label }) => (
    <Check label={label} checked={data[section]?.[field] || false} onChange={() => toggle(section, field)} />
  );

  return (
    <div>
      <SubTabs tabs={[{ key: "penjualan", label: "Penjualan" }, { key: "pembelian", label: "Pembelian" }, { key: "persediaan", label: "Persediaan" }, { key: "lainnya", label: "Lainnya" }]} active={tab} onChange={setActiveSubTab} />
      <Warning text={<span>Silahkan pilih Menu Transaksi yang <b>MEWAJIBKAN</b> pengguna menyertakan lampiran saat menyimpan transaksi.</span>} />

      {tab === "penjualan" && <div><h4 className="pref-section-title blue">📋 Penjualan</h4><LampiranCheck section="penjualan" field="penawaran" label="Penawaran Penjualan" /><LampiranCheck section="penjualan" field="pesanan" label="Pesanan Penjualan" /><LampiranCheck section="penjualan" field="pengiriman" label="Pengiriman Pesanan" /><LampiranCheck section="penjualan" field="faktur" label="Faktur Penjualan" /><LampiranCheck section="penjualan" field="penerimaan" label="Penerimaan Penjualan" /><LampiranCheck section="penjualan" field="retur" label="Retur Penjualan" /><LampiranCheck section="penjualan" field="pelanggan" label="Pelanggan" /><LampiranCheck section="penjualan" field="penyesuaian_harga" label="Penyesuaian Harga/Diskon" /></div>}
      {tab === "pembelian" && <div><h4 className="pref-section-title blue">🛒 Pembelian</h4><LampiranCheck section="pembelian" field="pesanan" label="Pesanan Pembelian" /><LampiranCheck section="pembelian" field="penerimaan_barang" label="Penerimaan Barang" /><LampiranCheck section="pembelian" field="faktur" label="Faktur Pembelian" /><LampiranCheck section="pembelian" field="pembayaran" label="Pembayaran Pembelian" /><LampiranCheck section="pembelian" field="retur" label="Retur Pembelian" /><LampiranCheck section="pembelian" field="harga_pemasok" label="Harga Pemasok" /><LampiranCheck section="pembelian" field="pemasok" label="Pemasok" /></div>}
      {tab === "persediaan" && <div><h4 className="pref-section-title blue">📦 Persediaan</h4><LampiranCheck section="persediaan" field="permintaan" label="Permintaan Barang" /><LampiranCheck section="persediaan" field="pemindahan" label="Pemindahan Barang" /><LampiranCheck section="persediaan" field="penyesuaian" label="Penyesuaian Persediaan" /><LampiranCheck section="persediaan" field="pekerjaan_pesanan" label="Pekerjaan Pesanan" /><LampiranCheck section="persediaan" field="penambahan_bahan" label="Penambahan Bahan Baku" /><LampiranCheck section="persediaan" field="penyelesaian" label="Penyelesaian Pesanan" /><LampiranCheck section="persediaan" field="perintah_stok_opname" label="Perintah Stok Opname" /><LampiranCheck section="persediaan" field="hasil_stok_opname" label="Hasil Stok Opname" /><LampiranCheck section="persediaan" field="minimum_stok" label="Minimum Stok Cabang" /></div>}
      {tab === "lainnya" && <div className="pref-columns"><div><h4 className="pref-section-title blue">📒 Buku Besar</h4><LampiranCheck section="lainnya" field="bb_pencatatan_beban" label="Pencatatan Beban" /><LampiranCheck section="lainnya" field="bb_pencatatan_gaji" label="Pencatatan Gaji" /><LampiranCheck section="lainnya" field="bb_pinjaman_karyawan" label="Pinjaman Karyawan" /><LampiranCheck section="lainnya" field="bb_pencairan" label="Pencairan Pinjaman" /><LampiranCheck section="lainnya" field="bb_angsuran" label="Pembayaran Angsuran" /><LampiranCheck section="lainnya" field="bb_pelunasan" label="Pelunasan Pinjaman" /><LampiranCheck section="lainnya" field="bb_jurnal_umum" label="Jurnal Umum" /></div><div><h4 className="pref-section-title blue">🏦 Kas & Bank</h4><LampiranCheck section="lainnya" field="kas_pembayaran" label="Pembayaran" /><LampiranCheck section="lainnya" field="kas_penerimaan" label="Penerimaan" /><LampiranCheck section="lainnya" field="kas_transfer" label="Transfer Bank" /><h4 className="pref-section-title blue" style={{ marginTop: 20 }}>🏗️ Aset Tetap</h4><LampiranCheck section="lainnya" field="aset_tetap" label="Aset Tetap" /><LampiranCheck section="lainnya" field="aset_perubahan" label="Perubahan Aset Tetap" /><LampiranCheck section="lainnya" field="aset_disposisi" label="Disposisi Aset Tetap" /><LampiranCheck section="lainnya" field="aset_pindah" label="Pindah Aset" /></div></div>}
    </div>
  );
}

/* ============ ATRIBUT TAMBAHAN ============ */
function AtributTambahanSection() { return <div><h4 className="pref-section-title blue">📝 Atribut Tambahan</h4><p style={{ fontSize: 13, color: "#666" }}>Tambahkan field kustom untuk transaksi dan master data.</p><Placeholder name="Konfigurasi Atribut Tambahan" /></div>; }

/* ============ AKUN PERKIRAAN (✅ NOW connected to API) ============ */
function AkunPerkiraanSection({ registerSave, unregisterSave }) {
  const businessId = getBusinessId();
  const [data, setData] = useState({
    kas: "", piutang_usaha: "", hutang_usaha: "", pendapatan: "",
    beban_pokok_penjualan: "", persediaan: "", diskon_penjualan: "",
    diskon_pembelian: "", pajak_masukan: "", pajak_keluaran: ""
  });

  useEffect(() => {
    if (!businessId) return;
    api.get(`/businesses/${businessId}/settings/akun-perkiraan`)
      .then(res => { if (res.data && Object.keys(res.data).length > 0) setData(prev => ({ ...prev, ...res.data })); })
      .catch(console.error);
  }, [businessId]);

  const save = async () => {
    if (!businessId) return;
    try {
      await api.put(`/businesses/${businessId}/settings/akun-perkiraan`, data);
      Swal.fire({ title: "Tersimpan!", text: "Akun perkiraan berhasil disimpan", icon: "success", timer: 1500, showConfirmButton: false });
    } catch { Swal.fire("Gagal", "Gagal menyimpan akun perkiraan", "error"); }
  };

  useEffect(() => {
    registerSave(save);
    return () => unregisterSave();
  }, [data, businessId]);

  const update = (key, val) => setData(prev => ({ ...prev, [key]: val }));

  return (
    <div>
      <h4 className="pref-section-title blue">📊 Akun Perkiraan Default</h4>
      <div className="pref-form">
        <FormRow label="Kas"><input value={data.kas} onChange={(e) => update("kas", e.target.value)} placeholder="Cari/Pilih Akun..." /></FormRow>
        <FormRow label="Piutang Usaha"><input value={data.piutang_usaha} onChange={(e) => update("piutang_usaha", e.target.value)} placeholder="Cari/Pilih Akun..." /></FormRow>
        <FormRow label="Hutang Usaha"><input value={data.hutang_usaha} onChange={(e) => update("hutang_usaha", e.target.value)} placeholder="Cari/Pilih Akun..." /></FormRow>
        <FormRow label="Pendapatan"><input value={data.pendapatan} onChange={(e) => update("pendapatan", e.target.value)} placeholder="Cari/Pilih Akun..." /></FormRow>
        <FormRow label="Beban Pokok Penjualan"><input value={data.beban_pokok_penjualan} onChange={(e) => update("beban_pokok_penjualan", e.target.value)} placeholder="Cari/Pilih Akun..." /></FormRow>
        <FormRow label="Persediaan"><input value={data.persediaan} onChange={(e) => update("persediaan", e.target.value)} placeholder="Cari/Pilih Akun..." /></FormRow>
        <FormRow label="Diskon Penjualan"><input value={data.diskon_penjualan} onChange={(e) => update("diskon_penjualan", e.target.value)} placeholder="Cari/Pilih Akun..." /></FormRow>
        <FormRow label="Diskon Pembelian"><input value={data.diskon_pembelian} onChange={(e) => update("diskon_pembelian", e.target.value)} placeholder="Cari/Pilih Akun..." /></FormRow>
        <FormRow label="Pajak Masukan"><input value={data.pajak_masukan} onChange={(e) => update("pajak_masukan", e.target.value)} placeholder="Cari/Pilih Akun..." /></FormRow>
        <FormRow label="Pajak Keluaran"><input value={data.pajak_keluaran} onChange={(e) => update("pajak_keluaran", e.target.value)} placeholder="Cari/Pilih Akun..." /></FormRow>
      </div>
    </div>
  );
}

/* ============ LAIN-LAIN (✅ NOW connected to API) ============ */
function LainLainSection({ registerSave, unregisterSave }) {
  const businessId = getBusinessId();
  const [data, setData] = useState({
    dialog_konfirmasi_tutup: true,
    auto_save_draft: false,
    tampilkan_kode_akun: true,
    format_tanggal_ddmmyyyy: true,
    notifikasi_email: false,
    cetak_otomatis: false,
    logo_cetakan: true,
    tanda_tangan_digital: false
  });

  useEffect(() => {
    if (!businessId) return;
    api.get(`/businesses/${businessId}/settings/lain-lain`)
      .then(res => { if (res.data && Object.keys(res.data).length > 0) setData(prev => ({ ...prev, ...res.data })); })
      .catch(console.error);
  }, [businessId]);

  const save = async () => {
    if (!businessId) return;
    try {
      await api.put(`/businesses/${businessId}/settings/lain-lain`, data);
      Swal.fire({ title: "Tersimpan!", text: "Pengaturan lain-lain berhasil disimpan", icon: "success", timer: 1500, showConfirmButton: false });
    } catch { Swal.fire("Gagal", "Gagal menyimpan pengaturan", "error"); }
  };

  useEffect(() => {
    registerSave(save);
    return () => unregisterSave();
  }, [data, businessId]);

  const toggle = (key) => setData(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div>
      <h4 className="pref-section-title blue">⚙️ Pengaturan Lain-lain</h4>
      <Check label="Tampilkan dialog konfirmasi saat menutup form transaksi" checked={data.dialog_konfirmasi_tutup} onChange={() => toggle("dialog_konfirmasi_tutup")} />
      <Check label="Aktifkan auto-save draft setiap 5 menit" checked={data.auto_save_draft} onChange={() => toggle("auto_save_draft")} />
      <Check label="Tampilkan kode akun di semua laporan" checked={data.tampilkan_kode_akun} onChange={() => toggle("tampilkan_kode_akun")} />
      <Check label="Gunakan format tanggal DD/MM/YYYY" checked={data.format_tanggal_ddmmyyyy} onChange={() => toggle("format_tanggal_ddmmyyyy")} />
      <Check label="Aktifkan notifikasi email untuk transaksi penting" checked={data.notifikasi_email} onChange={() => toggle("notifikasi_email")} />

      <h4 className="pref-section-title blue" style={{ marginTop: 20 }}>🖨️ Pengaturan Cetak</h4>
      <Check label="Cetak otomatis setelah simpan transaksi" checked={data.cetak_otomatis} onChange={() => toggle("cetak_otomatis")} />
      <Check label="Sertakan logo perusahaan di cetakan" checked={data.logo_cetakan} onChange={() => toggle("logo_cetakan")} />
      <Check label="Tampilkan tanda tangan digital" checked={data.tanda_tangan_digital} onChange={() => toggle("tanda_tangan_digital")} />
    </div>
  );
}
