import { useState, useEffect, useRef } from "react";
import useAuth from "../auth/useAuth";
import NotificationBell from "./NotificationBell";
import "./TopHeader.css";

export default function TopHeader() {
  const { user, logout } = useAuth();
  const [time, setTime] = useState(new Date());
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formattedTime = time.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit"
  });

  const formattedDate = time.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const avatarUrl = user?.avatar_path
    ? `http://localhost:3000/uploads/avatars/${user.avatar_path}`
    : null;

  return (
    <header className="top-header">
      {/* LEFT — CLOCK */}
      <div className="header-left">
        <div className="header-time">{formattedTime}</div>
        <div className="header-date">{formattedDate}</div>
      </div>

      {/* RIGHT — NOTIF + USER */}
      <div className="header-right">
        <NotificationBell />

        <div className="header-user-area" ref={dropdownRef}>
          <div
            className="header-user"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <div className="header-avatar">
              {avatarUrl ? (
                <img src={avatarUrl} alt="avatar" className="header-avatar-img" />
              ) : (
                <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                  <circle cx="18" cy="18" r="17" stroke="#ccc" strokeWidth="1.5" fill="#f3f5f8"/>
                  <circle cx="18" cy="14" r="5" stroke="#bbb" strokeWidth="1.5" fill="none"/>
                  <path d="M7 32c0-5.5 4.5-10 10-10s10 4.5 10 10" stroke="#bbb" strokeWidth="1.5" fill="none"/>
                </svg>
              )}
            </div>
            <div className="header-user-info">
              <span className="header-username">@{user?.username || "username"}</span>
              <span className="header-role">@{user?.role?.toUpperCase() || "ROLE"}</span>
            </div>
            <span className={`header-chevron ${showDropdown ? "open" : ""}`}>
              ▾
            </span>
          </div>

          {/* DROPDOWN */}
          {showDropdown && (
            <div className="header-dropdown">
              <button className="header-dropdown-item" onClick={logout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}