import { useState, useEffect } from "react";
import useAuth from "../auth/useAuth";
import api from "../api/axios";
import DashboardLayout from "../layouts/DashboardLayout";
import "./Dashboard.css";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalBusiness: 0,
    activeBusiness: 0,
    pendingResetRequests: 0,
    unreadNotifications: 0
  });
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [statsRes, activityRes] = await Promise.all([
        api.get("/dashboard/stats"),
        api.get("/dashboard/activity")
      ]);

      setStats(statsRes.data);
      setActivities(activityRes.data || []);
    } catch (err) {
      console.error("DASHBOARD LOAD ERROR:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatActivityDate = (dateStr) => {
    const date = new Date(dateStr);
    const days = [
      "Minggu", "Senin", "Selasa", "Rabu",
      "Kamis", "Jumat", "Sabtu"
    ];
    const months = [
      "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
      "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
    ];

    return {
      day: days[date.getDay()],
      date: date.getDate(),
      month: months[date.getMonth()],
      time: date.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit"
      })
    };
  };

  // Group activities by date for timeline display
  const buildTimeline = () => {
    const timeline = [];
    let lastDateKey = "";

    activities.forEach((act, idx) => {
      const d = formatActivityDate(act.created_at);
      const dateKey = `${d.date}-${d.month}`;

      if (dateKey !== lastDateKey) {
        timeline.push({
          type: "date-header",
          key: `dh-${idx}`,
          day: d.day,
          date: d.date,
          month: d.month
        });
        lastDateKey = dateKey;
      }

      timeline.push({
        type: "entry",
        key: act.id,
        label: act.label,
        time: d.time
      });
    });

    return timeline;
  };

  const timeline = buildTimeline();

  return (
    <DashboardLayout breadcrumb="Dashboard">
      {loading ? (
        <p style={{ color: "#7a8599" }}>Memuat data...</p>
      ) : (
        <div className="dashboard-grid">
          {/* =============== LEFT — ACTIVITY =============== */}
          <div className="dash-card activity-card">
            <h3 className="dash-card-title">
              Aktifitas Terakhir Anda (@{user?.username})
            </h3>

            <div className="activity-list">
              {timeline.length === 0 ? (
                <p className="empty-text">Belum ada aktifitas</p>
              ) : (
                timeline.map((item, idx) => {
                  if (item.type === "date-header") {
                    return (
                      <div key={item.key} className="activity-row">
                        <div className="activity-date-block">
                          <span className="activity-day">{item.day}</span>
                          <span className="activity-date-num">{item.date}</span>
                          <span className="activity-month">{item.month}</span>
                        </div>
                        <div className="activity-dot-line">
                          <span className="activity-dot" />
                          {idx < timeline.length - 1 && (
                            <span className="activity-line" />
                          )}
                        </div>
                        <div className="activity-info" />
                      </div>
                    );
                  }

                  return (
                    <div key={item.key} className="activity-entry">
                      <div className="activity-entry-dot">
                        <span className="activity-dot small" />
                        {idx < timeline.length - 1 && (
                          <span className="activity-line short" />
                        )}
                      </div>
                      <div className="activity-entry-content">
                        <span className="activity-time">{item.time}</span>
                        <span className="activity-action">{item.label}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* =============== RIGHT — STATS =============== */}
          <div className="dash-stats">
            <div className="dash-card stat-card">
              <h3 className="stat-label">Total User Aktif</h3>
              <p className="stat-value">
                <span className="stat-highlight">{stats.activeUsers}</span>
                <span className="stat-total"> / {stats.totalUsers}</span>
              </p>
            </div>

            <div className="dash-card stat-card">
              <h3 className="stat-label">Business Aktif</h3>
              <p className="stat-value">
                <span className="stat-highlight">{stats.activeBusiness}</span>
                <span className="stat-total"> / {stats.totalBusiness}</span>
              </p>
            </div>

            {stats.pendingResetRequests > 0 && (
              <div className="dash-card stat-card warning-card">
                <h3 className="stat-label">Reset Password Pending</h3>
                <p className="stat-value">
                  <span className="stat-highlight warning-text">
                    {stats.pendingResetRequests}
                  </span>
                  <span className="stat-total"> permintaan</span>
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}