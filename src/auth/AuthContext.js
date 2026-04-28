import { createContext, useEffect, useRef, useState } from "react";
import api from "../api/axios";

export const AuthContext = createContext(null);

const IDLE_TIMEOUT = 120 * 60 * 1000;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const idleTimer = useRef(null);

  /* =========================
     INIT — RESTORE USER
  ========================= */
  useEffect(() => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));

      if (payload.exp * 1000 < Date.now()) {
        throw new Error("Token expired");
      }

      const savedAvatar = localStorage.getItem("avatarPath");

      setUser({
        id: payload.sub,
        role: payload.role?.toLowerCase(),
        email: payload.email,
        username: payload.username,
        avatar_path: savedAvatar || null
      });

      // Fetch latest avatar from server
      fetchProfile();
    } catch (err) {
      console.error("RESTORE USER ERROR:", err);
      clearSession();
    } finally {
      setLoading(false);
    }
  }, []);

  /* =========================
     FETCH PROFILE (avatar)
  ========================= */
  const fetchProfile = async () => {
    try {
      const res = await api.get("/auth/me");
      const profile = res.data;

      if (profile.avatar_path) {
        localStorage.setItem("avatarPath", profile.avatar_path);
      } else {
        localStorage.removeItem("avatarPath");
      }

      setUser((prev) => prev ? {
        ...prev,
        avatar_path: profile.avatar_path || null
      } : prev);
    } catch (err) {
      console.error("FETCH PROFILE ERROR:", err);
    }
  };

  /* =========================
     IDLE TIMEOUT
  ========================= */
  useEffect(() => {
    if (!user) return;

    const resetIdleTimer = () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => {
        console.warn("Idle timeout → auto logout");
        logout("idle");
      }, IDLE_TIMEOUT);
    };

    const events = ["mousemove", "mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, resetIdleTimer));
    resetIdleTimer();

    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      events.forEach((e) => window.removeEventListener(e, resetIdleTimer));
    };
  }, [user]);

  /* =========================
     LOGIN
  ========================= */
  const login = async (identity, password, remember = false) => {
    const res = await api.post("/auth/login", { identity, password });

    const { accessToken, avatar_path } = res.data;

    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("rememberMe", remember ? "true" : "false");

    if (avatar_path) {
      localStorage.setItem("avatarPath", avatar_path);
    } else {
      localStorage.removeItem("avatarPath");
    }

    const payload = JSON.parse(atob(accessToken.split(".")[1]));

    const userData = {
      id: payload.sub,
      role: payload.role?.toLowerCase(),
      email: payload.email,
      username: payload.username,
      avatar_path: avatar_path || null
    };

    setUser(userData);
    return userData;
  };

  /* =========================
     LOGOUT
  ========================= */
  const logout = async (reason = "manual") => {
    try {
      await api.post("/auth/logout");
    } catch {}

    clearSession();

    if (reason === "idle") {
      alert("Anda telah logout karena tidak aktif selama 120 menit");
    } else if (reason === "expired") {
      alert("Sesi Anda telah berakhir, silakan login kembali");
    }

    window.location.href = "/login";
  };

  /* =========================
     REFRESH AVATAR (call after update)
  ========================= */
  const refreshAvatar = async () => {
    await fetchProfile();
  };

  /* =========================
     CLEAR SESSION
  ========================= */
  const clearSession = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("rememberMe");
    localStorage.removeItem("activeBusiness");
    localStorage.removeItem("avatarPath");
    setUser(null);
  };

  const hasRole = (role) => user?.role === role.toLowerCase();

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        hasRole,
        loading,
        refreshAvatar
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}