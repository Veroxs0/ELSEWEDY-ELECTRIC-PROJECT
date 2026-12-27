import HomeAtmosphere from "../components/HomeAtmosphere";
import AuthTransformerVisual from "../components/AuthTransformerVisual";
import AuthBrand from "../components/AuthBrand";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PasswordInput from "../components/PasswordInput";
import SuccessModal from "../components/SuccessModal";
import { registerUserApi } from "../services/api";
import { saveAuthSession } from "../services/auth";
import "./Login.css";
import "./UserSignup.css";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const initialValues = {
  name: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  terms: false,
};


function getEmailError(value) {
  if (!value.trim()) return "Email is required.";
  if (!emailPattern.test(value.trim())) return "Enter a valid email address.";
  return "";
}

function getPhoneError(value) {
  if (!value.trim()) return "Phone number is required.";
  const digits = value.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    return "Enter a valid phone number.";
  }
  return "";
}

function getPasswordError(value) {
  if (!value) return "Password is required.";
  if (value.length < 8) return "Use at least 8 characters.";
  if (!/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/\d/.test(value)) {
    return "Include uppercase, lowercase, and a number.";
  }
  return "";
}

function validateSignup(values) {
  const errors = {};

  if (values.name.trim().length < 2) errors.name = "Enter your full name.";
  errors.email = getEmailError(values.email);
  errors.phone = getPhoneError(values.phone);
  errors.password = getPasswordError(values.password);

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (!values.terms) {
    errors.terms = "You must accept the Terms of Service and Privacy Policy.";
  }

  return Object.fromEntries(Object.entries(errors).filter(([, error]) => error));
}

function UserSignup() {
  const navigate = useNavigate();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const updateField = (name, value) => {
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);
    if (submitError) setSubmitError("");

    const fieldsToValidate =
      name === "password" ? ["password", "confirmPassword"] : [name];
    const hasVisibleError = fieldsToValidate.some((field) => errors[field]);

    if (hasVisibleError) {
      const validation = validateSignup(nextValues);
      setErrors((current) => {
        const updated = { ...current };
        fieldsToValidate.forEach((field) => {
          if (validation[field]) updated[field] = validation[field];
          else delete updated[field];
        });
        return updated;
      });
    }
  };

  const handleBlur = (name) => {
    const error = validateSignup(values)[name];
    setErrors((current) => {
      const updated = { ...current };
      if (error) updated[name] = error;
      else delete updated[name];
      return updated;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateSignup(values);
    setErrors(nextErrors);
    setSubmitError("");

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await registerUserApi({
        full_name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
        accept_terms: values.terms,
      });
      saveAuthSession({
        access_token: response.access_token,
        user: response.user,
        remember: false,
      });
      setModalOpen(true);
    } catch (err) {
      setSubmitError(err.message || "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDashboardConfirmation = () => {
    setModalOpen(false);
    navigate("/user-dashboard", { replace: true });
  };

  return (
    <main className="login-page user-signup-page">
      <HomeAtmosphere />
      <section className="login-visual-panel" aria-labelledby="user-visual-title">
        <AuthBrand />

        <div className="login-visual-content">
          <h1 id="user-visual-title">
            Build Your Smarter Engineering Workspace.
          </h1>
          <p className="login-visual-description">
            Bring your engineering, procurement, and transformer manufacturing
            workflows together in one intelligent platform.
          </p>

          <AuthTransformerVisual variant="distribution" />
        </div>
      </section>

      <section
        className="auth-form-panel login-form-panel user-form-panel"
        aria-label="User registration"
      >
        <div className="auth-form-container user-form-card">
          <p className="user-eyebrow">Get started</p>
          <h2 id="user-signup-title" className="user-form-title">
            Create your account
          </h2>
          <p className="user-form-description">
            Set up your account to access the engineering workspace.
          </p>

          <form className="user-form" onSubmit={handleSubmit} noValidate>
            {submitError && (
              <div
                role="alert"
                style={{
                  padding: "10px 12px",
                  borderRadius: "6px",
                  border: "1px solid #fecaca",
                  background: "#fef2f2",
                  color: "#b91c1c",
                  fontSize: "12px",
                }}
              >
                {submitError}
              </div>
            )}

            <div className={`auth-field user-field-full${errors.name ? " has-error" : ""}`}>
              <label htmlFor="user-name">Full name</label>
              <input
                id="user-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Enter your name"
                value={values.name}
                onChange={(event) => updateField("name", event.target.value)}
                onBlur={() => handleBlur("name")}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "user-name-error" : undefined}
                required
              />
              {errors.name && (
                <span id="user-name-error" className="auth-field-error" role="alert">
                  {errors.name}
                </span>
              )}
            </div>

            <div className="user-field-grid">
              <div className={`auth-field${errors.email ? " has-error" : ""}`}>
                <label htmlFor="user-email">Email address</label>
                <input
                  id="user-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={values.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  onBlur={() => handleBlur("email")}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "user-email-error" : undefined}
                  required
                />
                {errors.email && (
                  <span id="user-email-error" className="auth-field-error" role="alert">
                    {errors.email}
                  </span>
                )}
              </div>

              <div className={`auth-field${errors.phone ? " has-error" : ""}`}>
                <label htmlFor="user-phone">Phone number</label>
                <input
                  id="user-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="Enter your phone number"
                  value={values.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  onBlur={() => handleBlur("phone")}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? "user-phone-error" : undefined}
                  required
                />
                {errors.phone && (
                  <span id="user-phone-error" className="auth-field-error" role="alert">
                    {errors.phone}
                  </span>
                )}
              </div>
            </div>

            <div className="user-field-grid">
              <PasswordInput
                label="Password"
                name="password"
                value={values.password}
                onChange={(event) => updateField("password", event.target.value)}
                onBlur={() => handleBlur("password")}
                error={errors.password}
                placeholder="Create a strong password"
              />
              <PasswordInput
                label="Confirm password"
                name="confirmPassword"
                value={values.confirmPassword}
                onChange={(event) => updateField("confirmPassword", event.target.value)}
                onBlur={() => handleBlur("confirmPassword")}
                error={errors.confirmPassword}
                placeholder="Re-enter your password"
              />
            </div>

            <div className="user-terms-wrapper">
              <label className="user-terms">
                <input
                  type="checkbox"
                  checked={values.terms}
                  onChange={(event) => updateField("terms", event.target.checked)}
                  aria-invalid={Boolean(errors.terms)}
                  aria-describedby={errors.terms ? "user-terms-error" : undefined}
                  required
                />
                <span>
                  I agree to the <span className="user-legal-link">Terms of Service</span>{" "}
                  and <span className="user-legal-link">Privacy Policy</span>.
                </span>
              </label>
              {errors.terms && (
                <span id="user-terms-error" className="auth-field-error" role="alert">
                  {errors.terms}
                </span>
              )}
            </div>

            <button type="submit" className="auth-submit user-submit" disabled={submitting}>
              {submitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="user-signin-link">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>

      <SuccessModal
        open={modalOpen}
        title="Account Created Successfully!"
        message="Your account has been saved to the database and you are now signed in. Click Got It to enter your workspace."
        onClose={() => setModalOpen(false)}
        onConfirm={handleDashboardConfirmation}
      />
    </main>
  );
}

export default UserSignup;
