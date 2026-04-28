import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useTranslation } from "react-i18next";
import AdminLayout from "../layouts/AdminLayout";
import "./Admin.css";

export default function EditUser() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const isCreateMode = id === "new";

  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinesses, setSelectedBusinesses] = useState([]);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    role: ""
  });

  const [loading, setLoading] = useState(!isCreateMode);

  /* =========================
     LOAD BUSINESS LIST
  ========================= */
  useEffect(() => {
    api
      .get("/businesses/admin")
      .then((res) => {
        setBusinesses(res.data || []);
      })
      .catch(() => {
        setBusinesses([]);
      });
  }, []);

  /* =========================
     LOAD USER (EDIT MODE)
  ========================= */
  useEffect(() => {
    if (isCreateMode) {
      setLoading(false);
      return;
    }

    api
      .get(`/users/${id}`)
      .then((res) => {
        setForm({
          firstName: res.data.firstName || "",
          lastName: res.data.lastName || "",
          username: res.data.username || "",
          email: res.data.email || "",
          password: "",
          role: res.data.role || ""
        });

        setSelectedBusinesses(res.data.access || []);
      })
      .catch(() => {
        alert(t("user.notFound"));
        navigate("/account");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id, isCreateMode, navigate, t]);

  /* =========================
     HANDLERS
  ========================= */
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAddBusiness = (businessId) => {
    if (businessId && !selectedBusinesses.includes(businessId)) {
      setSelectedBusinesses([...selectedBusinesses, businessId]);
    }
  };

  const handleRemoveBusiness = (businessId) => {
    setSelectedBusinesses(
      selectedBusinesses.filter((b) => b !== businessId)
    );
  };

  const isFormValid = isCreateMode
    ? (
        form.firstName &&
        form.lastName &&
        form.username &&
        form.email &&
        form.password &&
        form.role &&
        selectedBusinesses.length > 0
      )
    : (
        form.firstName &&
        form.lastName &&
        form.username &&
        form.email &&
        form.role &&
        selectedBusinesses.length > 0
      );

  /* =========================
     SUBMIT
  ========================= */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    try {
      if (isCreateMode) {
        await api.post("/users", {
          ...form,
          access: selectedBusinesses
        });
        alert(t("user.created"));
      } else {
        await api.put(`/users/${id}`, {
          ...form,
          access: selectedBusinesses
        });
        alert(t("user.updated"));
      }

      navigate("/account");
    } catch (err) {
      alert(
        err.response?.data?.message ||
        t("common.failed")
      );
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <p>Loading...</p>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="modal" style={{ margin: "40px auto" }}>
        <h2>
          {isCreateMode
            ? t("user.addTitle")
            : t("user.editTitle")}
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="row">
            <input
              name="firstName"
              placeholder={t("user.firstName")}
              value={form.firstName}
              onChange={handleChange}
            />
            <input
              name="lastName"
              placeholder={t("user.lastName")}
              value={form.lastName}
              onChange={handleChange}
            />
          </div>

          <input
            name="username"
            placeholder={t("user.username")}
            value={form.username}
            onChange={handleChange}
          />

          <input
            name="email"
            placeholder={t("user.email")}
            value={form.email}
            onChange={handleChange}
          />

          {isCreateMode && (
            <input
              type="password"
              name="password"
              placeholder={t("user.password")}
              value={form.password}
              onChange={handleChange}
            />
          )}

          <select
            name="role"
            value={form.role}
            onChange={handleChange}
          >
            <option value="">{t("user.role")}</option>
            <option value="superuser">Superuser</option>
            <option value="admin">Admin</option>
            <option value="finance">Finance</option>
            <option value="warehouse">Warehouse</option>
            <option value="user">User</option>
          </select>

          {/* BUSINESS ACCESS */}
          <div className="field">
            <label>{t("user.access")}</label>

            <div className="chip-container">
              {selectedBusinesses.map((bid) => {
                const b = businesses.find((x) => x.id === bid);
                if (!b) return null;

                return (
                  <span
                    key={bid}
                    className={`chip ${b.is_active !== 1 ? "chip-inactive" : ""}`}
                  >
                    {b.name}
                    {b.is_active !== 1 && (
                      <small style={{ marginLeft: 6, color: "red" }}>
                        (Nonaktif)
                      </small>
                    )}
                    <button
                      type="button"
                      className="chip-remove"
                      onClick={() => handleRemoveBusiness(bid)}
                    >
                      ×
                    </button>
                  </span>
                );
              })}
            </div>

            <select
              value=""
              onChange={(e) =>
                handleAddBusiness(e.target.value)
              }
            >
              <option value="">
                {t("user.selectBusiness")}
              </option>
              {businesses
                .filter(
                  (b) =>
                    b.is_active === 1 &&
                    !selectedBusinesses.includes(b.id)
                )
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
            </select>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button
              type="button"
              className="action-btn"
              onClick={() => navigate("/account")}
            >
              {t("common.back")}
            </button>

            <button
              className={`create-btn ${isFormValid ? "active" : ""}`}
              disabled={!isFormValid}
            >
              {isCreateMode
                ? t("common.create")
                : t("common.update")}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}