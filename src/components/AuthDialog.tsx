import { useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import { authClient } from "../lib/auth-client";

type AuthMode = "sign-in" | "sign-up" | "forgot-password";

type Props = {
  mode: AuthMode;
  onClose: () => void;
  onModeChange: (mode: AuthMode) => void;
};

export default function AuthDialog({ mode, onClose, onModeChange }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (mode === "forgot-password") {
        const result = await authClient.requestPasswordReset({
          email: email.trim(),
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (result.error) throw new Error(result.error.message || "Could not request a password reset.");
        setMessage("If an account exists for that email, a password reset link will be sent.");
      } else if (mode === "sign-up") {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
          callbackURL: window.location.origin,
        });
        if (result.error) throw new Error(result.error.message || "Could not create your account.");
        setMessage("Account created. Check your inbox for the verification link before signing in.");
      } else {
        const result = await authClient.signIn.email({
          email: email.trim(),
          password,
          callbackURL: window.location.origin,
        });
        if (result.error) throw new Error(result.error.message || "Could not sign you in.");
        onClose();
        window.location.reload();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="auth-close" onClick={onClose} aria-label="Close authentication dialog"><X size={19} /></button>
        <div className="auth-kicker">CREATIVE MEDIA ACCOUNT</div>
        <h2 id="auth-title">{mode === "sign-up" ? "Create your account" : mode === "forgot-password" ? "Reset your password" : "Welcome back"}</h2>
        <p>{mode === "sign-up" ? "Join the community and give your work a place to be found." : mode === "forgot-password" ? "Enter your account email and we will send a secure reset link if it is registered." : "Sign in to continue to your creative space."}</p>
        <form onSubmit={submit}>
          {mode === "sign-up" && (
            <label>
              Your name
              <input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} />
            </label>
          )}
          <label>
            Email address
            <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          {mode !== "forgot-password" && (
            <label>
              Password
              <input type="password" autoComplete={mode === "sign-up" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={128} />
            </label>
          )}
          {error && <div className="auth-error" role="alert">{error}</div>}
          {message && <div className="auth-success" role="status">{message}</div>}
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>
            {busy ? "Please wait..." : mode === "sign-up" ? "Create account" : mode === "forgot-password" ? "Send reset link" : "Sign in"}
          </button>
        </form>
        {mode === "sign-in" && (
          <button className="auth-forgot" onClick={() => { setError(""); setMessage(""); onModeChange("forgot-password"); }}>
            Forgot your password?
          </button>
        )}
        <div className="auth-switch">
          {mode === "sign-up" ? "Already have an account?" : mode === "forgot-password" ? "Remembered your password?" : "New to Creative Media?"}
          <button onClick={() => { setError(""); setMessage(""); onModeChange(mode === "sign-up" || mode === "forgot-password" ? "sign-in" : "sign-up"); }}>
            {mode === "sign-up" || mode === "forgot-password" ? "Sign in" : "Join free"}
          </button>
        </div>
      </section>
    </div>
  );
}
