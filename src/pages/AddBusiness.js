import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import AdminLayout from "../layouts/AdminLayout";
import "./Admin.css";

export default function AddBusiness() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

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
      alert("Business berhasil dibuat");
      navigate("/admin/businesses");
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Gagal membuat business"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="business-form-wrapper">
        <div className="business-card-modern">
          <h2>Tambah Business Baru</h2>

          <form onSubmit={submit}>
            {/* UPLOAD LOGO */}
            <div className="logo-upload-modern">
              <label>
                <input
                  type="file"
                  hidden
                  accept="image/png,image/jpeg,image/jpg"
                  onChange={handleFile}
                />

                {preview ? (
                  <img
                    src={preview}
                    alt="preview"
                    className="logo-preview-modern"
                  />
                ) : (
                  <div className="logo-placeholder-modern">
                    Upload Logo
                  </div>
                )}
              </label>
            </div>

            {/* INPUT NAME */}
            <input
              className="business-input-modern"
              placeholder="Nama Business"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            {/* BUTTONS */}
            <div className="business-button-group-modern">
              <button
                type="button"
                className="btn-back-modern"
                onClick={() => navigate("/admin/businesses")}
              >
                Kembali
              </button>

              <button
                type="submit"
                className={`btn-create-modern ${
                  isValid && !loading ? "active" : ""
                }`}
                disabled={!isValid || loading}
              >
                {loading ? "Creating..." : "CREATE"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
}