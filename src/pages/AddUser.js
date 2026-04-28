import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import useAuth from "../auth/useAuth";
import DashboardLayout from "../layouts/DashboardLayout";
import "./FormPage.css";

export default function AddUser() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = id && id !== "new";
  const { user: currentUser, refreshAvatar } = useAuth();

  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinesses, setSelectedBusinesses] = useState([]);
  const [avatar, setAvatar] = useState(null);        // File baru
  const [avatarPreview, setAvatarPreview] = useState(null); // Preview URL
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    role: ""
  });
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    api.get("/businesses/admin")
      .then((res) => setBusinesses(res.data || []))
      .catch(() => setBusinesses([]));
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/users/${id}`)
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

        // Load existing avatar
        if (res.data.avatar_path) {
          setAvatarPreview(
            `http://localhost:3000/uploads/avatars/${res.data.avatar_path}`
          );
        }
      })
      .catch(() => {
        alert("User tidak ditemukan");
        navigate("/admin/users");
      })
      .finally(() => setLoading(false));
  }, [id, isEdit, navigate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatar(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleAddBusiness = (bizId) => {
    if (bizId && !selectedBusinesses.includes(bizId)) {
      setSelectedBusinesses([...selectedBusinesses, bizId]);
    }
  };

  const handleRemoveBusiness = (bizId) => {
    setSelectedBusinesses(selectedBusinesses.filter((b) => b !== bizId));
  };

  const isFormValid = isEdit
    ? form.firstName && form.lastName && form.username && form.email && form.role && selectedBusinesses.length > 0
    : form.firstName && form.lastName && form.username && form.email && form.password && form.role && selectedBusinesses.length > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    // Gunakan FormData agar bisa kirim file
    const formData = new FormData();
    formData.append("firstName", form.firstName);
    formData.append("lastName", form.lastName);
    formData.append("username", form.username);
    formData.append("email", form.email);
    formData.append("role", form.role);
    formData.append("access", JSON.stringify(selectedBusinesses));

    if (!isEdit) {
      formData.append("password", form.password);
    }

    if (avatar) {
      formData.append("avatar", avatar);
    }

    try {
      if (isEdit) {
        await api.put(`/users/${id}`, formData);
        alert("User berhasil diperbarui");

        // Refresh header avatar if editing own profile
        if (currentUser && currentUser.id === id && avatar) {
          await refreshAvatar();
        }
      } else {
        await api.post("/users", formData);
        alert("User berhasil dibuat");
      }
      navigate("/admin/users");
    } catch (err) {
      alert(err.response?.data?.message || "Gagal menyimpan user");
    }
  };

  if (loading) {
    return (
      <DashboardLayout breadcrumb={isEdit ? "Edit User" : "Tambah User"}>
        <p>Loading...</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      breadcrumb={isEdit ? "Edit User" : "Tambah User"}
      subtitle={isEdit ? "Edit data anggota." : "Tambahkan Anggota Baru."}
    >
      <form className="form-card" onSubmit={handleSubmit}>
        {/* AVATAR UPLOAD */}
        <div className="avatar-upload-area">
          <label className="avatar-upload-circle">
            <input
              type="file"
              hidden
              accept="image/png,image/jpeg,image/jpg"
              onChange={handleAvatarChange}
            />
            {avatarPreview ? (
              <img src={avatarPreview} alt="avatar" className="avatar-preview-img" />
            ) : (
              <div className="avatar-placeholder">
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                  <circle cx="16" cy="13" r="5" stroke="#999" strokeWidth="1.5" fill="none"/>
                  <path d="M6 28c0-5.5 4.5-10 10-10s10 4.5 10 10" stroke="#999" strokeWidth="1.5" fill="none"/>
                </svg>
              </div>
            )}
            <div className="avatar-upload-icon">📷</div>
          </label>
          <p className="avatar-hint">Klik untuk upload foto profile</p>
        </div>

        {/* NAME ROW */}
        <div className="form-row">
          <div className="form-group">
            <label>Nama Depan</label>
            <input name="firstName" value={form.firstName} onChange={handleChange} placeholder="Nama Depan" />
          </div>
          <div className="form-group">
            <label>Nama Belakang</label>
            <input name="lastName" value={form.lastName} onChange={handleChange} placeholder="Nama Belakang" />
          </div>
        </div>

        <div className="form-group">
          <label>Username</label>
          <input name="username" value={form.username} onChange={handleChange} placeholder="Username" />
        </div>

        <div className="form-group">
          <label>Email</label>
          <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email" />
        </div>

        {!isEdit && (
          <div className="form-group">
            <label>Password</label>
            <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Password" />
          </div>
        )}

        <div className="form-group">
          <label>Role</label>
          <select name="role" value={form.role} onChange={handleChange}>
            <option value="">Pilih Role</option>
            <option value="superuser">Superuser</option>
            <option value="admin">Admin</option>
            <option value="finance">Finance</option>
            <option value="warehouse">Warehouse</option>
            <option value="user">User</option>
          </select>
        </div>

        <div className="form-group">
          <label>Akses ke data (usaha)</label>

          {selectedBusinesses.length > 0 && (
            <div className="chip-list">
              {selectedBusinesses.map((bid) => {
                const b = businesses.find((x) => x.id === bid);
                if (!b) return null;
                return (
                  <span key={bid} className="form-chip">
                    {b.name}
                    <button type="button" onClick={() => handleRemoveBusiness(bid)}>×</button>
                  </span>
                );
              })}
            </div>
          )}

          <select value="" onChange={(e) => handleAddBusiness(e.target.value)}>
            <option value="">Pilih Usaha</option>
            {businesses
              .filter((b) => b.is_active === 1 && !selectedBusinesses.includes(b.id))
              .map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
          </select>
        </div>

        <button
          type="submit"
          className={`form-submit-btn ${isFormValid ? "active" : ""}`}
          disabled={!isFormValid}
        >
          {isEdit ? "Perbarui" : "Buat"}
        </button>
      </form>
    </DashboardLayout>
  );
}