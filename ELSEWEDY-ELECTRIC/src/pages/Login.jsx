import HomeAtmosphere from "../components/HomeAtmosphere";
import AuthTransformerVisual from "../components/AuthTransformerVisual";
import AuthBrand from "../components/AuthBrand";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PasswordInput from "../components/PasswordInput";
import { loginApi } from "../services/api";
import { saveAuthSession } from "../services/auth";
import "../components/AuthLayout.css";
import "./Login.css";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


function validateLogin(values) {
  const errors = {};

  if (!values.email.trim()) {
    errors.email = "Work email is required.";
  } else if (!emailPattern.test(values.email.trim())) {
    errors.email = "Enter a valid work email address.";
  }

  if (!values.password) {
    errors.password = "Password is required.";
  }

  return errors;
}


function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: "", password: "", remember: false });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const updateField = (name, value) => {
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);
    if (submitError) setSubmitError("");

    if (errors[name]) {
      const nextError = validateLogin(nextValues)[name];
      setErrors((current) => {
        const updated = { ...current };
        if (nextError) updated[name] = nextError;
        else delete updated[name];
        return updated;
      });
    }
  };

  const handleBlur = (name) => {
    const error = validateLogin(values)[name];
    setErrors((current) => {
      const updated = { ...current };
      if (error) updated[name] = error;
      else delete updated[name];
      return updated;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);
    setSubmitError("");

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await loginApi({
        email: values.email,
        password: values.password,
        remember: values.remember,
      });
      saveAuthSession({
        access_token: response.access_token,
        user: response.user,
        remember: values.remember,
      });
      const defaultRoute =
        response.user?.role === "engineer" ? "/engineer/requests" : "/user-dashboard";
      const redirectTo = location.state?.from || defaultRoute;
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setSubmitError(err.message || "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <HomeAtmosphere />
      <section className="login-visual-panel" aria-labelledby="login-visual-title">
        <AuthBrand />

        <div className="login-visual-content">
          <h1 id="login-visual-title">
            Welcome back to smarter engineering.
          </h1>
          <p className="login-visual-description">
            Sign in to manage transformer requirements, engineering workflows,
            bills of materials, and supplier intelligence — all in one place.
          </p>

          <AuthTransformerVisual variant="oil" />
        </div>
      </section>

      <section className="auth-form-panel login-form-panel" aria-label="Sign in">
        <div className="auth-form-container">
          <p className="auth-eyebrow">Welcome back</p>
          <h2 id="login-title" className="auth-form-title">
            Sign in to SWEDEC AI
          </h2>
          <p className="auth-description">
            Sign in to access your SWEDEC AI workspace.
          </p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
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
                  marginBottom: "4px",
                }}
              >
                {submitError}
              </div>
            )}

            <div className={`auth-field${errors.email ? " has-error" : ""}`}>
              <label htmlFor="login-email">Work email</label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                value={values.email}
                onChange={(event) => updateField("email", event.target.value)}
                onBlur={() => handleBlur("email")}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "login-email-error" : undefined}
                required
              />
              {errors.email && (
                <span id="login-email-error" className="auth-field-error" role="alert">
                  {errors.email}
                </span>
              )}
            </div>

            <PasswordInput
              label="Password"
              name="password"
              value={values.password}
              onChange={(event) => updateField("password", event.target.value)}
              onBlur={() => handleBlur("password")}
              error={errors.password}
              autoComplete="current-password"
              placeholder="Enter your password"
            />

            <div className="auth-options">
              <label className="auth-checkbox">
                <input
                  type="checkbox"
                  checked={values.remember}
                  onChange={(event) => updateField("remember", event.target.checked)}
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="auth-text-link">
                Forgot password?
              </Link>
            </div>

            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"} <span aria-hidden="true">→</span>
            </button>
          </form>

          <p className="auth-switch">
            Don&apos;t have an account? <Link to="/user-signup">Sign up</Link>
          </p>
          <Link to="/home" className="auth-back-link">
            ← Back to home
          </Link>
        </div>
      </section>
    </main>
  );
}

export default Login;
