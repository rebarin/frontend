import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import useAuth from "../auth/useAuth";
import "./Sidebar.css";

const menuItems = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: "🏠",
    path: "/admin"
  },
  {
    key: "manage",
    label: "Manage",
    icon: "👥",
    path: "/admin/manage"
  },
  {
    key: "notification",
    label: "Notification",
    icon: "🔔",
    path: "/admin/notifications"
  },
  {
    key: "user",
    label: "User",
    icon: "👤",
    children: [
      { label: "Kelola Akun Pengguna", path: "/admin/users" },
      { label: "Tambah User", path: "/admin/users/new" },
      { label: "Reset Password", path: "/admin/users/reset-password" }
    ]
  },
  {
    key: "pengaturan",
    label: "Pengaturan",
    icon: "⚙️",
    children: [
      { label: "Umum", path: "/admin/settings/general" },
      { label: "Keamanan", path: "/admin/settings/security" }
    ]
  },
  {
    key: "perusahaan",
    label: "Perusahaan",
    icon: "🏢",
    children: [
      { label: "Daftar Business", path: "/admin/businesses" },
      { label: "Tambah Business", path: "/admin/businesses/new" }
    ]
  }
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const [openMenus, setOpenMenus] = useState(() => {
    // Auto-open parent menu if child is active
    const initial = {};
    menuItems.forEach((item) => {
      if (item.children) {
        const isChildActive = item.children.some(
          (child) => location.pathname === child.path
        );
        if (isChildActive) {
          initial[item.key] = true;
        }
      }
    });
    return initial;
  });

  const toggleMenu = (key) => {
    setOpenMenus((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const isActive = (path) => location.pathname === path;

  const isParentActive = (item) => {
    if (item.path) return isActive(item.path);
    if (item.children) {
      return item.children.some((child) => isActive(child.path));
    }
    return false;
  };

  return (
    <aside className="sidebar">
      {/* LOGO */}
      <div className="sidebar-logo">
        <span className="logo-text">DSA</span>
      </div>

      {/* NAV */}
      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <div key={item.key} className="nav-group">
            <button
              className={`nav-item ${isParentActive(item) ? "active" : ""}`}
              onClick={() => {
                if (item.children) {
                  toggleMenu(item.key);
                } else {
                  navigate(item.path);
                }
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
              {item.children && (
                <span className={`nav-arrow ${openMenus[item.key] ? "open" : ""}`}>
                  ▾
                </span>
              )}
            </button>

            {/* SUBMENU */}
            {item.children && openMenus[item.key] && (
              <div className="nav-submenu">
                {item.children.map((child) => (
                  <button
                    key={child.path}
                    className={`nav-subitem ${isActive(child.path) ? "active" : ""}`}
                    onClick={() => navigate(child.path)}
                  >
                    {child.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* LOGOUT */}
      <div className="sidebar-footer">
        <button className="logout-sidebar-btn" onClick={logout}>
          <span>Logout</span>
          <span className="logout-icon">↪</span>
        </button>
      </div>
    </aside>
  );
}
