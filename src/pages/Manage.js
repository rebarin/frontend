import { useEffect, useState } from "react";
import useAuth from "../auth/useAuth";
import api from "../api/axios";
import BusinessCard from "../components/BusinessCard";
import "./Manage.css";

export default function Manage() {
  const { logout, user } = useAuth();
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/businesses/my")
      .then((res) => {
        setBusinesses(res.data || []);
      })
      .catch((err) => {
        console.error(err);
        setBusinesses([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleSelectBusiness = (business) => {
    localStorage.setItem(
      "activeBusiness",
      JSON.stringify(business)
    );
    window.location.reload(); // refresh context
  };

  return (
    <div className="manage-page">
      <header className="manage-header">
        <div className="left">
          <div className="time">
            {new Date().toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit"
            })}
          </div>
          <div className="date">
            {new Date().toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "long",
              year: "numeric"
            })}
          </div>
        </div>

        <div className="right">
          <div className="user-info">
            <div>({user?.role} Login)</div>
            <div>{user?.email}</div>
          </div>
          <button className="logout-btn" onClick={logout}>
            Keluar
          </button>
        </div>
      </header>

      {/* =========================
          MAIN CONTENT (JSX)
         ========================= */}
      <main className="business-grid">
        {loading ? (
          <div style={{ padding: 32 }}>
            <p>Memuat data usaha...</p>
          </div>
        ) : businesses.length === 0 ? (
          <div style={{ padding: 32 }}>
            <h3>Tidak ada akses ke business</h3>
            <p>
              Silakan hubungi Superuser untuk diberikan akses usaha.
            </p>
          </div>
        ) : (
          businesses.map((b) => (
            <BusinessCard
               key={b.id}
               business={b}
                onSelect={handleSelectBusiness}
            />
          ))
        )}
      </main>
    </div>
  );
}
