import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import api from "../api/axios";
import DashboardLayout from "../layouts/DashboardLayout";
import "./EditBusiness.css";

export default function EditBusiness() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [originalName, setOriginalName] = useState("");
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState(null);
  const [originalPreview, setOriginalPreview] = useState(null);
  const [logoRemoved, setLogoRemoved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/businesses/admin")
      .then((res) => {
        const business = res.data.find((b) => b.id === id);
        if (!business) {
          Swal.fire("Error", "Business tidak ditemukan", "error");
          navigate("/admin/businesses");
          return;
        }

        setName(business.name || "");
        setOriginalName(business.name || "");

        if (business.logo_path) {
          const logoUrl = `http://localhost:3000/uploads/business/${business.logo_path}`;
          setPreview(logoUrl);
          setOriginalPreview(logoUrl);
        }
      })
      .catch(() => {
        Swal.fire("Error", "Gagal memuat data business", "error");
        navigate("/admin/businesses");
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLogo(file);
    setPreview(URL.createObjectURL(file));
    setLogoRemoved(false);
  };

  const handleRemoveLogo = () => {
    setLogo(null);
    setPreview(null);
    setLogoRemoved(true);
  };

  // Check if there are changes
  const hasChanges =
    name.trim() !== originalName ||
    logo !== null ||
    logoRemoved;

  const isValid = name.trim() !== "";

  const submit = async (e) => {
    e.preventDefault();
    if (!isValid || saving) return;

    const formData = new FormData();
    formData.append("name", name.trim());

    if (logo) {
      formData.append("logo", logo);
    }

    try {
      setSaving(true);
      await api.put(`/businesses/${id}`, formData);
      Swal.fire({
        title: "Berhasil!",
        text: "Business berhasil diperbarui",
        icon: "success",
        timer: 1500,
        showConfirmButton: false
      });
      setTimeout(() => navigate("/admin/businesses"), 1500);
    } catch (err) {
      Swal.fire("Gagal", err.response?.data?.message || "Gagal update business", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout breadcrumb="Daftar Business > Edit Business">
        <p>Memuat data...</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout breadcrumb="Daftar Business > Edit Business">
      <div className="edit-biz-wrapper">
        <div className="edit-biz-card">
          <form onSubmit={submit}>
            {/* LOGO CIRCLE */}
            <div className="edit-biz-logo-area">
              <div className="edit-biz-logo-circle">
                <label className="edit-biz-logo-label">
                  <input
                    type="file"
                    hidden
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleFile}
                  />
                  {preview ? (
                    <img src={preview} alt="logo" className="edit-biz-logo-img" />
                  ) : (
                    <div className="edit-biz-logo-placeholder">
                      <span>Upload Logo</span>
                    </div>
                  )}
                </label>

                {/* REMOVE BUTTON */}
                {preview && (
                  <button
                    type="button"
                    className="edit-biz-logo-remove"
                    onClick={handleRemoveLogo}
                    title="Hapus logo"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* NAME INPUT */}
            <div className="edit-biz-input-group">
              <input
                className="edit-biz-input"
                placeholder="Nama Business"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            {/* UPDATE BUTTON */}
            <button
              type="submit"
              className={`edit-biz-submit ${isValid && hasChanges && !saving ? "active" : ""}`}
              disabled={!isValid || !hasChanges || saving}
            >
              {saving ? "Saving..." : "Update"}
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
