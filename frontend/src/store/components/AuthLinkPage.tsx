import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

export default function AuthLinkPage() {
  const navigate = useNavigate();
  const pathname = window.location.pathname;
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const isReset = pathname === "/reset-password";
  const [message, setMessage] = useState(isReset ? "" : "Verifying email...");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isReset) return;
    api
      .verifyEmail(token)
      .then(() => setMessage("Email verified successfully."))
      .catch((requestError) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to verify email",
        ),
      );
  }, [isReset, token]);

  const resetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");

    try {
      await api.resetPassword(token, password);
      setMessage("Password reset successfully.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to reset password",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-link-page">
      <section>
        <p className="auth-link-brand">ALTASH</p>
        <h1>{isReset ? "Reset password" : "Email verification"}</h1>
        {error && <p className="auth-error">{error}</p>}
        <p className="auth-link-message">{message}</p>
        {isReset && !message && (
          <form onSubmit={resetPassword}>
            <label>
              New password
              <input name="password" type="password" minLength={8} required />
            </label>
            <button
              type="submit"
              className="yellow-button"
              disabled={submitting}
            >
              {submitting ? "Resetting..." : "Reset password"}
            </button>
          </form>
        )}
        <button
          type="button"
          className="auth-link-back"
          onClick={() => navigate("/")}
        >
          Back to store
        </button>
      </section>
    </main>
  );
}
