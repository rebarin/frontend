import { useState } from "react";
import { useTranslation } from "react-i18next";
import useAuth from "../auth/useAuth";
import api from "../api/axios";
import loginImage from "../assets/login-illustration.png";
import "./Login.css";

export default function Login() {
  const { login } = useAuth();
  const { t, i18n } = useTranslation();

  const [form, setForm] = useState({
    identity: "",
    password: ""
  });

  const [remember, setRemember] = useState(
    localStorage.getItem("rememberMe") === "true"
  );

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState("");
  const [shake, setShake] = useState(false);

  /* =========================
     FORGOT PASSWORD STATE
  ========================= */
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");

  const validate = (name, value) => {
    if (!value) return t(`validation.${name}`);
    return "";
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 400);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({
      ...prev,
      [name]: validate(name, value)
    }));
    setApiError("");
  };

  /* =========================
     LOGIN SUBMIT
  ========================= */
  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {
      identity: validate("identity", form.identity),
      password: validate("password", form.password)
    };

    setErrors(newErrors);

    if (Object.values(newErrors).some(Boolean)) {
      triggerShake();
      return;
    }

    try {
      const user = await login(
        form.identity,
        form.password,
        remember
      );

      if (user.role === "superuser") {
        window.location.href = "/admin";
      } else {
        window.location.href = "/manage";
      }
    } catch (err) {
      setApiError(
        err.response?.data?.message ||
          "Email / Password salah"
      );
      triggerShake();
    }
  };

  /* =========================
     FORGOT PASSWORD SUBMIT
  ========================= */
  const handleForgotSubmit = async () => {
    if (!forgotEmail) {
      setForgotError("Email wajib diisi");
      return;
    }

    try {
      const res = await api.post(
        "/auth/forgot-password",
        { email: forgotEmail }
      );

      setForgotError("");
      setForgotSuccess(res.data.message);

    } catch (err) {
      setForgotSuccess("");
      setForgotError(
        err.response?.data?.message ||
          "Terjadi kesalahan"
      );
    }
  };

  return (
    <div className="login-wrapper">
      {/* LEFT IMAGE */}
      <div className="login-left">
        <img src={loginImage} alt="Login Illustration" />
      </div>

      {/* RIGHT FORM */}
      <div className="login-right">
        <div className={`login-card ${shake ? "shake" : ""}`}>
          {/* Language */}
          <div className="language">
            <select
              value={i18n.language}
              onChange={(e) => {
                i18n.changeLanguage(e.target.value);
                localStorage.setItem("lang", e.target.value);
              }}
            >
              <option value="id">ID Bahasa</option>
              <option value="en">EN Language</option>
            </select>
          </div>

          <h1>{t("title")}</h1>
          <p className="subtitle">{t("subtitle")}</p>

          {apiError && (
            <div className="api-error">
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* IDENTITY */}
            <div className="field">
              <label>{t("identity")}</label>
              <input
                name="identity"
                value={form.identity}
                onChange={handleChange}
              />
              {errors.identity && (
                <span className="error">
                  {errors.identity}
                </span>
              )}
            </div>

            {/* PASSWORD */}
            <div className="field">
              <label>{t("password")}</label>
              <div className="password-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className="toggle"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
              {errors.password && (
                <span className="error">
                  {errors.password}
                </span>
              )}
            </div>

            {/* REMEMBER ME */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 16
              }}
            >
              <input
                type="checkbox"
                id="remember"
                checked={remember}
                onChange={(e) =>
                  setRemember(e.target.checked)
                }
              />
              <label htmlFor="remember">
                Remember me
              </label>
            </div>

            {/* FORGOT LINK */}
            <div className="forgot">
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setShowForgot(true);
                }}
              >
                {t("forgot")}
              </a>
            </div>

            <button className="login-btn">
              {t("login")}
            </button>
          </form>
        </div>
      </div>

      {/* =========================
         MODAL FORGOT PASSWORD
      ========================= */}
      {showForgot && (
  <div className="forgot-overlay">
    <div className={`forgot-modal ${forgotError ? "shake" : ""}`}>
      <button
        className="forgot-close"
        onClick={() => {
          setShowForgot(false);
          setForgotError("");
          setForgotSuccess("");
          setForgotEmail("");
        }}
      >
        ✕
      </button>

      <h2>LUPA PASSWORD</h2>
      <p>
        Masukkan email anda untuk melakukan reset password.
      </p>

      <input
 className={forgotError ? "input-error" : ""}
  placeholder="Email"
  value={forgotEmail}
  onChange={(e) => {
    setForgotEmail(e.target.value);

    // 🔥 HILANGKAN ERROR SAAT MULAI MENGETIK
    if (forgotError) {
      setForgotError("");
    }
  }}
      />

      {forgotError && (
        <p className="forgot-error-message">
          {forgotError}
        </p>
      )}

      {forgotSuccess && (
        <p className="forgot-success">
          {forgotSuccess}
        </p>
      )}

      <button
        className="forgot-submit"
        onClick={handleForgotSubmit}
      >
        Kirim
      </button>
    </div>
  </div>
      )}
    </div>
  );
}
