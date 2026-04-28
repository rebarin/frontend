import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import useAuth from "../auth/useAuth";
import "./Admin.css";

export default function ResetPassword() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  const isValid =
    password.length >= 8 &&
    password === confirm;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isValid) {
      setError("Password tidak valid");
      return;
    }

    try {
      await api.post(`/users/${id}/reset-password`, {
        newPassword: password
      });

      alert("Password berhasil direset");
      navigate("/admin");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Gagal reset password"
      );
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="left">
          <div className="time">Reset Password</div>
        </div>
        <div className="right">
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <div className="modal" style={{ margin: "40px auto" }}>
        <h2>Reset Password User</h2>

        {error && (
          <div className="api-error">{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            placeholder="Password baru"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <input
            type="password"
            placeholder="Konfirmasi password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />

          <button
            className={`create-btn ${
              isValid ? "active" : ""
            }`}
            disabled={!isValid}
          >
            Reset Password
          </button>
        </form>
      </div>
    </div>
  );
}
