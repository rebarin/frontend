import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import api from "../api/axios";
import DashboardLayout from "../layouts/DashboardLayout";
import "./UserList.css";

export default function UserList() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get("/users");
      setUsers(res.data || []);
    } catch {
      console.error("Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };

  /**
   * TOGGLE AKTIF / NONAKTIF
   */
  const handleToggleStatus = async (user) => {
    const isActive = user.is_active === 1 || user.is_active === true;
    const actionText = isActive ? "menonaktifkan" : "mengaktifkan";
    const statusText = isActive ? "Nonaktifkan" : "Aktifkan";

    const result = await Swal.fire({
      title: `${statusText} User?`,
      html: `Yakin ingin <b>${actionText}</b> user <b>${user.username || user.email}</b>?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: isActive ? "#f59e0b" : "#22c55e",
      cancelButtonColor: "#6b7280",
      confirmButtonText: `Ya, ${statusText}`,
      cancelButtonText: "Batal"
    });

    if (!result.isConfirmed) return;

    try {
      const res = await api.patch(`/users/${user.id}/toggle`);
      Swal.fire({
        title: "Berhasil!",
        text: res.data.message,
        icon: "success",
        timer: 1500,
        showConfirmButton: false
      });
      fetchUsers();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal mengubah status user", "error");
    }
  };

  /**
   * HARD DELETE (HAPUS PERMANEN)
   */
  const handleHardDelete = async (user) => {
    const first = await Swal.fire({
      title: "Hapus User Permanen?",
      html: `
        <div style="text-align:left; font-size:14px;">
          <p>User <b>${user.username || "-"}</b> (${user.email}) akan dihapus <b style="color:#ef4444;">PERMANEN</b> dari database.</p>
          <p style="margin-top:8px; color:#ef4444; font-weight:600;">Tindakan ini TIDAK dapat dibatalkan!</p>
          <p style="margin-top:8px;">Data yang akan dihapus:</p>
          <ul style="margin-top:4px; padding-left:20px; color:#555;">
            <li>Akun user</li>
            <li>Akses ke business</li>
            <li>Riwayat login & audit log</li>
            <li>Token & reset requests</li>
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
      html: `<p style="font-size:14px;">Ketik <b style="color:#ef4444;">${user.username || user.email}</b> untuk mengkonfirmasi penghapusan:</p>`,
      input: "text",
      inputPlaceholder: user.username || user.email,
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "HAPUS PERMANEN",
      cancelButtonText: "Batal",
      inputValidator: (value) => {
        if (value !== (user.username || user.email)) {
          return "Username tidak cocok!";
        }
      }
    });

    if (!second.isConfirmed) return;

    try {
      const res = await api.delete(`/users/${user.id}/permanent`);
      Swal.fire({
        title: "Dihapus!",
        text: res.data.message,
        icon: "success",
        timer: 2000,
        showConfirmButton: false
      });
      fetchUsers();
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal menghapus user", "error");
    }
  };

  // FILTER
  const filtered = users.filter((u) => {
    const matchSearch =
      !search ||
      `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase().includes(search.toLowerCase()) ||
      (u.username || "").toLowerCase().includes(search.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(search.toLowerCase());

    const isActive = u.is_active === 1 || u.is_active === true;
    const matchFilter =
      filter === "all" ||
      (filter === "active" && isActive) ||
      (filter === "inactive" && !isActive);

    return matchSearch && matchFilter;
  });

  const timeAgo = (dateStr) => {
    if (!dateStr) return "-";
    const now = new Date();
    const d = new Date(dateStr);
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffMin < 1) return "Baru saja";
    if (diffMin < 60) return `${diffMin} menit lalu`;
    if (diffHour < 24) return `${diffHour} jam yang lalu`;
    return `${diffDay} hari yang lalu`;
  };

  return (
    <DashboardLayout breadcrumb="User" subtitle="Manage Member, roles, and permissions.">
      {/* FILTER TABS */}
      <div className="user-filter-bar">
        <div className="user-filter-tabs">
          {["all", "active", "inactive"].map((f) => (
            <button
              key={f}
              className={`user-filter-tab ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f === "all" ? "All" : f === "active" ? "Active" : "Inactive"}
            </button>
          ))}
        </div>
      </div>

      {/* TABLE */}
      <div className="user-table-container">
        <div className="user-table-top">
          <div />
          <div className="user-search-wrapper">
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="user-search-input"
            />
            <span className="user-search-icon">🔍</span>
          </div>
        </div>

        <table className="user-tbl">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Username</th>
              <th>Role</th>
              <th>Status</th>
              <th>Akses</th>
              <th>Last Active</th>
              <th style={{ width: 200 }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="tbl-empty">Memuat data...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan="7" className="tbl-empty">Tidak ada data user</td>
              </tr>
            ) : (
              filtered.map((u) => {
                const isActive = u.is_active === 1 || u.is_active === true;

                return (
                  <tr key={u.id} style={{ opacity: isActive ? 1 : 0.6 }}>
                    <td>
                      <div className="user-name-cell">
                        <div className="user-name-avatar">
                          {u.avatar_path ? (
                            <img
                              src={`http://localhost:3000/uploads/avatars/${u.avatar_path}`}
                              alt="avatar"
                              className="user-avatar-img"
                            />
                          ) : (
                            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                              <circle cx="14" cy="14" r="13" stroke="#ccc" strokeWidth="1" fill="#f3f5f8"/>
                              <circle cx="14" cy="11" r="4" stroke="#bbb" strokeWidth="1" fill="none"/>
                              <path d="M5 24c0-5 4-9 9-9s9 4 9 9" stroke="#bbb" strokeWidth="1" fill="none"/>
                            </svg>
                          )}
                        </div>
                        <div>
                          <div className="user-name-text">
                            {u.firstName || "-"} {u.lastName || ""}
                          </div>
                          <div className="user-email-text">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{u.username || "-"}</td>
                    <td style={{ textTransform: "capitalize" }}>{u.role}</td>
                    <td>
                      <span className={`status-badge ${isActive ? "active" : "inactive"}`}>
                        {isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td>{u.access || "-"}</td>
                    <td>{timeAgo(u.created_at)}</td>
                    <td>
                      <div className="user-actions">
                        {/* 1. EDIT */}
                        <button
                          className="icon-btn"
                          title="Edit user"
                          onClick={() => navigate(`/admin/users/${u.id}/edit`)}
                        >
                          ✏️
                        </button>

                        {/* 2. TOGGLE AKTIF/NONAKTIF (di tengah) */}
                        <button
                          className={`toggle-btn ${isActive ? "deactivate" : "activate"}`}
                          title={isActive ? "Nonaktifkan user" : "Aktifkan user"}
                          onClick={() => handleToggleStatus(u)}
                        >
                          {isActive ? "Nonaktif" : "Aktif"}
                        </button>

                        {/* 3. HAPUS PERMANEN */}
                        <button
                          className="icon-btn delete"
                          title="Hapus permanen"
                          onClick={() => handleHardDelete(u)}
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