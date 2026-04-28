import { useState, useEffect } from "react";
import useAuth from "../auth/useAuth";
import "./Admin.css";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import NotificationBell from "../components/NotificationBell";

/**
 * 🔑 SIMPAN HANDLE TAB MANAGE
 * HARUS DI LUAR COMPONENT
 */
let manageWindow = null;

export default function Admin() {
  const { t } = useTranslation();
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  // ⏰ Jam & tanggal real-time
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formattedTime = time.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit"
  });

  const formattedDate = time.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });

  /**
   * =========================
   * 🗂️ OPEN / FOCUS MANAGE TAB
   * =========================
   */
  const handleOpenManage = () => {
    if (!manageWindow || manageWindow.closed) {
      manageWindow = window.open(
        "/manage",
        "manage-tab"
      );
    } else {
      manageWindow.focus();
      manageWindow.location.reload();
    }
  };

  return (
    <div className="admin-page">
      {/* ================= HEADER ================= */}
      <header className="admin-header">
        <div className="left">
          <div className="time">{formattedTime}</div>
          <div className="date">{formattedDate}</div>
        </div>

        <div
          className="right"
          style={{ display: "flex", alignItems: "center", gap: 16 }}
        >
          {/* 🔔 NOTIFICATION (SUPERUSER ONLY) */}
          {user?.role === "superuser" && (
            <NotificationBell />
          )}

          <div className="user-info">
            <div className="role">
              ({user?.role} {t("admin.loginLabel")})
            </div>
            <div className="email">{user?.email}</div>
          </div>

          <button className="logout-btn" onClick={logout}>
            {t("common.logout")}
          </button>
        </div>
      </header>

      {/* ================= DASHBOARD ACTIONS ================= */}
      <div
        className="action-bar"
        style={{ display: "flex", gap: 12 }}
      >
        {/* 📋 DAFTAR BUSINESS */}
        <button
          className="action-btn"
          onClick={() => navigate("/admin/businesses")}
        >
          📋 Daftar Business
        </button>

        {/* 👤 KELOLA AKUN */}
        <button
          className="action-btn"
          onClick={() => navigate("/account")}
        >
          👤 {t("admin.accountManage")}
        </button>

        {/* ➕ TAMBAH BUSINESS (SUPERUSER) */}
        {user?.role === "superuser" && (
          <button
            className="action-btn"
            onClick={() => navigate("/business/new")}
          >
            ➕ {t("admin.addBusiness")}
          </button>
        )}

        {/* 🗂️ MANAGE (TAB TUNGGAL) */}
        <button
          className="action-btn"
          onClick={handleOpenManage}
        >
          🗂️ Manage
        </button>
      </div>

      {/* ================= CONTENT ================= */}
      <div style={{ padding: "24px" }}>
        {/* Dashboard kosong – hanya navigasi */}
      </div>
    </div>
  );
}
