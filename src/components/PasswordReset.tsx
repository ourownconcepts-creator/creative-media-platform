import { useState } from "react";
import type { FormEvent } from "react";
import { authClient } from "../lib/auth-client";

type Props = { onBackToHome: () => void };

export default function PasswordReset({ onBackToHome }: Props) {
  const token = new URLSearchParams(window.location.search).get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("This reset link is missing its token. Request a new password reset link.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) throw new Error(result.error.message || "Could not reset your password.");
      setSuccess(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Request a new reset link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-dialog auth-page-dialog">
        <div className="auth-kicker">CREATIVE MEDIA ACCOUNT</div>
        <h2>{success ? "Password updated" : "Choose a new password"}</h2>
        <p>{success ? "Your password has been changed. You can now sign in with the new password." : "Use a strong password you have not used on another site."}</p>
        {!success && (
          <form onSubmit={submit}>
            <label>
              New password
              <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} maxLength={128} required />
            </label>
            <label>
              Confirm new password
              <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} maxLength={128} required />
            </label>
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? "Updating..." : "Update password"}</button>
          </form>
        )}
        {success && <button className="button button-primary auth-submit" onClick={onBackToHome}>Return to Creative Media</button>}
      </section>
    </main>
  );
}
