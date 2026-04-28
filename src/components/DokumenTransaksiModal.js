import { useState, useEffect, useRef, useCallback } from "react";
import Swal from "sweetalert2";
import api from "../api/axios";
import "./DokumenTransaksiModal.css";

/* ========================================
   HELPERS
======================================== */
function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatUploadDate(dateStr) {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "-";
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = months[d.getMonth()];
    const yy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${dd} ${mm} ${yy}  ${hh}:${mi}`;
  } catch {
    return "-";
  }
}

/**
 * Tentukan apakah file bisa di-preview inline berdasarkan mime_type
 */
function isPreviewable(mimeType) {
  if (!mimeType) return false;
  return mimeType.startsWith("image/") || mimeType === "application/pdf";
}

/**
 * Tentukan ikon berdasarkan mime type
 */
function getFileIcon(mimeType) {
  if (!mimeType) return "📄";
  if (mimeType.startsWith("image/")) return "🖼️";
  if (mimeType === "application/pdf") return "📕";
  if (mimeType.includes("word") || mimeType.includes("document")) return "📘";
  if (mimeType.includes("sheet") || mimeType.includes("excel")) return "📗";
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) return "📙";
  if (mimeType.startsWith("video/")) return "🎬";
  if (mimeType.startsWith("audio/")) return "🎵";
  if (mimeType.includes("zip") || mimeType.includes("compressed")) return "🗜️";
  return "📄";
}

/* ========================================
   MAIN MODAL
======================================== */
export default function DokumenTransaksiModal({ pembayaranId, onClose }) {
  const [dokumenList, setDokumenList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [namaDokumen, setNamaDokumen] = useState("");
  const [previewFile, setPreviewFile] = useState(null);
  const fileInputRef = useRef(null);

  /* ---------- Load list dokumen ---------- */
  const loadDokumen = useCallback(async () => {
    if (!pembayaranId) return;
    try {
      setLoading(true);
      const res = await api.get(`/pembayaran/${pembayaranId}/dokumen`);
      setDokumenList(res.data || []);
    } catch (err) {
      console.error("LOAD DOKUMEN ERROR:", err);
      Swal.fire("Gagal", "Tidak bisa memuat dokumen", "error");
    } finally {
      setLoading(false);
    }
  }, [pembayaranId]);

  useEffect(() => {
    loadDokumen();
  }, [loadDokumen]);

  /* ---------- ESC untuk tutup ---------- */
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") {
        if (previewFile) {
          setPreviewFile(null);
        } else {
          onClose();
        }
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [onClose, previewFile]);

  /* ---------- Upload file ---------- */
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input agar bisa upload file yang sama 2x
    e.target.value = "";

    if (file.size > 10 * 1024 * 1024) {
      Swal.fire("Gagal", "Ukuran file maksimal 10 MB", "error");
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      if (namaDokumen && namaDokumen.trim()) {
        formData.append("nama_dokumen", namaDokumen.trim());
      }

      await api.post(`/pembayaran/${pembayaranId}/dokumen`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      // Reset form & reload list
      setNamaDokumen("");
      await loadDokumen();

      Swal.fire({
        title: "Berhasil!",
        text: "Dokumen berhasil diupload",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error("UPLOAD ERROR:", err);
      Swal.fire("Gagal", err.response?.data?.message || "Gagal upload dokumen", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  /* ---------- Preview / Open ---------- */
  const handleFileClick = (dok) => {
    if (isPreviewable(dok.mime_type)) {
      setPreviewFile(dok);
    } else {
      // Tipe file tidak bisa di-preview → langsung download
      handleDownload(dok);
    }
  };

  /* ---------- Download ---------- */
  const handleDownload = async (dok) => {
    try {
      const res = await api.get(`/pembayaran/dokumen/${dok.id}/download`, {
        responseType: "blob",
      });

      // Buat blob URL & trigger download
      const blob = new Blob([res.data], { type: dok.mime_type || "application/octet-stream" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = dok.file_name_original || "dokumen";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("DOWNLOAD ERROR:", err);
      Swal.fire("Gagal", "Gagal download dokumen", "error");
    }
  };

  /* ---------- Delete ---------- */
  const handleDelete = async (dok, e) => {
    e?.stopPropagation();
    const r = await Swal.fire({
      title: "Hapus Dokumen?",
      html: `File: <b>${dok.file_name_original}</b><br/>Ukuran: <b>${formatFileSize(dok.file_size)}</b>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e53e3e",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    });
    if (!r.isConfirmed) return;

    try {
      await api.delete(`/pembayaran/dokumen/${dok.id}`);
      await loadDokumen();
      Swal.fire({
        title: "Terhapus!",
        icon: "success",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal menghapus dokumen", "error");
    }
  };

  return (
    <>
      {/* ============ BACKDROP ============ */}
      <div className="dok-modal-backdrop" onClick={onClose}>
        {/* ============ MODAL ============ */}
        <div
          className="dok-modal"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="dok-modal-header">
            <h3>Dokumen Transaksi</h3>
            <button className="dok-modal-close" onClick={onClose} title="Tutup">
              ✕
            </button>
          </div>

          {/* Body */}
          <div className="dok-modal-body">
            {/* Input nama dokumen */}
            <div className="dok-nama-row">
              <label className="dok-nama-label">Nama Dokumen</label>
              <input
                type="text"
                className="dok-nama-input"
                placeholder="Deskripsi Dokumen ..."
                value={namaDokumen}
                onChange={(e) => setNamaDokumen(e.target.value)}
                disabled={uploading}
              />
            </div>

            {/* Tombol unggah */}
            <button
              className="dok-upload-btn"
              onClick={handleUploadClick}
              disabled={uploading}
            >
              {uploading ? (
                <>⏳ Mengunggah...</>
              ) : (
                <>＋ Unggah Dokumen</>
              )}
            </button>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />

            {/* Divider line */}
            <div className="dok-divider" />

            {/* File list */}
            <div className="dok-file-list">
              {loading ? (
                <div className="dok-empty-msg">Memuat dokumen...</div>
              ) : dokumenList.length === 0 ? (
                <div className="dok-empty-msg">Tidak ada lampiran</div>
              ) : (
                dokumenList.map((dok) => (
                  <div
                    key={dok.id}
                    className="dok-file-row"
                    onClick={() => handleFileClick(dok)}
                    title={isPreviewable(dok.mime_type) ? "Klik untuk preview" : "Klik untuk download"}
                  >
                    <div className="dok-file-info">
                      <div className="dok-file-main">
                        <span className="dok-file-icon">{getFileIcon(dok.mime_type)}</span>
                        <span className="dok-file-name">
                          {dok.file_name_original}
                        </span>
                      </div>
                      <div className="dok-file-meta">
                        {dok.nama_dokumen && (
                          <span className="dok-file-desc">{dok.nama_dokumen}</span>
                        )}
                        <span className="dok-file-size">
                          {formatFileSize(dok.file_size)}
                        </span>
                      </div>
                    </div>
                    <div className="dok-file-date">
                      {formatUploadDate(dok.uploaded_at)}
                    </div>
                    <div className="dok-file-actions">
                      <button
                        className="dok-file-btn dok-file-btn-download"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownload(dok);
                        }}
                        title="Download"
                      >
                        ⬇
                      </button>
                      <button
                        className="dok-file-btn dok-file-btn-delete"
                        onClick={(e) => handleDelete(dok, e)}
                        title="Hapus"
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ============ PREVIEW MODAL ============ */}
      {previewFile && (
        <FilePreviewModal
          file={previewFile}
          onClose={() => setPreviewFile(null)}
          onDownload={() => handleDownload(previewFile)}
        />
      )}
    </>
  );
}

/* ========================================
   FILE PREVIEW MODAL
   Menampilkan image / PDF inline
======================================== */
function FilePreviewModal({ file, onClose, onDownload }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let currentUrl = null;
    let cancelled = false;

    const loadPreview = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get(`/pembayaran/dokumen/${file.id}/preview`, {
          responseType: "blob",
        });
        if (cancelled) return;

        const blob = new Blob([res.data], {
          type: file.mime_type || "application/octet-stream",
        });
        currentUrl = window.URL.createObjectURL(blob);
        setBlobUrl(currentUrl);
      } catch (err) {
        console.error("PREVIEW LOAD ERROR:", err);
        if (!cancelled) setError("Gagal memuat preview file");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPreview();

    return () => {
      cancelled = true;
      if (currentUrl) {
        window.URL.revokeObjectURL(currentUrl);
      }
    };
  }, [file.id, file.mime_type]);

  const isImage = file.mime_type?.startsWith("image/");
  const isPdf = file.mime_type === "application/pdf";

  return (
    <div className="dok-preview-backdrop" onClick={onClose}>
      <button
        className="dok-preview-close"
        onClick={onClose}
        title="Tutup (Esc)"
      >
        ✕
      </button>

      <div
        className="dok-preview-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header dengan nama file & tombol download */}
        <div className="dok-preview-header">
          <div className="dok-preview-title">
            <span className="dok-preview-icon">
              {isImage ? "🖼️" : isPdf ? "📕" : "📄"}
            </span>
            <span className="dok-preview-name">{file.file_name_original}</span>
            <span className="dok-preview-size">
              ({formatFileSize(file.file_size)})
            </span>
          </div>
          <button
            className="dok-preview-download-btn"
            onClick={onDownload}
            title="Download"
          >
            ⬇ Download
          </button>
        </div>

        {/* Content */}
        <div className="dok-preview-content">
          {loading && (
            <div className="dok-preview-loading">
              <div className="dok-spinner">⏳</div>
              <p>Memuat preview...</p>
            </div>
          )}

          {error && (
            <div className="dok-preview-error">
              <p>⚠️ {error}</p>
              <button className="dok-preview-retry" onClick={onDownload}>
                Download file
              </button>
            </div>
          )}

          {!loading && !error && blobUrl && isImage && (
            <img
              src={blobUrl}
              alt={file.file_name_original}
              className="dok-preview-image"
            />
          )}

          {!loading && !error && blobUrl && isPdf && (
            <iframe
              src={blobUrl}
              title={file.file_name_original}
              className="dok-preview-pdf"
            />
          )}
        </div>
      </div>
    </div>
  );
}
