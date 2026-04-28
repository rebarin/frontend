import { useEffect, useState } from "react";
import api from "../api/axios";
import DashboardLayout from "../layouts/DashboardLayout";
import "./NotificationsPage.css";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all"); // all | unread | read
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api.get("/auth/notifications");
      setNotifications(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await api.patch(`/auth/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    for (const notif of notifications) {
      if (!notif.is_read) {
        await markAsRead(notif.id);
      }
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return !n.is_read;
    if (filter === "read") return n.is_read;
    return true;
  });

  return (
    <DashboardLayout
      breadcrumb="Notifications"
      subtitle="Stay up to date with your latest alerts and messages."
    >
      {/* MARK ALL READ BUTTON */}
      <div className="notif-top-bar">
        <button className="mark-all-btn" onClick={markAllAsRead}>
          <span className="mark-all-icon">✓✓</span>
          Mark as All Read
        </button>
      </div>

      {/* NOTIFICATION LIST */}
      <div className="notif-container">
        {/* HEADER */}
        <div className="notif-list-header">
          <div className="notif-list-title">
            All Notifications
            {unreadCount > 0 && (
              <span className="notif-unread-badge">{unreadCount} unread</span>
            )}
          </div>

          <div className="notif-filter-group">
            {["all", "unread", "read"].map((f) => (
              <button
                key={f}
                className={`notif-filter-btn ${filter === f ? "active" : ""}`}
                onClick={() => setFilter(f)}
              >
                {f === "all" ? "All" : f === "unread" ? "Unread" : "Read"}
              </button>
            ))}
          </div>
        </div>

        {/* LIST */}
        {loading ? (
          <div className="notif-empty">Memuat notifikasi...</div>
        ) : filtered.length === 0 ? (
          <div className="notif-empty">Tidak ada notifikasi</div>
        ) : (
          <div className="notif-list">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={`notif-item ${!n.is_read ? "unread" : ""}`}
                onClick={() => !n.is_read && markAsRead(n.id)}
              >
                <div className="notif-avatar">
                  <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                    <circle cx="18" cy="18" r="17" stroke="#bbb" strokeWidth="1.5" fill="none"/>
                    <circle cx="18" cy="14" r="5" stroke="#bbb" strokeWidth="1.5" fill="none"/>
                    <path d="M7 32c0-6 5-11 11-11s11 5 11 11" stroke="#bbb" strokeWidth="1.5" fill="none"/>
                  </svg>
                </div>
                <div className="notif-content">
                  <div className="notif-title">{n.title}</div>
                  <div className="notif-message">{n.message}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
