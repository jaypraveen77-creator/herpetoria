import React, { useState } from "react";
import { Cloud, ShieldCheck, LockKeyhole, Mail, KeyRound, LoaderCircle } from "lucide-react";
import { signIn, signUp } from "./cloudSync.js";

export function CloudAccess({ onAuthenticated }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const submit = async event => {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      if (mode === "signup") {
        const result = await signUp(email, password);
        if (result.session) onAuthenticated(result.session);
        else setMessage("Account request received. Check your email to confirm the account, then return here to sign in.");
      } else onAuthenticated(await signIn(email, password));
    } catch (err) { setError(err instanceof Error ? err.message : "Authentication failed. Please try again."); }
    finally { setBusy(false); }
  };
  return <main className="cloud-access-page"><section className="cloud-access-card"><img src={`${import.meta.env.BASE_URL || "/"}images/herpetoria-logo.png`} alt="Herpetoria" className="cloud-access-logo"/><div className="cloud-access-kicker"><Cloud size={15}/> PRIVATE FIELD WORKSPACE</div><h1>{mode === "signin" ? "Welcome back" : "Create your account"}</h1><p className="cloud-access-intro">Sign in to access your research observations and projects across your devices.</p><div className="cloud-security-note"><ShieldCheck size={18}/><span>Your records are private to your account. Exact species locations are not published or shared publicly.</span></div><form onSubmit={submit} className="cloud-auth-form"><label className="field"><span>Email address</span><div className="cloud-input"><Mail size={16}/><input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></div></label><label className="field"><span>Password</span><div className="cloud-input"><KeyRound size={16}/><input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/></div></label>{error && <div className="cloud-auth-error" role="alert">{error}</div>}{message && <div className="cloud-auth-message" role="status">{message}</div>}<button className="button primary cloud-auth-submit" type="submit" disabled={busy}>{busy ? <LoaderCircle size={16} className="spin"/> : <LockKeyhole size={16}/>} {busy ? "Please wait…" : mode === "signin" ? "Sign in securely" : "Create private account"}</button></form><p className="cloud-auth-switch">{mode === "signin" ? "New to Herpetoria?" : "Already have an account?"} <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setMessage(""); }}>{mode === "signin" ? "Create account" : "Sign in"}</button></p><p className="cloud-access-foot">Cloud service powered by your configured Supabase project. Use only the Herpetoria website URL you trust.</p></section></main>;
}

export function CloudSetupRequired() {
  return <main className="cloud-access-page"><section className="cloud-access-card"><img src={`${import.meta.env.BASE_URL || "/"}images/herpetoria-logo.png`} alt="Herpetoria" className="cloud-access-logo"/><div className="cloud-access-kicker"><Cloud size={15}/> DEPLOYMENT CONFIGURATION</div><h1>Cloud setup required</h1><p className="cloud-access-intro">This hosted build is not configured with the private authentication and database service yet. Your research data has not been sent anywhere by this screen.</p><div className="cloud-security-note"><ShieldCheck size={18}/><span>Before using a hosted deployment, configure the public Supabase URL and anon key, apply the database security policies, and enable email confirmation.</span></div><p className="cloud-access-foot">See <strong>DEPLOYMENT_GUIDE.md</strong> and <strong>supabase/schema.sql</strong> in the project package. Never add a Supabase service-role key to frontend environment variables.</p></section></main>;
}
