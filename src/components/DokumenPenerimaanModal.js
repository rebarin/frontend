import { useState, useEffect, useRef, useCallback } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./DokumenPenerimaanModal.css";

/* ---- helpers ---- */
function getBusinessId() {
  try {
    const s = localStorage.getItem("activeBusiness");
    if (s) return JSON.parse(s).id;
  } catch {}
  return null;
}

function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatUploadDate(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    const dd = String(d.getDate()).padStart(2, "0");
    const bulan = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"][d.getMonth()];
    const yy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${dd} ${bulan} ${yy}  ${hh}:${mm}`;
  } catch { return ""; }
}

function getFileIcon(mimeType, fileName) {
  const mime = (mimeType || "").toLowerCase();
  const ext  = (fileName || "").split(".").pop().toLowerCase();

  if (mime.startsWith("image/"))                            return "🖼️";
  if (mime === "application/pdf" || ext === "pdf")          return "📕";
  if (mime.includes("word") || ["doc","docx"].includes(ext)) return "📘";
  if (mime.includes("excel") || mime.includes("spreadsheet") || ["xls","xlsx","csv"].includes(ext)) return "📗";
  if (mime.includes("powerpoint") || mime.includes("presentation") || ["ppt","pptx"].includes(ext)) return "📙";
  if (mime.startsWith("video/"))                            return "🎬";
  if (mime.startsWith("audio/"))                            return "🎵";
  if (["zip","rar","7z","tar","gz"].includes(ext))          return "🗜️";
  return "📄";
}

function isPreviewable(mimeType, fileName) {
  const mime = (mimeType || "").toLowerCase();
  const ext  = (fileName || "").split(".").pop().toLowerCase();
  return mime.startsWith("image/") || mime === "application/pdf" || ext === "pdf";
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

/* ============================================================
   MAIN MODAL
   ============================================================ */
export default function DokumenPenerimaanModal({ penerimaanId, onClose }) {
  const businessId = getBusinessId();
  const fileInputRef = useRef(null);

  const [dokumenList, setDokumenList] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [namaDokumen, setNamaDokumen] = useState("");

  // Preview state
  const [previewFile, setPreviewFile] = useState(null); // { id, nama, mime_type, file_size }

  // Esc key to close
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  /* ---- Load list dokumen ---- */
  const loadDokumen = useCallback(async () => {
    if (!penerimaanId) return;
    setLoadingList(true);
    try {
      const res = await api.get(`/penerimaan/${penerimaanId}/dokumen`, {
        headers: { "x-business-id": businessId },
      });
      setDokumenList(res.data || []);
    } catch {
      setDokumenList([]);
    } finally {
      setLoadingList(false);
    }
  }, [penerimaanId, businessId]);

  useEffect(() => { loadDokumen(); }, [loadDokumen]);

  /* ---- Upload ---- */
  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    if (file.size > MAX_FILE_SIZE) {
      Swal.fire({
        title: "File Terlalu Besar",
        text: `Ukuran file maksimal 10 MB. File ini ${formatFileSize(file.size)}.`,
        icon: "warning",
        confirmButtonColor: "#38a169",
      });
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (namaDokumen.trim()) formData.append("nama_dokumen", namaDokumen.trim());

      await api.post(`/penerimaan/${penerimaanId}/dokumen`, formData, {
        headers: {
          "x-business-id": businessId,
          "Content-Type": "multipart/form-data",
        },
      });

      setNamaDokumen("");
      await loadDokumen();
    } catch (err) {
      Swal.fire("Upload Gagal", err.response?.data?.message || "Gagal mengunggah file", "error");
    } finally {
      setUploading(false);
    }
  };

  /* ---- Preview / Download ---- */
  const handleFileClick = (dok) => {
    if (isPreviewable(dok.mime_type, dok.file_name_original)) {
      setPreviewFile(dok);
    } else {
      handleDownload(dok);
    }
  };

  const handleDownload = async (dok) => {
    try {
      const res = await api.get(`/penerimaan/${penerimaanId}/dokumen/${dok.id}/download`, {
        headers: { "x-business-id": businessId },
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = dok.file_name_original || dok.nama_dokumen || "file";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      Swal.fire("Error", "Gagal mengunduh file", "error");
    }
  };

  /* ---- Delete ---- */
  const handleDelete = async (dok) => {
    const result = await Swal.fire({
      title: "Hapus Dokumen?",
      html: `<div style="text-align:left;font-size:13px;">
        <b>${dok.file_name_original || dok.nama_dokumen || "File"}</b><br/>
        <span style="color:#718096">${formatFileSize(dok.file_size)}</span>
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
      await api.delete(`/penerimaan/${penerimaanId}/dokumen/${dok.id}`, {
        headers: { "x-business-id": businessId },
      });
      await loadDokumen();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal menghapus dokumen", "error");
    }
  };

  /* ---- Render ---- */
  return (
    <div className="dpnr-overlay" onClick={onClose}>
      <div className="dpnr-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="dpnr-header">
          <span className="dpnr-header-title">📄 Dokumen Transaksi</span>
          <button className="dpnr-header-close" onClick={onClose}>✕</button>
        </div>

        {/* Upload form */}
        <div className="dpnr-upload-area">
          <div className="dpnr-nama-group">
            <label className="dpnr-nama-label">Nama Dokumen</label>
            <input
              type="text"
              className="dpnr-nama-input"
              placeholder="Deskripsi Dokumen ..."
              value={namaDokumen}
              onChange={(e) => setNamaDokumen(e.target.value)}
              disabled={uploading}
            />
          </div>
          <button
            className="dpnr-upload-btn"
            onClick={() => !uploading && fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <><span className="dpnr-spinner-sm" /> Mengunggah...</>
            ) : (
              <>＋ Unggah Dokumen</>
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            style={{ display: "none" }}
            onChange={handleFileSelected}
          />
        </div>

        <div className="dpnr-divider" />

        {/* File list */}
        <div className="dpnr-file-list">
          {loadingList ? (
            <div className="dpnr-list-loading">
              <span className="dpnr-spinner" /> Memuat...
            </div>
          ) : dokumenList.length === 0 ? (
            <div className="dpnr-empty">
              <div className="dpnr-empty-icon">📭</div>
              <div className="dpnr-empty-text">Tidak ada lampiran</div>
            </div>
          ) : (
            dokumenList.map((dok) => (
              <div key={dok.id} className="dpnr-file-row">
                <span className="dpnr-file-icon">
                  {getFileIcon(dok.mime_type, dok.file_name_original)}
                </span>
                <div className="dpnr-file-info">
                  <span
                    className="dpnr-file-name"
                    title={isPreviewable(dok.mime_type, dok.file_name_original)
                      ? "Klik untuk preview"
                      : "Klik untuk download"}
                    onClick={() => handleFileClick(dok)}
                  >
                    {dok.file_name_original || dok.nama_dokumen || "File"}
                  </span>
                  {dok.nama_dokumen && dok.nama_dokumen !== dok.file_name_original && (
                    <span className="dpnr-file-desc">{dok.nama_dokumen}</span>
                  )}
                  <div className="dpnr-file-meta">
                    <span className="dpnr-file-size">{formatFileSize(dok.file_size)}</span>
                    <span className="dpnr-file-date">{formatUploadDate(dok.created_at)}</span>
                  </div>
                </div>
                <div className="dpnr-file-actions">
                  <button
                    className="dpnr-file-btn dpnr-file-btn--dl"
                    title="Download"
                    onClick={() => handleDownload(dok)}
                  >
                    ⬇
                  </button>
                  <button
                    className="dpnr-file-btn dpnr-file-btn--del"
                    title="Hapus"
                    onClick={() => handleDelete(dok)}
                  >
                    🗑
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Preview modal (nested) */}
      {previewFile && (
        <FilePreviewModal
          penerimaanId={penerimaanId}
          dok={previewFile}
          businessId={businessId}
          onClose={() => setPreviewFile(null)}
          onDownload={() => handleDownload(previewFile)}
        />
      )}
    </div>
  );
}

/* ============================================================
   FILE PREVIEW MODAL
   ============================================================ */
function FilePreviewModal({ penerimaanId, dok, businessId, onClose, onDownload }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [previewError, setPreviewError] = useState(false);

  const isImage = (dok.mime_type || "").startsWith("image/");

  // Esc key to close preview (not entire modal)
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  // Fetch file as blob (needs auth headers)
  useEffect(() => {
    let cancelled = false;
    setLoadingPreview(true);
    setPreviewError(false);

    api.get(`/penerimaan/${penerimaanId}/dokumen/${dok.id}/preview`, {
      headers: { "x-business-id": businessId },
      responseType: "blob",
    })
      .then((res) => {
        if (!cancelled) {
          const url = URL.createObjectURL(res.data);
          setBlobUrl(url);
          setLoadingPreview(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewError(true);
          setLoadingPreview(false);
        }
      });

    return () => {
      cancelled = true;
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [penerimaanId, dok.id, businessId]);

  return (
    <div className="dpnr-preview-overlay" onClick={onClose}>
      <div className="dpnr-preview-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="dpnr-preview-header">
          <div className="dpnr-preview-header-left">
            <span className="dpnr-preview-icon">{getFileIcon(dok.mime_type, dok.file_name_original)}</span>
            <div>
              <div className="dpnr-preview-filename">{dok.file_name_original || dok.nama_dokumen || "File"}</div>
              <div className="dpnr-preview-filemeta">{formatFileSize(dok.file_size)}</div>
            </div>
          </div>
          <div className="dpnr-preview-header-right">
            <button className="dpnr-preview-dl-btn" onClick={onDownload}>⬇ Download</button>
            <button className="dpnr-preview-close" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* Content */}
        <div className="dpnr-preview-content">
          {loadingPreview && (
            <div className="dpnr-preview-loading">
              <span className="dpnr-spinner" />
              <span>Memuat preview...</span>
            </div>
          )}
          {previewError && (
            <div className="dpnr-preview-error">
              <div className="dpnr-preview-error-icon">⚠️</div>
              <div>Gagal memuat preview.</div>
              <button className="dpnr-preview-dl-btn" style={{ marginTop: "12px" }} onClick={onDownload}>
                ⬇ Download sebagai gantinya
              </button>
            </div>
          )}
          {blobUrl && !loadingPreview && !previewError && (
            isImage ? (
              <img
                src={blobUrl}
                alt={dok.file_name_original || "preview"}
                className="dpnr-preview-img"
              />
            ) : (
              <iframe
                src={blobUrl}
                title={dok.file_name_original || "preview"}
                className="dpnr-preview-pdf"
              />
            )
          )}
        </div>
      </div>
    </div>
  );
}
