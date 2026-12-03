import React, { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, createUserWithEmailAndPassword, deleteUser, getAuth } from "firebase/auth";
import { collection, doc, getDoc, onSnapshot, query, where, writeBatch, arrayUnion, updateDoc } from "firebase/firestore";
import { initializeApp, getApps } from "firebase/app";
// import { LogOut, Building2, LayoutDashboard, BedDouble, CalendarCheck, Users, UserRoundCog, Search } from "lucide-react";

import { Menu, X, LogOut, Building2, LayoutDashboard, BedDouble, CalendarCheck, Users, UserRoundCog, Search } from "lucide-react";

import { auth, db, firebaseConfig } from "./firebase";
import Dashboard from "./components/Dashboard/Dashboard";
import Properties from "./components/Properties/Properties";
import Rooms from "./components/Rooms/Rooms";
import Bookings from "./components/Bookings/Bookings";
import Customers from "./components/Customers/Customers";
import Employees from "./components/Employees/Employees";
import CustomerPortal from "./components/CustomerPortal/CustomerPortal";
import Login from "./components/Auth/Login";
import SuperAdmin from "./components/SuperAdmin/SuperAdmin";
import "./App.css";
import "./components/Layout/Sidebar.css";
import "./components/Layout/Topbar.css";
import "./responsive-overrides.css";

const blankData = () => ({ properties: [], rooms: [], bookings: [], employees: [] });
const ADMIN_EMAIL = "manishkumar33p@gmail.com";
const messageOf = (error) => error?.message?.replace("Firebase: ", "") || "कुछ गलत हुआ। कृपया दोबारा कोशिश करें।";
// A separate Auth app creates new accounts without signing out the current admin/owner.
const provisionerApp = getApps().find((item) => item.name === "StayNestAccountProvisioner") || initializeApp(firebaseConfig, "StayNestAccountProvisioner");
const provisionerAuth = getAuth(provisionerApp);
const makeTemporaryPassword = () => {
  const bytes = new Uint8Array(24);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("") + "Aa1!";
};


export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [companyData, setCompanyData] = useState(blankData());
  const [accounts, setAccounts] = useState([]);
  const [page, setPage] = useState("Dashboard");
  const [loading, setLoading] = useState(true);
  const [appError, setAppError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => onAuthStateChanged(auth, async (firebaseUser) => {
    setLoading(true); setAppError(""); setUser(firebaseUser);
    if (!firebaseUser) { sessionStorage.removeItem("staynest_profile"); setProfile(null); setCompanyData(blankData()); setLoading(false); return; }
    try {
      const snap = await getDoc(doc(db, "users", firebaseUser.uid));
      if (!snap.exists()) throw new Error("इस Firebase account का CRM profile नहीं मिला। Super Admin से account बनवाएँ।");
      const p = { uid: firebaseUser.uid, ...snap.data() };
      if (p.status === "Inactive") throw new Error("यह account inactive है। Super Admin से संपर्क करें।");
      if (p.role === "superadmin" && firebaseUser.email?.toLowerCase() !== ADMIN_EMAIL) throw new Error("यह Super Admin account अधिकृत नहीं है।");
      setProfile(p); sessionStorage.setItem("staynest_profile", JSON.stringify(p)); setPage(p.role === "superadmin" ? "Accounts" : "Dashboard");
    } catch (e) { setAppError(messageOf(e)); await signOut(auth); setUser(null); setProfile(null); }
    setLoading(false);
  }), []);

  useEffect(() => {
    if (profile?.role !== "superadmin") return;
    const q = query(collection(db, "users"), where("role", "==", "owner"));
    return onSnapshot(q, async (snapshot) => {
      const list = await Promise.all(snapshot.docs.map(async (item) => {
        const owner = { id: item.id, ...item.data() };
        const companySnap = await getDoc(doc(db, "companies", item.id));
        return { ...owner, ...(companySnap.exists() ? companySnap.data() : {}), data: companySnap.exists() ? (companySnap.data().data || blankData()) : blankData() };
      }));
      setAccounts(list);
    }, (e) => setAppError(messageOf(e)));
  }, [profile?.role]);

  useEffect(() => {
    if (!profile || !user || profile.role === "superadmin") { setCompanyData(blankData()); return; }
    const ownerId = profile.role === "owner" ? user.uid : profile.ownerId;
    if (!ownerId) return;
    return onSnapshot(doc(db, "companies", ownerId), (snap) => setCompanyData(snap.exists() ? (snap.data().data || blankData()) : blankData()), (e) => setAppError(messageOf(e)));
  }, [profile, user]);

  const login = async (email, password, roleTab) => {
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      const snap = await getDoc(doc(db, "users", credential.user.uid));
      if (!snap.exists()) { await signOut(auth); return { ok: false, message: "इस अकाउंट का CRM profile नहीं मिला।" }; }
      const p = snap.data();
      if (p.status === "Inactive") { await signOut(auth); return { ok: false, message: "यह अकाउंट inactive है।" }; }
      if (roleTab !== p.role) { await signOut(auth); return { ok: false, message: `यह ${p.role} अकाउंट है। सही Login tab चुनें।` }; }
      if (p.role === "superadmin" && email.trim().toLowerCase() !== ADMIN_EMAIL) { await signOut(auth); return { ok: false, message: "Super Admin email मान्य नहीं है।" }; }
      return { ok: true };
    } catch (e) { return { ok: false, message: messageOf(e) }; }
  };

  const logout = () => { sessionStorage.removeItem("staynest_profile"); return signOut(auth); };
  // Spark-plan compatible account creation. Firestore writes use the currently
  // signed-in Super Admin/Owner session; the secondary Auth app only provisions
  // the new Authentication user without signing out the current operator.
  const createOwner = async (form) => {
    const email = form.email.trim().toLowerCase();
    let credential;
    try {
      credential = await createUserWithEmailAndPassword(provisionerAuth, email, makeTemporaryPassword());
      const uid = credential.user.uid;
      const loginId = `${form.businessType === "Hotel" ? "HTL" : "PG"}${form.ownerName.replace(/[^a-z0-9]/gi, "").slice(0, 5).toUpperCase()}${Date.now().toString().slice(-4)}`;
      const now = new Date().toISOString();
      const batch = writeBatch(db);
      batch.set(doc(db, "users", uid), { email, role: "owner", status: "Active", ownerId: uid, businessType: form.businessType, businessName: form.businessName.trim(), ownerName: form.ownerName.trim(), phone: form.phone.trim(), loginId, createdAt: now });
      batch.set(doc(db, "companies", uid), { ownerId: uid, businessType: form.businessType, businessName: form.businessName.trim(), ownerName: form.ownerName.trim(), phone: form.phone.trim(), email, loginId, status: "Active", createdAt: now, data: blankData() });
      await batch.commit();
      await signOut(provisionerAuth);
      const result = { uid, loginId, email, businessName: form.businessName, ownerName: form.ownerName };
      try { await sendPasswordResetEmail(auth, email); result.resetEmailSent = true; }
      catch (e) { result.resetEmailSent = false; result.emailError = messageOf(e); }
      return result;
    } catch (e) {
      if (credential?.user) { try { await deleteUser(credential.user); } catch (_) {} }
      try { await signOut(provisionerAuth); } catch (_) {}
      if (e.code === "auth/email-already-in-use") throw new Error("इस email से Firebase में पहले से account मौजूद है।");
      throw new Error(messageOf(e));
    }
  };

  const createEmployee = async (form) => {
    const email = form.email.trim().toLowerCase();
    const aadhaar = { aadhaarFirst4: String(form.aadhaarFirst4 || ""), aadhaarLast4: String(form.aadhaarLast4 || "") };
    if ((aadhaar.aadhaarFirst4 || aadhaar.aadhaarLast4) && (!/^\d{4}$/.test(aadhaar.aadhaarFirst4) || !/^\d{4}$/.test(aadhaar.aadhaarLast4))) throw new Error("Aadhaar के पहले और आखिरी 4 अंक सही भरें।");
    let credential;
    try {
      credential = await createUserWithEmailAndPassword(provisionerAuth, email, makeTemporaryPassword());
      const uid = credential.user.uid;
      const now = new Date().toISOString();
      const employeeCode = `EMP-${uid.slice(-6).toUpperCase()}`;
      const employee = { id: uid, uid, employeeCode, name: form.name.trim(), email, role: form.role, phone: form.phone.trim(), ...aadhaar, propertyId: form.propertyId || null, status: "Active", createdAt: now };
      const batch = writeBatch(db);
      batch.set(doc(db, "users", uid), { email, role: "employee", status: "Active", ownerId: user.uid, name: form.name.trim(), phone: form.phone.trim(), employeeCode, ...aadhaar, jobTitle: form.role, createdAt: now });
      batch.update(doc(db, "companies", user.uid), { "data.employees": arrayUnion(employee), updatedAt: now });
      await batch.commit();
      await signOut(provisionerAuth);
      const result = { uid, email, role: form.role, employeeCode };
      try { await sendPasswordResetEmail(auth, email); result.resetEmailSent = true; }
      catch (e) { result.resetEmailSent = false; result.emailError = messageOf(e); }
      return result;
    } catch (e) {
      if (credential?.user) { try { await deleteUser(credential.user); } catch (_) {} }
      try { await signOut(provisionerAuth); } catch (_) {}
      if (e.code === "auth/email-already-in-use") throw new Error("इस email से Firebase में पहले से account मौजूद है।");
      throw new Error(messageOf(e));
    }
  };

  const toggleOwner = async (id) => {
    const account = accounts.find((a) => a.id === id);
    if (!account) return;
    const status = account.status === "Active" ? "Inactive" : "Active";
    await updateDoc(doc(db, "users", id), { status });
    await updateDoc(doc(db, "companies", id), { status });
  };

  const updateEmployees = async (list) => {
    const oldEmployees = companyData.employees || [];
    const changed = list.find((item) => oldEmployees.some((old) => old.id === item.id && old.status !== item.status));
    if (changed?.id) await updateDoc(doc(db, "users", changed.id), { status: changed.status });
    await patchData({ employees: list });
  };

  const patchData = async (patch) => {
    const ownerId = profile.role === "owner" ? user.uid : profile.ownerId;
    const previous = companyData || blankData();
    const changes = typeof patch === "function" ? patch(previous) : patch;
    // Use dotted field paths so simultaneous booking + room writes never replace
    // the entire data map with an older snapshot (the previous data-loss bug).
    const update = { updatedAt: new Date().toISOString() };
    Object.entries(changes || {}).forEach(([key, value]) => { update[`data.${key}`] = value; });
    await updateDoc(doc(db, "companies", ownerId), update);
  };

  if (loading) return <div className="sn-login-page"><div className="sn-login-card"><h2>StayNest</h2><p>Connecting securely to Firebase…</p></div></div>;
  if (!profile) return <Login onLogin={login} initialError={appError} />;
  if (profile.role === "superadmin") return <SuperAdmin accounts={accounts} onCreateOwner={createOwner} onToggle={toggleOwner} onLogout={logout} />;

  const isOwner = profile.role === "owner";
  const employee = profile.role === "employee" ? profile : null;
  const pages = isOwner ? ["Dashboard", "Properties", "Rooms", "Bookings", "Customers", "Employees", "Customer Portal"] : ["Dashboard", "Bookings", "Rooms"];
  const visiblePage = pages.includes(page) ? page : "Dashboard";
  const titles = { Dashboard: ["Dashboard", `Welcome to ${profile.businessName || "your business"}`], Properties: ["Properties", "Manage your business locations"], Rooms: ["Rooms & Beds", "Manage room inventory and availability"], Bookings: ["Bookings", "Reservations, check-ins and check-outs"], Customers: ["Customers", "Your customer directory"], Employees: ["Employees", "Create and manage your team login accounts"], "Customer Portal": ["Customer Portal", "Demo property discovery and booking"] };
  const navIcons = { Dashboard: LayoutDashboard, Properties: Building2, Rooms: BedDouble, Bookings: CalendarCheck, Customers: Users, Employees: UserRoundCog, "Customer Portal": Search };
  const navTitles = { Dashboard: "Dashboard", Properties: "Properties", Rooms: "Rooms", Bookings: "Bookings", Customers: "Customers", Employees: "My Employees", "Customer Portal": "Customer Portal" };
  const content = <>
    {visiblePage === "Dashboard" && <Dashboard {...companyData} setPage={setPage} />}
    {visiblePage === "Properties" && <Properties {...companyData} setProperties={(v) => patchData((p) => ({ properties: typeof v === "function" ? v(p.properties) : v }))} setRooms={(v) => patchData((p) => ({ rooms: typeof v === "function" ? v(p.rooms) : v }))} />}
    {visiblePage === "Rooms" && <Rooms {...companyData} setRooms={(v) => patchData((p) => ({ rooms: typeof v === "function" ? v(p.rooms) : v }))} />}
    {visiblePage === "Bookings" && <Bookings {...companyData} setBookings={(v) => patchData((p) => ({ bookings: typeof v === "function" ? v(p.bookings) : v }))} setRooms={(v) => patchData((p) => ({ rooms: typeof v === "function" ? v(p.rooms) : v }))} />}
    {visiblePage === "Customers" && <Customers bookings={companyData.bookings} />}
    {visiblePage === "Employees" && <Employees properties={companyData.properties} employees={companyData.employees} onCreateEmployee={createEmployee} onUpdate={updateEmployees} />}
    {visiblePage === "Customer Portal" && <CustomerPortal {...companyData} setBookings={(v) => patchData((p) => ({ bookings: typeof v === "function" ? v(p.bookings) : v }))} setRooms={(v) => patchData((p) => ({ rooms: typeof v === "function" ? v(p.rooms) : v }))} />}
  </>;

  // return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark"><Building2 size={22} /></div><div><b>StayNest</b><small>HOTEL & PG CRM</small></div></div><div className="nav-label">{isOwner ? "OWNER WORKSPACE" : "EMPLOYEE WORKSPACE"}</div><nav>{pages.map((item) => { const Icon = navIcons[item]; return <button key={item} className={`nav-link ${visiblePage === item ? "active" : ""}`} onClick={() => setPage(item)}><Icon size={18} /><span>{navTitles[item]}</span></button>; })}</nav><div className="sidebar-bottom"><div className="profile-dot">{(profile.ownerName || profile.name || profile.businessName || "SN").slice(0, 2).toUpperCase()}</div><div><b>{isOwner ? profile.ownerName : employee?.name}</b><small>{isOwner ? `${profile.businessType} Owner` : employee?.role || "Employee"}</small></div><button className="icon-btn" title="Logout" onClick={logout}><LogOut size={17} /></button></div></aside><main className="main-area"><header className="topbar"><div><h1>{titles[visiblePage][0]}</h1><p>{titles[visiblePage][1]}</p></div><div className="top-actions"><span className="today">{profile.businessName || "StayNest"}</span><div className="top-avatar">{isOwner ? "O" : "E"}</div></div></header><div className="page-content">{!isOwner && <div className="card" style={{ padding: 14, marginBottom: 16 }}><b>Employee access:</b> You are signed in as {employee?.name}. Your access is limited to the employee workspace.</div>}{content}</div></main></div>;

return (
  <div className="app-shell">

    {mobileMenuOpen && (
      <button
        className="mobile-menu-overlay"
        aria-label="Close menu"
        onClick={() => setMobileMenuOpen(false)}
      />
    )}

    <aside className={`sidebar ${mobileMenuOpen ? "mobile-open" : ""}`}>

      <div className="brand">
        <div className="brand-mark">
          <Building2 size={22} />
        </div>
        <div>
          <b>StayNest</b>
          <small>HOTEL & PG CRM</small>
        </div>
      </div>

      <div className="nav-label">
        {isOwner ? "OWNER WORKSPACE" : "EMPLOYEE WORKSPACE"}
      </div>

      <nav>
        {pages.map((item) => {
          const Icon = navIcons[item];

          return (
            <button
              key={item}
              className={`nav-link ${visiblePage === item ? "active" : ""}`}
              onClick={() => {
                setPage(item);
                setMobileMenuOpen(false);
              }}
            >
              <Icon size={18} />
              <span>{navTitles[item]}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="profile-dot">
          {(profile.ownerName || profile.name || profile.businessName || "SN")
            .slice(0, 2).toUpperCase()}
        </div>

        <div className="sidebar-user-info">
          <b>{isOwner ? profile.ownerName : employee?.name}</b>
          <small>
            {isOwner
              ? `${profile.businessType} Owner`
              : employee?.role || "Employee"}
          </small>
        </div>

        <button
          className="icon-btn sidebar-logout"
          title="Logout"
          onClick={logout}
        >
          <LogOut size={17} />
          <span>Logout</span>
        </button>
      </div>

    </aside>

    <main className="main-area">

      <header className="topbar">

        <button
          className="mobile-menu-button"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>

        <div>
          <h1>{titles[visiblePage][0]}</h1>
          <p>{titles[visiblePage][1]}</p>
        </div>

        <div className="top-actions">
          <span className="today">
            {profile.businessName || "StayNest"}
          </span>
          <div className="top-avatar">
            {isOwner ? "O" : "E"}
          </div>
        </div>

      </header>

      <div className="page-content">
        {!isOwner && (
          <div
            className="card"
            style={{ padding: 14, marginBottom: 16 }}
          >
            <b>Employee access:</b> You are signed in as {employee?.name}.
            Your access is limited to the employee workspace.
          </div>
        )}

        {content}
      </div>

    </main>
  </div>
);


}
