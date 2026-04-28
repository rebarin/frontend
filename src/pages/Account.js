import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../auth/useAuth";
import api from "../api/axios";
import { useTranslation } from "react-i18next";
import AdminLayout from "../layouts/AdminLayout";
import "./Admin.css";

export default function Account() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get("/users");
      setUsers(res.data);
    } catch {
      alert(t("common.failed"));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t("admin.confirmDelete"))) return;

    try {
      await api.delete(`/users/${id}`);
      alert(t("admin.deleteSuccess"));
      fetchUsers();
    } catch {
      alert(t("admin.deleteFailed"));
    }
  };

  return (
    <AdminLayout>
      <div className="action-bar" style={{ gap: 12 }}>
        <button
          className="action-btn"
          onClick={() => navigate("/admin")}
        >
          ← {t("common.back")}
        </button>

        <button
          className="action-btn"
          onClick={() => navigate("/edits/new")}
        >
          ➕ {t("admin.addUser")}
        </button>
      </div>

      <table className="user-table">
        <thead>
          <tr>
            <th>{t("admin.table.name")}</th>
            <th>{t("admin.table.username")}</th>
            <th>{t("admin.table.email")}</th>
            <th>{t("admin.table.role")}</th>
            <th>{t("admin.table.access")}</th>
            <th>{t("admin.table.action")}</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 ? (
            <tr>
              <td colSpan="6" style={{ textAlign: "center" }}>
                {t("admin.empty")}
              </td>
            </tr>
          ) : (
            users.map((u) => (
              <tr key={u.id}>
                <td>{u.firstName} {u.lastName}</td>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{u.access}</td>
                <td>
                  <button
                    className="edit-btn"
                    onClick={() => navigate(`/edits/${u.id}`)}
                  >
                    {t("admin.edit")}
                  </button>

                  <button
                    className="edit-btn"
                    onClick={() =>
                      navigate(`/users/${u.id}/reset-password`)
                    }
                  >
                    {t("admin.resetPassword")}
                  </button>

                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(u.id)}
                  >
                    {t("admin.delete")}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </AdminLayout>
  );
}