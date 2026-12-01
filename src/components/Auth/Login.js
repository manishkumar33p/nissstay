import React, { useEffect, useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { Building2, ShieldCheck, Users, UserRound, LockKeyhole, Mail } from "lucide-react";
import { auth } from "../../firebase";
import "./Login.css";

export default function Login({ onLogin, initialError = "" }) {
  const [tab, setTab] = useState("superadmin");
  const [email, setEmail] = useState("manishkumar33p@gmail.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => { if (initialError) setError(initialError); }, [initialError]);
  const choose = (value) => { setTab(value); setError(""); setNotice(""); setEmail(value === "superadmin" ? "manishkumar33p@gmail.com" : ""); setPassword(""); };
  const submit = async (e) => { e.preventDefault(); setBusy(true); setError(""); setNotice(""); const result = await onLogin(email, password, tab); if (!result.ok) setError(result.message); setBusy(false); };
  const reset = async () => { if (!email.trim()) { setError("पहले अपना registered email भरें।"); return; } setBusy(true); setError(""); setNotice(""); try { await sendPasswordResetEmail(auth, email.trim().toLowerCase()); setNotice("Password reset link आपके registered email पर भेज दिया गया है। Inbox और Spam folder चेक करें।"); } catch (e) { setError(e.code === "auth/user-not-found" ? "इस email का Firebase account नहीं मिला।" : e.message.replace("Firebase: ", "")); } setBusy(false); };
  return <div className="sn-login-page"><div className="sn-login-card"><div className="sn-login-brand"><div className="sn-login-logo"><Building2 size={27} /></div><div><h1>StayNest</h1><p>HOTEL & PG MANAGEMENT CRM</p></div></div><h2>Welcome back</h2><p className="sn-login-sub">Choose your account type to continue.</p><div className="sn-login-tabs"><button type="button" className={tab === "superadmin" ? "active" : ""} onClick={() => choose("superadmin")}><ShieldCheck size={16} /> Super Admin</button><button type="button" className={tab === "owner" ? "active" : ""} onClick={() => choose("owner")}><Building2 size={16} /> Owner</button><button type="button" className={tab === "employee" ? "active" : ""} onClick={() => choose("employee")}><Users size={16} /> Employee</button></div><form onSubmit={submit}><label>Registered Email Address</label><div className="sn-login-input"><Mail size={17} /><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter registered email" required /></div><label>Password</label><div className="sn-login-input"><LockKeyhole size={17} /><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" required /></div>{error && <div className="sn-login-error">{error}</div>}{notice && <div className="sn-login-success">{notice}</div>}<button className="sn-login-submit" disabled={busy}>{busy ? "Please wait…" : "Login to StayNest"}</button></form><button type="button" className="sn-forgot-password" onClick={reset} disabled={busy}>Forgot Password? Send reset link</button><small className="sn-login-foot">Secure login powered by Firebase Authentication</small></div></div>;
}
