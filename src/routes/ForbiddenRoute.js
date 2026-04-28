import { Navigate } from "react-router-dom";
import useAuth from "../auth/useAuth";

export default function ForbiddenRoute() {
  const { user, loading } = useAuth();

  // ⏳ Tunggu auth restore selesai
  if (loading) return null;

  // ❌ Belum login → selalu ke login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // ✅ Sudah login → redirect sesuai role
  if (user.role === "superuser" || user.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  // role lain
  return <Navigate to="/manage" replace />;
}
