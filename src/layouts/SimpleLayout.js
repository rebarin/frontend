import TopHeader from "../components/TopHeader";
import "./SimpleLayout.css";

export default function SimpleLayout({ children, breadcrumb, subtitle }) {
  return (
    <div className="simple-layout">
      <TopHeader />

      {breadcrumb && (
        <div className="simple-breadcrumb">
          <h1 className="simple-breadcrumb-title">{breadcrumb}</h1>
          {subtitle && <p className="simple-breadcrumb-subtitle">{subtitle}</p>}
        </div>
      )}

      <main className="simple-content">
        {children}
      </main>
    </div>
  );
}