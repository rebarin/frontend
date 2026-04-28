import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import TopHeader from "../components/TopHeader";
import BusinessSidebar from "../components/BusinessSidebar";
import { TabProvider, TabBar, useTabSystem } from "../components/TabSystem";
import PreferensiPage from "./PreferensiPage";
import "./BusinessDashboard.css";
import MerekBarangPage from "./MerekBarangPage";
import PelangganPage from "./PelangganPage";
import PenomoranPage from "./PenomoranPage";
import AkunPerkiraanPage from "./AkunPerkiraanPage";
import PembayaranPage from "./PembayaranPage";
import PenerimaanPage from "./PenerimaanPage";
import GudangPage from "./GudangPage";
import PajakPage from "./PajakPage";
import SyaratPembayaranPage from "./SyaratPembayaranPage";
import PengirimanPage from "./PengirimanPage";
import FobPage from "./FobPage";
import GajiTunjanganPage from "./GajiTunjanganPage";


function DashboardContent() {
  return (
    <div className="biz-dashboard-welcome">
      <p style={{ color: "#7a8599", fontSize: 14 }}>
        Pilih menu dari sidebar di sebelah kiri untuk mulai bekerja.
      </p>
    </div>
  );
}

/**
 * TAB CONTENT RENDERER
 * Maps tab IDs to their page components
 */
function TabContent() {
  const { tabs, activeTabId } = useTabSystem();

  const renderTabContent = (tabId) => {
    // Map tab IDs to components
    const contentMap = {
      "dashboard": <DashboardContent />,
      "preferensi": <PreferensiPage />,
      "pelanggan": <PelangganPage />,
      "penomoran": <PenomoranPage />,
      "akun-perkiraan": <AkunPerkiraanPage />,
      "merek-barang": <MerekBarangPage />,
      "pembayaran": <PembayaranPage />,
      "penerimaan": <PenerimaanPage />,
      "gudang": <GudangPage />,
      "pajak": <PajakPage />,
      "syarat-pembayaran": <SyaratPembayaranPage />,
      "pengiriman": <PengirimanPage />,
      "fob": <FobPage />,
      "gaji-tunjangan": <GajiTunjanganPage />,
      // Future tabs will be added here:
    };

    return contentMap[tabId] || (
      <div style={{ padding: 40, textAlign: "center", color: "#999" }}>
        <p style={{ fontSize: 16, fontWeight: 500 }}>
          {tabs.find(t => t.id === tabId)?.title || tabId}
        </p>
        <p style={{ fontSize: 13 }}>Halaman ini akan segera tersedia</p>
      </div>
    );
  };

  return (
    <div className="biz-tab-content-area">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className="biz-tab-panel"
          style={{ display: activeTabId === tab.id ? "block" : "none" }}
        >
          {renderTabContent(tab.id)}
        </div>
      ))}
    </div>
  );
}

/**
 * INNER LAYOUT (needs TabSystem context)
 */
function BusinessDashboardInner() {
  const { id } = useParams();
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const { openTab } = useTabSystem();

  useEffect(() => {
    api.get("/businesses/my")
      .then((res) => {
        const biz = (res.data || []).find((b) => b.id === id);
        if (biz) {
          setBusiness(biz);
          localStorage.setItem("activeBusiness", JSON.stringify(biz));
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  // Pass openTab to BusinessSidebar via callback
  const handleModuleItemClick = (itemName, itemKey) => {
    openTab(itemKey, itemName);
  };

  return (
    <div className="biz-dashboard-layout">
      <BusinessSidebar onItemClick={handleModuleItemClick} />

      <div className="biz-dashboard-main">
        <TopHeader />
        <TabBar />

        <div className="biz-dashboard-content">
          {loading ? (
            <p style={{ color: "#7a8599", padding: 24 }}>Memuat...</p>
          ) : (
            <TabContent />
          )}
        </div>
      </div>
    </div>
  );
}

export default function BusinessDashboard() {
  return (
    <TabProvider>
      <BusinessDashboardInner />
    </TabProvider>
  );
}
