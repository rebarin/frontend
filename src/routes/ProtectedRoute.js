import { Navigate } from "react-router-dom";
import useAuth from "../auth/useAuth";
import Forbidden from "../pages/Forbidden";

/**
 * ProtectedRoute
 *
 * @param {ReactNode} children
 * @param {string|string[]} role - optional
 *
 * Contoh:
 * <ProtectedRoute>
 *   <Manage />
 * </ProtectedRoute>
 *
 * <ProtectedRoute role="superuser">
 *   <Admin />
 * </ProtectedRoute>
 *
 * <ProtectedRoute role={["superuser","admin"]}>
 *   <Account />
 * </ProtectedRoute>
 */
export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();

  // ⏳ TUNGGU AUTH CONTEXT SELESAI
  if (loading) {
    return null; // atau spinner
  }

  // ❌ BELUM LOGIN
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // ❌ ROLE TIDAK SESUAI
  if (role) {
    const allowedRoles = Array.isArray(role)
      ? role.map((r) => r.toLowerCase())
      : [role.toLowerCase()];

    if (!allowedRoles.includes(user.role)) {
      return <Forbidden />; // ⬅️ render internal
    }
  }

  // ✅ AKSES DIIZINKAN
  return children;
}
