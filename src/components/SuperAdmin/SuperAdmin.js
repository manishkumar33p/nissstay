import React, { useState } from "react";
import { Plus, Building2, Users, KeyRound, Power, ShieldCheck, LogOut, Mail } from "lucide-react";
import "./SuperAdmin.css";

export default function SuperAdmin({ accounts, onCreateOwner, onToggle, onLogout }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ businessType: "Hotel", businessName: "", ownerName: "", phone: "", email: "" });
  const [created, setCreated] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      if (accounts.some((a) => a.email?.toLowerCase() === form.email.trim().toLowerCase())) throw new Error("इस email से पहले ही owner account बना हुआ है।");
      const result = await onCreateOwner(form);
      setCreated({ ...result, ...form });
      setForm({ businessType: "Hotel", businessName: "", ownerName: "", phone: "", email: "" });
      setOpen(false);
    } catch (e2) { setError(e2.message || "Owner account नहीं बन पाया।"); }
    setBusy(false);
  };
  const toggle = async (id) => { try { await onToggle(id); } catch (e) { setError(e.message || "Status update नहीं हुआ।"); } };
  return <div className="sa-page"><header className="sa-header"><div><div className="sa-eyebrow"><ShieldCheck size={15} /> NISS TECHNOLOGY · MASTER CONTROL</div><h1>Super Admin Portal</h1><p>Create and manage independent Hotel & PG owner accounts.</p></div><button className="sa-logout" onClick={onLogout}><LogOut size={16} /> Logout</button></header>
    <div className="sa-stats"><div><Building2 /><span>Total Owner Accounts</span><b>{accounts.length}</b></div><div><Users /><span>Active Accounts</span><b>{accounts.filter((a) => a.status === "Active").length}</b></div><div><KeyRound /><span>Account Types</span><b>Hotel / PG</b></div></div>
    <div className="sa-section-head"><div><h2>Client / Owner Accounts</h2><p>Each owner gets a separate login and separate business data.</p></div><button className="sa-primary" onClick={() => { setOpen(true); setCreated(null); setError(""); }}><Plus size={17} /> Create Owner Account</button></div>
    {error && <p className="sa-error">{error}</p>}
    {created && <div className="sa-credentials"><div><b><Mail size={17} /> Owner account created</b><p>{created.resetEmailSent ? "Password setup/reset link owner के registered email पर भेज दिया गया है।" : "Account बन गया है, लेकिन reset email नहीं भेजा जा सका। Owner login screen पर Forgot Password इस्तेमाल कर सकता है।"} Owner अपना email खोलकर password set करेगा।</p><div className="sa-credential-grid"><span>Business <strong>{created.businessName}</strong></span><span>Owner <strong>{created.ownerName}</strong></span><span>Login Email <strong>{created.email}</strong></span><span>Login ID <strong>{created.loginId || "Created"}</strong></span></div></div></div>}
    <div className="sa-table-card"><div className="sa-table-wrap"><table><thead><tr><th>Business / Owner</th><th>Type</th><th>Email</th><th>Phone</th><th>Created</th><th>Status</th><th>Action</th></tr></thead><tbody>{accounts.map((a) => <tr key={a.id}><td><b>{a.businessName}</b><small>{a.ownerName}</small></td><td>{a.businessType}</td><td>{a.email || "—"}</td><td>{a.phone || "—"}</td><td>{a.createdAt ? new Date(a.createdAt).toLocaleDateString("en-IN") : "—"}</td><td><span className={`sa-status ${(a.status || "Active").toLowerCase()}`}>{a.status || "Active"}</span></td><td><button className="sa-action" onClick={() => toggle(a.id)}><Power size={15} />{a.status === "Active" ? "Deactivate" : "Activate"}</button></td></tr>)}</tbody></table>{!accounts.length && <div className="sa-empty"><Building2 size={28} /><b>No owner accounts yet</b><span>Create your first hotel or PG owner account.</span></div>}</div></div>
    {open && <div className="sa-modal-backdrop"><div className="sa-modal"><div className="sa-modal-head"><div><h2>Create New Owner</h2><p>Owner को registered email पर password setup link मिलेगा।</p></div><button onClick={() => setOpen(false)}>×</button></div><form onSubmit={submit}><div className="sa-form-grid"><label>Business Type<select name="businessType" value={form.businessType} onChange={change}><option>Hotel</option><option>PG</option><option>Hostel</option><option>Guest House</option><option>Service Apartment</option></select></label><label>Business Name *<input name="businessName" required value={form.businessName} onChange={change} placeholder="e.g. Ashoka Hotel" /></label><label>Owner Name *<input name="ownerName" required value={form.ownerName} onChange={change} placeholder="Owner full name" /></label><label>Phone Number *<input name="phone" required value={form.phone} onChange={change} placeholder="10 digit mobile" /></label><label className="sa-full">Email Address *<input type="email" name="email" required value={form.email} onChange={change} placeholder="owner@example.com" /></label></div>{error && <p className="sa-error">{error}</p>}<div className="sa-modal-actions"><button type="button" onClick={() => setOpen(false)}>Cancel</button><button className="sa-primary" disabled={busy}>{busy ? "Creating…" : "Create Owner Account"}</button></div></form></div></div>}
    <p className="sa-demo-note">Production mode: accounts and business records are stored in Firebase. Passwords are managed by Firebase Authentication.</p>
  </div>;
}
