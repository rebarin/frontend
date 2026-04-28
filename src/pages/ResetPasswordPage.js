import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import DashboardLayout from "../layouts/DashboardLayout";
import "./FormPage.css";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/users")
      .then((res) => setUsers(res.data || []))
      .catch(() => setUsers([]));
  }, []);

  const isValid = selectedUser && password.length >= 8 && password === confirm;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isValid) {
      setError("Pastikan semua field terisi dan password minimal 8 karakter");
      return;
    }

    try {
      await api.post(`/users/${selectedUser}/reset-password`, {
        newPassword: password
      });
      alert("Password berhasil direset");
      setSelectedUser("");
      setPassword("");
      setConfirm("");
    } catch (err) {
      setError(err.response?.data?.message || "Gagal reset password");
    }
  };

  return (
    <DashboardLayout breadcrumb="Reset Password" subtitle="Reset password anggota">
      <form className="form-card" onSubmit={handleSubmit}>
        {error && (
          <div style={{
            background: "#fee2e2",
            color: "#b91c1c",
            padding: "10px 16px",
            borderRadius: 8,
            marginBottom: 16,
            fontSize: 14
          }}>
            {error}
          </div>
        )}

        <div className="form-group">
          <label>Username</label>
          <select
            value={selectedUser}
            onChange={(e) => setSelectedUser(e.target.value)}
          >
            <option value="">Pilih User</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username} ({u.firstName} {u.lastName})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Password Baru</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
          />
        </div>

        <div className="form-group">
          <label>Konfirmasi Password Baru</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Ulangi password baru"
          />
        </div>

        <button
          type="submit"
          className={`form-submit-btn ${isValid ? "active" : ""}`}
          disabled={!isValid}
        >
          Reset Password
        </button>
      </form>
    </DashboardLayout>
  );
}
