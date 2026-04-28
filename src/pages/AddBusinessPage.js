import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import DashboardLayout from "../layouts/DashboardLayout";
import "./FormPage.css";

export default function AddBusinessPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const isValid = name.trim() !== "" && logo;

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLogo(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!isValid || loading) return;

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("logo", logo);

    try {
      setLoading(true);
      await api.post("/businesses", formData);
      setSuccess(true);

      // Auto redirect after 2 seconds
      setTimeout(() => {
        navigate("/admin/businesses");
      }, 2500);
    } catch (err) {
      alert(err.response?.data?.message || "Gagal membuat business");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout
      breadcrumb="Manage > Add New Business"
      subtitle="Tambah Business Baru"
    >
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        {success ? (
          /* SUCCESS STATE */
          <div className="form-card" style={{ textAlign: "center", padding: "60px 40px" }}>
            <div className="success-state">
              <svg
                className="success-icon"
                viewBox="0 0 120 120"
                fill="none"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  stroke="#ccc"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                  fill="none"
                />
                <path
                  d="M35 62L52 79L85 42"
                  stroke="#22c55e"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <p className="success-text">Business Berhasil dibuat</p>
            </div>
          </div>
        ) : (
          /* FORM */
          <div className="form-card" style={{
            background: "#fff",
            borderRadius: 16,
            padding: "40px 36px",
            boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
            textAlign: "center"
          }}>
            <h2 style={{
              fontSize: 20,
              fontWeight: 700,
              marginBottom: 28,
              color: "#1a2236"
            }}>
              Tambah Business Baru
            </h2>

            <form onSubmit={submit}>
              {/* LOGO UPLOAD */}
              <div className="logo-upload-area">
                <label className="logo-upload-box">
                  <input
                    type="file"
                    hidden
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleFile}
                  />
                  {preview ? (
                    <img src={preview} alt="preview" />
                  ) : (
                    <span className="logo-upload-text">Upload Logo</span>
                  )}
                </label>
              </div>

              {/* NAME */}
              <div className="form-group" style={{ textAlign: "left" }}>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama Business"
                />
              </div>

              {/* SUBMIT */}
              <button
                type="submit"
                className={`form-submit-btn ${isValid && !loading ? "active" : ""}`}
                disabled={!isValid || loading}
              >
                {loading ? "Creating..." : "CREATE"}
              </button>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
