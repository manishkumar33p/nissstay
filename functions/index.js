const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const crypto = require("node:crypto");
const logger = require("firebase-functions/logger");

initializeApp();
const db = getFirestore();
const auth = getAuth();
const region = "asia-south1";
const adminEmail = "manishkumar33p@gmail.com";
const blankData = () => ({ properties: [], rooms: [], bookings: [], employees: [] });
const temporaryPassword = () => crypto.randomBytes(24).toString("base64url") + "A1!";
const clean = (value, max = 160) => String(value || "").trim().slice(0, max);

async function callerProfile(request) {
  if (!request.auth) throw new HttpsError("unauthenticated", "Please login first.");
  const snap = await db.doc(`users/${request.auth.uid}`).get();
  if (!snap.exists || snap.data().status === "Inactive") throw new HttpsError("permission-denied", "Account is not active.");
  return { uid: request.auth.uid, ...snap.data() };
}
async function requireSuperAdmin(request) {
  const caller = await callerProfile(request);
  if (caller.role !== "superadmin" || String(caller.email).toLowerCase() !== adminEmail) throw new HttpsError("permission-denied", "Only the authorized Super Admin can do this.");
  return caller;
}

exports.createOwnerAccount = onCall({ region }, async (request) => {
  await requireSuperAdmin(request);
  const businessType = clean(request.data?.businessType, 50);
  const businessName = clean(request.data?.businessName);
  const ownerName = clean(request.data?.ownerName);
  const phone = clean(request.data?.phone, 30);
  const email = clean(request.data?.email, 254).toLowerCase();
  if (!businessName || !ownerName || !phone || !email || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpsError("invalid-argument", "Business, owner, phone and valid email are required.");
  let user;
  try { user = await auth.createUser({ email, displayName: ownerName, password: temporaryPassword(), disabled: false }); }
  catch (e) { throw new HttpsError("already-exists", e.code === "auth/email-already-exists" ? "This email already has a Firebase account." : e.message); }
  const loginId = `${businessType === "Hotel" ? "HTL" : "PG"}${ownerName.replace(/[^a-z0-9]/gi, "").slice(0, 5).toUpperCase()}${Date.now().toString().slice(-4)}`;
  const now = new Date().toISOString();
  const profile = { email, role: "owner", status: "Active", ownerId: user.uid, businessType, businessName, ownerName, phone, loginId, createdAt: now };
  try {
    const batch = db.batch();
    batch.set(db.doc(`users/${user.uid}`), profile);
    batch.set(db.doc(`companies/${user.uid}`), { ownerId: user.uid, businessType, businessName, ownerName, phone, email, loginId, status: "Active", createdAt: now, data: blankData() });
    await batch.commit();
   } catch (e) {
    logger.error("createOwnerAccount: Firestore profile write failed", {
      uid: user.uid, code: e.code || null, message: e.message || String(e), stack: e.stack || null
    });
    try { await auth.deleteUser(user.uid); }
    catch (rollbackError) { logger.error("createOwnerAccount: Auth rollback failed", { uid: user.uid, message: rollbackError.message || String(rollbackError) }); }
    throw new HttpsError("internal", `Owner profile save failed (${e.code || "unknown"}). Check Cloud Function logs.`);
  }
  return { uid: user.uid, loginId, email };
});

exports.createEmployeeAccount = onCall({ region }, async (request) => {
  const caller = await callerProfile(request);
  if (caller.role !== "owner") throw new HttpsError("permission-denied", "Only an owner can create employee accounts.");
  const name = clean(request.data?.name);
  const email = clean(request.data?.email, 254).toLowerCase();
  const role = clean(request.data?.role, 80) || "Employee";
  const phone = clean(request.data?.phone, 30);
  const propertyId = clean(request.data?.propertyId, 80);
  if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpsError("invalid-argument", "Employee name and valid email are required.");
  let user;
  try { user = await auth.createUser({ email, displayName: name, password: temporaryPassword(), disabled: false }); }
  catch (e) { throw new HttpsError("already-exists", e.code === "auth/email-already-exists" ? "This email already has a Firebase account." : e.message); }
  const employee = { id: user.uid, uid: user.uid, name, email, role, phone, propertyId: propertyId || null, status: "Active", createdAt: new Date().toISOString() };
  try {
    const batch = db.batch();
    batch.set(db.doc(`users/${user.uid}`), { email, role: "employee", status: "Active", ownerId: caller.uid, name, phone, jobTitle: role, createdAt: employee.createdAt });
    batch.update(db.doc(`companies/${caller.uid}`), { "data.employees": FieldValue.arrayUnion(employee), updatedAt: employee.createdAt });
    await batch.commit();
   } catch (e) {
    logger.error("createEmployeeAccount: Firestore write failed", {
      uid: user.uid, ownerId: caller.uid, code: e.code || null, message: e.message || String(e), stack: e.stack || null
    });
    try { await auth.deleteUser(user.uid); }
    catch (rollbackError) { logger.error("createEmployeeAccount: Auth rollback failed", { uid: user.uid, message: rollbackError.message || String(rollbackError) }); }
    throw new HttpsError("internal", `Employee profile save failed (${e.code || "unknown"}). Check Cloud Function logs.`);
  }
  return { uid: user.uid, email };
});

exports.setAccountStatus = onCall({ region }, async (request) => {
  const caller = await callerProfile(request);
  const uid = clean(request.data?.uid, 128);
  const status = clean(request.data?.status, 20);
  if (!uid || !["Active", "Inactive"].includes(status)) throw new HttpsError("invalid-argument", "A valid account and status are required.");
  const targetSnap = await db.doc(`users/${uid}`).get();
  if (!targetSnap.exists) throw new HttpsError("not-found", "Account not found.");
  const target = targetSnap.data();
  const allowed = (caller.role === "superadmin" && caller.email?.toLowerCase() === adminEmail && target.role === "owner") || (caller.role === "owner" && target.role === "employee" && target.ownerId === caller.uid);
  if (!allowed) throw new HttpsError("permission-denied", "You cannot change this account status.");
  await db.doc(`users/${uid}`).update({ status });
  await auth.updateUser(uid, { disabled: status !== "Active" });
  if (target.role === "employee") {
    const companyRef = db.doc(`companies/${caller.uid}`);
    const companySnap = await companyRef.get();
    const employees = companySnap.data()?.data?.employees || [];
    await companyRef.update({ "data.employees": employees.map((e) => e.id === uid ? { ...e, status } : e) });
  } else {
    await db.doc(`companies/${uid}`).update({ status });
  }
  return { ok: true, status };
});
