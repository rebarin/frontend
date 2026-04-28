import { Routes, Route, Navigate } from "react-router-dom";
import useAuth from "./auth/useAuth";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ManagePage from "./pages/ManagePage";
import NotificationsPage from "./pages/NotificationsPage";
import UserList from "./pages/UserList";
import AddUser from "./pages/AddUser";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import AddBusinessPage from "./pages/AddBusinessPage";
import BusinessList from "./pages/BusinessList";
import EditBusiness from "./pages/EditBusiness";
import BusinessDashboard from "./pages/BusinessDashboard";

import ProtectedRoute from "./routes/ProtectedRoute";
import GlobalLoading from "./components/GlobalLoading";

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return <GlobalLoading />;
  }

  return (
    <Routes>
      {/* ================= PUBLIC ================= */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route
        path="/login"
        element={
          user ? (
            user.role === "superuser" ? (
              <Navigate to="/admin" replace />
            ) : (
              <Navigate to="/manage" replace />
            )
          ) : (
            <Login />
          )
        }
      />

      {/* ================= DASHBOARD ================= */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute role="superuser">
            <Dashboard />
          </ProtectedRoute>
        }
      />

      {/* ================= MANAGE ================= */}
      <Route
        path="/admin/manage"
        element={
          <ProtectedRoute role="superuser">
            <ManagePage />
          </ProtectedRoute>
        }
      />

      {/* Keep /manage for non-superuser */}
      <Route
        path="/manage"
        element={
          <ProtectedRoute>
            <ManagePage />
          </ProtectedRoute>
        }
      />

      {/* ================= NOTIFICATIONS ================= */}
      <Route
        path="/admin/notifications"
        element={
          <ProtectedRoute role="superuser">
            <NotificationsPage />
          </ProtectedRoute>
        }
      />

      {/* ================= USERS ================= */}
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute role="superuser">
            <UserList />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users/new"
        element={
          <ProtectedRoute role="superuser">
            <AddUser />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users/:id/edit"
        element={
          <ProtectedRoute role="superuser">
            <AddUser />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users/reset-password"
        element={
          <ProtectedRoute role="superuser">
            <ResetPasswordPage />
          </ProtectedRoute>
        }
      />

      {/* ================= BUSINESSES ================= */}
      <Route
        path="/admin/businesses"
        element={
          <ProtectedRoute role="superuser">
            <BusinessList />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/businesses/new"
        element={
          <ProtectedRoute role="superuser">
            <AddBusinessPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/businesses/:id/edit"
        element={
          <ProtectedRoute role="superuser">
            <EditBusiness />
          </ProtectedRoute>
        }
      />

      {/* ================= BUSINESS DASHBOARD (new tab) ================= */}
      <Route
        path="/business/:id/dashboard"
        element={
          <ProtectedRoute>
            <BusinessDashboard />
          </ProtectedRoute>
        }
      />

      {/* ================= LEGACY ROUTES (redirect) ================= */}
      <Route path="/account" element={<Navigate to="/admin/users" replace />} />
      <Route path="/edits/:id" element={<Navigate to="/admin/users" replace />} />
      <Route path="/business/new" element={<Navigate to="/admin/businesses/new" replace />} />

      {/* ================= 403 REDIRECT ================= */}
      <Route
        path="/403"
        element={
          !user ? (
            <Navigate to="/login" replace />
          ) : user.role === "superuser" ? (
            <Navigate to="/admin" replace />
          ) : (
            <Navigate to="/manage" replace />
          )
        }
      />

      {/* ================= FALLBACK ================= */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;