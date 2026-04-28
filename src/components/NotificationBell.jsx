import { useEffect, useState } from "react";
import api from "../api/axios";

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetchNotif();
  }, []);

  const fetchNotif = async () => {
    try {
      const res = await api.get("/auth/notifications");
      setNotifications(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const markAsRead = async (id) => {
    try {
      await api.patch(`/auth/notifications/${id}/read`);

      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, is_read: 1 } : n
        )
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

  /* =========================
     TIME FORMAT "2 menit lalu"
  ========================= */
  const timeAgo = (date) => {
    const now = new Date();
    const created = new Date(date);
    const diffMs = now - created;

    const diffMinutes = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return "Baru saja";
    if (diffMinutes < 60) return `${diffMinutes} menit lalu`;
    if (diffHours < 24) return `${diffHours} jam lalu`;
    return `${diffDays} hari lalu`;
  };

  const today = new Date().toDateString();

  const todayNotif = notifications.filter(
    (n) =>
      new Date(n.created_at).toDateString() === today
  );

  const olderNotif = notifications.filter(
    (n) =>
      new Date(n.created_at).toDateString() !== today
  );

  const unreadCount = notifications.filter(
    (n) => !n.is_read
  ).length;

  return (
    <div style={{ position: "relative" }}>
      {/* 🔔 ICON */}
      <div
        style={{ cursor: "pointer", position: "relative" }}
        onClick={() => setOpen(!open)}
      >
        🔔
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: -6,
              right: -10,
              background: "red",
              color: "white",
              borderRadius: "50%",
              padding: "2px 6px",
              fontSize: 11
            }}
          >
            {unreadCount}
          </span>
        )}
      </div>

      {/* DROPDOWN */}
      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: 35,
            width: 340,
            background: "#fff",
            borderRadius: 10,
            boxShadow: "0 8px 20px rgba(0,0,0,.15)",
            zIndex: 1000,
            overflow: "hidden"
          }}
        >
          {/* HEADER */}
          <div
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid #e5e5e5",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}
          >
            <div
              style={{
                fontFamily: "Poppins",
                fontWeight: 800,
                fontStyle: "italic",
                fontSize: 18,
                color: "#000"
              }}
            >
              Notification
            </div>

            <div
              onClick={markAllAsRead}
              style={{
                fontSize: 12,
                color: "#d12b2b",
                cursor: "pointer"
              }}
            >
              Mark all as read
            </div>
          </div>

          {/* ================= HARI INI ================= */}
          {todayNotif.length > 0 && (
            <>
              <div
                style={{
                  padding: "10px 16px",
                  fontWeight: 600,
                  color: "rgba(0,0,0,0.72)",
                  borderBottom: "1px solid #eee"
                }}
              >
                Hari ini
              </div>

              {todayNotif.map((n, index) => (
                <div
                  key={n.id}
                  onClick={() =>
                    !n.is_read && markAsRead(n.id)
                  }
                  style={{
                    padding: "12px 16px",
                    background: !n.is_read
                      ? "#f8d382"
                      : "#fff",
                    cursor: "pointer",
                    borderBottom:
                      index !== todayNotif.length - 1
                        ? "1px solid #f0f0f0"
                        : "none"
                  }}
                >
                  <div
                    style={{
                      fontWeight: 600,
                      color: "#000"
                    }}
                  >
                    {n.title}
                  </div>

                  <div
                    style={{
                      fontSize: 13,
                      color: "#000",
                      marginTop: 4
                    }}
                  >
                    {n.message}
                  </div>

                  <div
                    style={{
                      fontSize: 11,
                      color: "rgba(0,0,0,0.5)",
                      marginTop: 6
                    }}
                  >
                    {timeAgo(n.created_at)}
                  </div>
                </div>
              ))}
            </>
          )}

          {/* ================= KEMARIN / LAMA ================= */}
          {olderNotif.length > 0 && (
            <>
              <div
                style={{
                  padding: "10px 16px",
                  fontWeight: 600,
                  color: "rgba(0,0,0,0.72)",
                  borderTop: "1px solid #eee",
                  borderBottom: "1px solid #eee"
                }}
              >
                Kemarin
              </div>

              {olderNotif.map((n, index) => (
                <div
                  key={n.id}
                  style={{
                    padding: "12px 16px",
                    background: "#fff",
                    borderBottom:
                      index !== olderNotif.length - 1
                        ? "1px solid #f0f0f0"
                        : "none"
                  }}
                >
                  <div
                    style={{
                      fontWeight: 600,
                      color: "#000"
                    }}
                  >
                    {n.title}
                  </div>

                  <div
                    style={{
                      fontSize: 13,
                      color: "#000",
                      marginTop: 4
                    }}
                  >
                    {n.message}
                  </div>

                  <div
                    style={{
                      fontSize: 11,
                      color: "rgba(0,0,0,0.5)",
                      marginTop: 6
                    }}
                  >
                    {timeAgo(n.created_at)}
                  </div>
                </div>
              ))}
            </>
          )}

          {notifications.length === 0 && (
            <div
              style={{
                padding: 20,
                textAlign: "center",
                color: "#999"
              }}
            >
              Tidak ada notifikasi
            </div>
          )}
        </div>
      )}
    </div>
  );
}
