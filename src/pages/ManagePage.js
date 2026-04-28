import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../auth/useAuth";
import api from "../api/axios";
import DashboardLayout from "../layouts/DashboardLayout";
import SimpleLayout from "../layouts/SimpleLayout";
import "./ManagePage.css";

export default function ManagePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);

  const isSuperuser = user?.role === "superuser";

  useEffect(() => {
    api.get("/businesses/my")
      .then((res) => setBusinesses(res.data || []))
      .catch(() => setBusinesses([]))
      .finally(() => setLoading(false));
  }, []);

  // Buka business dashboard di tab baru
  const handleSelectBusiness = (business) => {
    localStorage.setItem("activeBusiness", JSON.stringify(business));
    window.open(`/business/${business.id}/dashboard`, "_blank");
  };

  const Layout = isSuperuser ? DashboardLayout : SimpleLayout;

  return (
    <Layout breadcrumb="Manage" subtitle="Manage Yours Business">
      {isSuperuser && (
        <div className="manage-top-bar">
          <button
            className="add-biz-btn"
            onClick={() => navigate("/admin/businesses/new")}
          >
            Add Business
          </button>
        </div>
      )}

      {loading ? (
        <p className="manage-loading">Memuat data usaha...</p>
      ) : businesses.length === 0 ? (
        <div className="manage-empty">
          <h3>Tidak ada akses ke business</h3>
          <p>Silakan hubungi Superuser untuk diberikan akses usaha.</p>
        </div>
      ) : (
        <div className="manage-biz-grid">
          {businesses.map((b) => (
            <div
              key={b.id}
              className="manage-biz-card"
              onClick={() => handleSelectBusiness(b)}
            >
              <div className="manage-biz-logo">
                {b.logo_path ? (
                  <img
                    src={`http://localhost:3000/uploads/business/${b.logo_path}`}
                    alt={b.name}
                  />
                ) : (
                  <div className="manage-biz-placeholder">No Logo</div>
                )}
              </div>
              <div className="manage-biz-name">{b.name}</div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}