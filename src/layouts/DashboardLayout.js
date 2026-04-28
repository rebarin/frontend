import Sidebar from "../components/Sidebar";
import TopHeader from "../components/TopHeader";
import "./DashboardLayout.css";

export default function DashboardLayout({ children, breadcrumb, subtitle }) {
  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="dashboard-main">
        <TopHeader breadcrumb={breadcrumb} subtitle={subtitle} />

        {/* BREADCRUMB */}
        {breadcrumb && (
          <div className="page-breadcrumb">
            <h1 className="breadcrumb-title">{breadcrumb}</h1>
            {subtitle && <p className="breadcrumb-subtitle">{subtitle}</p>}
          </div>
        )}

        <main className="dashboard-content">
          {children}
        </main>
      </div>
    </div>
  );
}
