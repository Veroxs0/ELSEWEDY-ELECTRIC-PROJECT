import HomeAtmosphere from "../components/HomeAtmosphere";
import AuthTransformerVisual from "../components/AuthTransformerVisual";
import AuthBrand from "../components/AuthBrand";
import { useState } from "react";
import { Link } from "react-router-dom";
import { LockIcon } from "../components/AuthIcons";
import SuccessModal from "../components/SuccessModal";
import { forgotPasswordApi } from "../services/api";
import "./Login.css";
import "./ForgotPassword.css";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


function validateEmail(email) {
  if (!email.trim()) return "Work email is required.";
  if (!emailPattern.test(email.trim())) {
    return "Enter a valid work email address.";
  }
  return "";
}


function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalMessage, setModalMessage] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextError = validateEmail(email);
    setError(nextError);

    if (nextError) return;

    setSubmitting(true);
    try {
      const response = await forgotPasswordApi(email);
      setModalMessage(response.message);
      setModalOpen(true);
    } catch (err) {
      setError(err.message || "Unable to process password recovery.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page forgot-password-page">
      <HomeAtmosphere />
      <section className="login-visual-panel" aria-labelledby="forgot-visual-title">
        <AuthBrand />

        <div className="login-visual-content">
          <h1 id="forgot-visual-title">
            Secure Access to Your Workspace.
          </h1>
          <p className="login-visual-description">
            Recover access to your engineering workspace to continue managing
            your transformer projects.
          </p>

          <AuthTransformerVisual variant="dry" />
        </div>
      </section>

      <section
        className="auth-form-panel login-form-panel forgot-form-panel"
        aria-label="Password recovery"
      >
        <div className="auth-form-container forgot-form-card">
          <span className="forgot-lock" aria-hidden="true">
            <LockIcon />
          </span>
          <p className="forgot-eyebrow">Account recovery</p>
          <h2 id="forgot-password-title" className="forgot-title">
            Forgot your password?
          </h2>
          <p className="forgot-description">
            Enter your work email address to request a password reset.
          </p>

          <form className="forgot-form" onSubmit={handleSubmit} noValidate>
            <div className={`forgot-field${error ? " has-error" : ""}`}>
              <label htmlFor="forgot-email">Work email</label>
              <div className="forgot-input-wrapper">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
                  <path
                    d="m4 7 8 6 8-6"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) setError(validateEmail(event.target.value));
                  }}
                  onBlur={() => setError(validateEmail(email))}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "forgot-email-error" : undefined}
                  required
                />
              </div>
              {error && (
                <span id="forgot-email-error" className="forgot-error" role="alert">
                  {error}
                </span>
              )}
            </div>

            <button type="submit" className="forgot-submit" disabled={submitting}>
              {submitting ? "Sending..." : "Send reset link"}
            </button>
          </form>

          <Link to="/login" className="forgot-back-link">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M19 12H5m6-6-6 6 6 6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Back to sign in
          </Link>
        </div>
      </section>

      <SuccessModal
        open={modalOpen}
        title="Recovery request submitted"
        message={modalMessage}
        onClose={() => setModalOpen(false)}
      />
    </main>
  );
}

export default ForgotPassword;
