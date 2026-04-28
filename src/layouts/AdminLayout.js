import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import useAuth from "../auth/useAuth";
import NotificationBell from "../components/NotificationBell";
import "./AdminLayout.css";

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const { t } = useTranslation();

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

  return (
    <div className="admin-layout">
      {/* HEADER */}
      <header className="admin-header">
        <div className="left">
          <div className="time">{formattedTime}</div>
          <div className="date">{formattedDate}</div>
        </div>

        <div className="right">
          <NotificationBell />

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

      {/* CONTENT */}
      <main className="admin-content">
        {children}
      </main>
    </div>
  );
}