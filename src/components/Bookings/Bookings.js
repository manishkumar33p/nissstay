import React, { useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import Modal from "../common/Modal";
import Status from "../common/Status";
import "./Bookings.css";

const emptyForm = (properties = []) => ({
  guest: "", phone: "", aadhaarNumber: "", propertyId: properties[0]?.id || "",
  roomId: "", checkIn: "", checkOut: "", amount: "", source: "Website"
});

export default function Bookings({ properties = [], rooms = [], bookings = [], setBookings, setRooms }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState(() => emptyForm(properties));
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const propertyRooms = rooms.filter(r => String(r.propertyId) === String(form.propertyId));
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });


  const add = async (e) => {
    e.preventDefault();
    setFormError("");
    const room = rooms.find(r => String(r.id) === String(form.roomId));
    if (!room || room.status !== "Available") {
      setFormError("कृपया उपलब्ध Room / Bed चुनें।");
      return;
    }
    if (form.checkOut <= form.checkIn) {
      setFormError("Check-out की तारीख Check-in के बाद होनी चाहिए।");
      return;
    }
    const aadhaarDigits = String(form.aadhaarNumber || "").replace(/\D/g, "");
    if (aadhaarDigits && !/^\d{12}$/.test(aadhaarDigits)) {
      setFormError("Aadhaar नंबर भरना हो तो पूरे 12 अंक डालें।");
      return;
    }
    setBusy(true);
    const id = Date.now();
    try {
      const booking = {
        ...form, id, propertyId: Number(form.propertyId), roomId: Number(form.roomId),
        amount: Number(form.amount), status: "Confirmed",
        aadhaarFirst4: aadhaarDigits ? aadhaarDigits.slice(0, 4) : "",
        aadhaarLast4: aadhaarDigits ? aadhaarDigits.slice(-4) : "",
        aadhaarNumber: "",
        createdAt: new Date().toISOString()
      };
      await Promise.all([
        setBookings([booking, ...bookings]),
        setRooms(rooms.map(r => r.id === room.id ? { ...r, status: "Occupied" } : r))
      ]);
      setOpen(false);
      setForm(emptyForm(properties));
    } catch (error) {
      console.error("BOOKING CREATE ERROR:", error);
      setFormError(error.message || "Booking सेव नहीं हो पाई।");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (b, status) => {
    setFormError("");
    try {
      const writes = [setBookings(bookings.map(x => x.id === b.id ? { ...x, status } : x))];
      if (status === "Checked Out" || status === "Cancelled") writes.push(setRooms(rooms.map(r => r.id === b.roomId ? { ...r, status: "Available" } : r)));
      if (status === "Checked In") writes.push(setRooms(rooms.map(r => r.id === b.roomId ? { ...r, status: "Occupied" } : r)));
      await Promise.all(writes);
    } catch (error) {
      setFormError(error.message || "Booking status अपडेट नहीं हो पाया।");
    }
  };
  const name = id => properties.find(p => p.id === id)?.name || "Property";
  const roomName = id => rooms.find(r => r.id === id)?.number || "—";
  const visible = bookings.filter(b => filter === "All" || b.status === filter);

  return <>
    <div className="section-head"><h2>All Bookings <span className="muted">({bookings.length})</span></h2><button className="btn" onClick={() => { setForm(emptyForm(properties)); setFormError(""); setOpen(true); }}><Plus size={16}/> New Booking</button></div>
    <div className="room-filters">{["All","Confirmed","Checked In","Checked Out","Cancelled"].map(x=><button key={x} className={filter===x?"selected":""} onClick={()=>setFilter(x)}>{x}</button>)}</div>
    <div className="card"><div className="table-wrap"><table><thead><tr><th>Booking ID</th><th>Guest</th><th>Property / Room</th><th>Check-in</th><th>Check-out</th><th>Amount</th><th>Aadhaar</th><th>Status</th><th>Update</th></tr></thead><tbody>{visible.map(b=><tr key={b.id}><td>#{b.id}</td><td><strong>{b.guest}</strong><small className="sub-cell">{b.phone}</small></td><td>{name(b.propertyId)}<small className="sub-cell">Room/Bed: {roomName(b.roomId)}</small></td><td>{b.checkIn}</td><td>{b.checkOut}</td><td>₹{Number(b.amount).toLocaleString("en-IN")}</td><td>{b.aadhaarFirst4 && b.aadhaarLast4 ? `${b.aadhaarFirst4}-XXXX-${b.aadhaarLast4}` : "—"}</td><td><Status value={b.status}/></td><td><select className="inline-select" value={b.status} onChange={e=>setStatus(b,e.target.value)}><option>Confirmed</option><option>Checked In</option><option>Checked Out</option><option>Cancelled</option></select></td></tr>)}</tbody></table>{!visible.length&&<div className="empty">No bookings in this view.</div>}</div></div>
    {open&&<Modal title="Create Booking" onClose={()=>!busy&&setOpen(false)}><form onSubmit={add}>
      <div className="form-grid">
        <div className="field"><label>Guest Name *</label><input required name="guest" value={form.guest} onChange={change}/></div>
        <div className="field"><label>Phone *</label><input required name="phone" inputMode="tel" value={form.phone} onChange={change}/></div>
        <div className="field"><label>Property *</label><select required name="propertyId" value={form.propertyId} onChange={e=>setForm({...form,propertyId:e.target.value,roomId:""})}><option value="">Select property</option>{properties.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
        <div className="field"><label>Available Room / Bed *</label><select required name="roomId" value={form.roomId} onChange={change}><option value="">Select available room</option>{propertyRooms.filter(r=>r.status==="Available").map(r=><option key={r.id} value={r.id}>{r.number} · {r.category} · ₹{r.price}</option>)}</select></div>
        <div className="field"><label>Check-in *</label><input required type="date" name="checkIn" value={form.checkIn} onChange={change}/></div>
        <div className="field"><label>Check-out *</label><input required type="date" name="checkOut" value={form.checkOut} onChange={change}/></div>
        <div className="field"><label>Total Amount (₹) *</label><input required type="number" min="0" name="amount" value={form.amount} onChange={change}/></div>
        <div className="field"><label>Booking Source</label><select name="source" value={form.source} onChange={change}><option>Website</option><option>Walk-in</option><option>Phone</option><option>OTA</option><option>Referral</option></select></div>
      </div>
      <div className="sn-doc-upload">
        <div className="sn-doc-heading"><ShieldCheck size={17}/><div><b>Optional Aadhaar Number</b><small>Booking के लिए अनिवार्य नहीं। पूरा नंबर सेव नहीं होगा।</small></div></div>
        <div className="field"><label>Aadhaar Number (12 digits, optional)</label><input name="aadhaarNumber" inputMode="numeric" autoComplete="off" maxLength="12" placeholder="12 digit Aadhaar number" value={form.aadhaarNumber} onChange={e=>setForm({...form,aadhaarNumber:e.target.value.replace(/\D/g,"").slice(0,12)})}/><small className="sub-cell">Database में केवल पहले 4 और आखिरी 4 अंक सेव होंगे: 1234-XXXX-5678</small></div>
      </div>
      {formError&&<p className="sa-error">{formError}</p>}
      <div className="modal-actions"><button className="btn" disabled={busy}>{busy?"Saving booking…":"Confirm Booking"}</button></div>
    </form></Modal>}
  </>;
}
