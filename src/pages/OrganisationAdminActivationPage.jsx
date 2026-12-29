import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../services/api.js";

export default function InstructorActivationPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const inputStyle = {
    width: "100%",
    padding: "12px",
    border: "1px solid #d8cbd4",
    borderRadius: "8px",
    fontSize: "14px",
    boxSizing: "border-box",
    background: "#fff",
  };

  const labelStyle = {
    display: "block",
    marginBottom: "7px",
    color: "#493347",
    fontWeight: 600,
    fontSize: "14px",
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await apiRequest("/auth/activate-organisation-admin", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
    } catch (requestError) {
      setError(requestError.message || "Unable to activate your account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f7f1ec",
        padding: "45px 20px",
        fontFamily: "Inter, sans-serif",
      }}
    >
      <div style={{ maxWidth: "560px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <h1 style={{ color: "#493347", fontSize: "32px" }}>
            Activate your organisation admin account
          </h1>
          <p style={{ color: "#705b6d", lineHeight: 1.7 }}>
            Set a password to finish activating your NEXORA organisation admin account.
          </p>
        </div>

        <div
          style={{
            background: "#fff",
            padding: "30px",
            borderRadius: "16px",
            boxShadow: "0 8px 30px rgba(73,51,71,0.08)",
          }}
        >
          {!token ? (
            <p style={{ color: "#b42318" }}>
              This activation link is missing its token. Please use the link
              from your activation email.
            </p>
          ) : done ? (
            <div role="status">
              <h2 style={{ color: "#493347" }}>Account activated</h2>
              <p style={{ color: "#705b6d", lineHeight: 1.7 }}>
                Your password has been set and your organisation admin account is now
                active. You can log in with your email address.
              </p>
              <Link className="button" to="/login">
                Go to login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: "18px" }}>
                <label style={labelStyle} htmlFor="activate-password">
                  New password
                </label>
                <input
                  id="activate-password"
                  style={inputStyle}
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              <div style={{ marginBottom: "18px" }}>
                <label style={labelStyle} htmlFor="activate-confirm">
                  Confirm password
                </label>
                <input
                  id="activate-confirm"
                  style={inputStyle}
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </div>

              {error && (
                <p role="alert" style={{ color: "#b42318" }}>
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "14px",
                  border: "none",
                  borderRadius: "8px",
                  background: "#705b6d",
                  color: "#fff",
                  fontSize: "15px",
                  fontWeight: 600,
                  cursor: loading ? "wait" : "pointer",
                }}
              >
                {loading ? "Activating..." : "Activate account"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
