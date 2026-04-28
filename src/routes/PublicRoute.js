import { Navigate } from "react-router-dom";
import useAuth from "../auth/useAuth";

export default function PublicRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (user) {
    return user.role === "superuser"
      ? <Navigate to="/admin" replace />
      : <Navigate to="/manage" replace />;
  }

  return children;
}