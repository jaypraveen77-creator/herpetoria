import React, { useEffect, useState } from "react";
import { Cloud, ShieldCheck, LockKeyhole, Mail, KeyRound, LoaderCircle } from "lucide-react";
import { signIn, signUp, resetPassword, updatePassword } from "./cloudSync.js";

export function CloudAccess({ onAuthenticated, initialError = "", recoverySession = null, onRecoveryComplete = () => {} }) {
  const [mode, setMode] = useState(recoverySession ? "reset" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState(initialError || "");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (initialError) setError(initialError);
  }, [initialError]);

  useEffect(() => {
    if (recoverySession) {
      setMode("reset");
      setError("");
      setMessage("Email link verified. Choose a new password for your account.");
    }
  }, [recoverySession]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setTimeout(() => setCooldown(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const switchMode = nextMode => {
    setMode(nextMode);
    setError("");
    setMessage("");
    setPassword("");
    setConfirmPassword("");
  };

  const submit = async event => {
    event.preventDefault();
    if (busy || ((mode === "signup" || mode === "forgot") && cooldown > 0)) return;
    setError("");
    setMessage("");
    setBusy(true);
    try {
      if (mode === "signup") {
        const result = await signUp(email, password);
        if (result.session) onAuthenticated(result.session);
        else {
          setCooldown(60);
          setMessage("Account created! Check your email inbox (and spam folder) for the confirmation link, then return here to sign in.");
        }
      } else if (mode === "forgot") {
        await resetPassword(email);
        setCooldown(60);
        setMessage("Password reset link sent! Check your email inbox (and spam folder) to set a new password.");
      } else if (mode === "reset") {
        if (password.length < 8) throw new Error("Password must be at least 8 characters long.");
        if (password !== confirmPassword) throw new Error("Passwords do not match.");
        const updatedSession = await updatePassword(recoverySession, password);
        onRecoveryComplete(updatedSession);
      } else {
        onAuthenticated(await signIn(email, password));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const headings = {
    signin: "Welcome back",
    signup: "Create your account",
    forgot: "Reset your password",
    reset: "Set a new password",
  };
  const intros = {
    signin: "Sign in to access your research observations and projects across your devices.",
    signup: "Create a private account to sync your research observations and projects across your devices.",
    forgot: "Enter your account email and we will send a secure link to reset your password.",
    reset: "Choose a strong new password (at least 8 characters) to finish recovering your account.",
  };
  const submitLabel = () => {
    if (busy) return "Please wait…";
    if (mode === "signup") return cooldown > 0 ? `Email sent (${cooldown}s)` : "Create private account";
    if (mode === "forgot") return cooldown > 0 ? `Email sent (${cooldown}s)` : "Send reset link";
    if (mode === "reset") return "Save new password";
    return "Sign in securely";
  };

  return (
    <main className="cloud-access-page">
      <section className="cloud-access-card">
        <img src={`${import.meta.env.BASE_URL || "/"}images/herpetoria-logo.png`} alt="Herpetoria" className="cloud-access-logo" />
        <div className="cloud-access-kicker"><Cloud size={15} /> PRIVATE FIELD WORKSPACE</div>
        <h1>{headings[mode]}</h1>
        <p className="cloud-access-intro">{intros[mode]}</p>
        <div className="cloud-security-note">
          <ShieldCheck size={18} />
          <span>Your records are private to your account. Exact species locations are not published or shared publicly.</span>
        </div>
        <form onSubmit={submit} className="cloud-auth-form">
          {mode !== "reset" && (
            <label className="field">
              <span>Email address</span>
              <div className="cloud-input">
                <Mail size={16} />
                <input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
            </label>
          )}
          {mode !== "forgot" && (
            <label className="field">
              <span>{mode === "reset" ? "New password" : "Password"}</span>
              <div className="cloud-input">
                <KeyRound size={16} />
                <input
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  minLength={8}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                />
              </div>
            </label>
          )}
          {mode === "reset" && (
            <label className="field">
              <span>Confirm new password</span>
              <div className="cloud-input">
                <KeyRound size={16} />
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                />
              </div>
            </label>
          )}
          {error && <div className="cloud-auth-error" role="alert">{error}</div>}
          {message && <div className="cloud-auth-message" role="status">{message}</div>}
          <button className="button primary cloud-auth-submit" type="submit" disabled={busy || ((mode === "signup" || mode === "forgot") && cooldown > 0)}>
            {busy ? <LoaderCircle size={16} className="spin" /> : <LockKeyhole size={16} />} {submitLabel()}
          </button>
        </form>
        {mode === "signin" && (
          <p className="cloud-auth-switch">
            <button type="button" onClick={() => switchMode("forgot")}>Forgot password?</button>
          </p>
        )}
        {mode !== "reset" && (
          <p className="cloud-auth-switch">
            {mode === "signin" ? "New to Herpetoria?" : "Already have an account?"}{" "}
            <button type="button" onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}>
              {mode === "signin" ? "Create account" : "Sign in"}
            </button>
          </p>
        )}
        <p className="cloud-access-foot">Cloud service powered by your configured Supabase project. Use only the Herpetoria website URL you trust.</p>
      </section>
    </main>
  );
}

export function CloudSetupRequired() {
  return (
    <main className="cloud-access-page">
      <section className="cloud-access-card">
        <img src={`${import.meta.env.BASE_URL || "/"}images/herpetoria-logo.png`} alt="Herpetoria" className="cloud-access-logo" />
        <div className="cloud-access-kicker"><Cloud size={15} /> DEPLOYMENT CONFIGURATION</div>
        <h1>Cloud setup required</h1>
        <p className="cloud-access-intro">This hosted build is not configured with the private authentication and database service yet. Your research data has not been sent anywhere by this screen.</p>
        <div className="cloud-security-note">
          <ShieldCheck size={18} />
          <span>Before using a hosted deployment, configure the public Supabase URL and anon key, apply the database security policies, and enable email confirmation.</span>
        </div>
        <p className="cloud-access-foot">See <strong>DEPLOYMENT_GUIDE.md</strong> and <strong>supabase/schema.sql</strong> in the project package. Never add a Supabase service-role key to frontend environment variables.</p>
      </section>
    </main>
  );
}
