import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import api from "../api/axios";
import DashboardLayout from "../layouts/DashboardLayout";
import "./BusinessList.css";

export default function BusinessList() {
  const navigate = useNavigate();
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBusinesses();
  }, []);

  const fetchBusinesses = async () => {
    try {
      const res = await api.get("/businesses/admin");
      setBusinesses(res.data || []);
    } catch {
      Swal.fire("Gagal", "Gagal mengambil data business", "error");
    } finally {
      setLoading(false);
    }
  };

  /**
   * TOGGLE AKTIF / NONAKTIF
   */
  const handleToggle = async (biz) => {
    const isActive = biz.is_active === 1 || biz.is_active === true;
    const actionText = isActive ? "menonaktifkan" : "mengaktifkan";
    const statusText = isActive ? "Nonaktifkan" : "Aktifkan";

    const result = await Swal.fire({
      title: `${statusText} Business?`,
      html: `Yakin ingin <b>${actionText}</b> business <b>${biz.name}</b>?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: isActive ? "#f59e0b" : "#22c55e",
      cancelButtonColor: "#6b7280",
      confirmButtonText: `Ya, ${statusText}`,
      cancelButtonText: "Batal"
    });

    if (!result.isConfirmed) return;

    try {
      const res = await api.patch(`/businesses/${biz.id}/toggle`);
      Swal.fire({
        title: "Berhasil!",
        text: res.data.message,
        icon: "success",
        timer: 1500,
        showConfirmButton: false
      });
      fetchBusinesses();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal mengubah status", "error");
    }
  };

  /**
   * HARD DELETE
   */
  const handleDelete = async (biz) => {
    const first = await Swal.fire({
      title: "Hapus Business Permanen?",
      html: `
        <div style="text-align:left; font-size:14px;">
          <p>Business <b>${biz.name}</b> akan dihapus <b style="color:#ef4444;">PERMANEN</b>.</p>
          <p style="margin-top:8px; color:#ef4444; font-weight:600;">Tindakan ini TIDAK dapat dibatalkan!</p>
          <p style="margin-top:8px;">Data yang akan dihapus:</p>
          <ul style="margin-top:4px; padding-left:20px; color:#555;">
            <li>Data business</li>
            <li>Relasi user ke business ini</li>
          </ul>
        </div>
      `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Ya, Hapus Permanen",
      cancelButtonText: "Batal"
    });

    if (!first.isConfirmed) return;

    const second = await Swal.fire({
      title: "Konfirmasi Terakhir",
      html: `<p style="font-size:14px;">Ketik <b style="color:#ef4444;">${biz.name}</b> untuk konfirmasi:</p>`,
      input: "text",
      inputPlaceholder: biz.name,
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "HAPUS PERMANEN",
      cancelButtonText: "Batal",
      inputValidator: (value) => {
        if (value !== biz.name) return "Nama business tidak cocok!";
      }
    });

    if (!second.isConfirmed) return;

    try {
      await api.delete(`/businesses/${biz.id}`);
      Swal.fire({
        title: "Dihapus!",
        text: `Business ${biz.name} berhasil dihapus`,
        icon: "success",
        timer: 2000,
        showConfirmButton: false
      });
      fetchBusinesses();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal menghapus business", "error");
    }
  };

  return (
    <DashboardLayout breadcrumb="Daftar Business">
      <div className="biz-table-container">
        <table className="biz-tbl">
          <thead>
            <tr>
              <th>Logo</th>
              <th>Nama Business</th>
              <th>Status</th>
              <th>Dibuat</th>
              <th style={{ width: 200 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="biz-tbl-empty">Memuat data...</td>
              </tr>
            ) : businesses.length === 0 ? (
              <tr>
                <td colSpan="5" className="biz-tbl-empty">Tidak ada business</td>
              </tr>
            ) : (
              businesses.map((b) => {
                const isActive = b.is_active === 1 || b.is_active === true;

                return (
                  <tr key={b.id} style={{ opacity: isActive ? 1 : 0.65 }}>
                    <td>
                      {b.logo_path ? (
                        <img
                          src={`http://localhost:3000/uploads/business/${b.logo_path}`}
                          alt="logo"
                          className="biz-logo-img"
                        />
                      ) : (
                        <div className="biz-logo-placeholder">-</div>
                      )}
                    </td>
                    <td className="biz-name-cell">{b.name}</td>
                    <td>
                      <span className={`biz-status ${isActive ? "active" : "inactive"}`}>
                        {isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td>
                      {b.created_at
                        ? new Date(b.created_at).toLocaleDateString("id-ID")
                        : "-"}
                    </td>
                    <td>
                      <div className="biz-actions">
                        {/* EDIT */}
                        <button
                          className="biz-icon-btn"
                          title="Edit business"
                          onClick={() => navigate(`/businesses/${b.id}/edit`)}
                        >
                          ✏️
                        </button>

                        {/* TOGGLE */}
                        <button
                          className={`biz-toggle-btn ${isActive ? "deactivate" : "activate"}`}
                          onClick={() => handleToggle(b)}
                        >
                          {isActive ? "Nonaktif" : "Aktif"}
                        </button>

                        {/* DELETE */}
                        <button
                          className="biz-icon-btn delete"
                          title="Hapus permanen"
                          onClick={() => handleDelete(b)}
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
