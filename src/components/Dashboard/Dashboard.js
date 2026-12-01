import React from "react";
import { Building2, BedDouble, CalendarCheck, IndianRupee, ArrowUpRight, Users } from "lucide-react";
import Status from "../common/Status";
import "./Dashboard.css";
export default function Dashboard({properties,rooms,bookings,employees,setPage}) {
 const occupied=rooms.filter(r=>r.status==="Occupied").length;
 const revenue=bookings.filter(b=>b.status!=="Cancelled").reduce((s,b)=>s+Number(b.amount||0),0);
 const stats=[["Total Properties",properties.length,Building2],["Rooms / Beds",rooms.length,BedDouble],["Active Bookings",bookings.filter(b=>["Confirmed","Checked In"].includes(b.status)).length,CalendarCheck],["Booking Value",`₹${revenue.toLocaleString("en-IN")}`,IndianRupee],["Team Members",employees.length,Users]];
 const propName=id=>properties.find(p=>p.id===id)?.name||"Property";
 return <><div className="welcome"><div><span> {new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).toUpperCase()}</span><h2>Welcome back, Admin 👋</h2><p>Here’s what’s happening across your hotel and PG properties today.</p></div><button className="btn" onClick={()=>setPage("Customer Portal")}>Explore customer portal <ArrowUpRight size={15}/></button></div>
 <div className="stats-grid">{stats.map(([label,value,Icon])=><div className="card stat-card" key={label}><div className="stat-icon"><Icon size={21}/></div><div><small>{label}</small><b>{value}</b></div></div>)}</div>
 <div className="dash-grid"><div className="card"><div className="section-head"><h2>Recent Bookings</h2><button className="text-btn" onClick={()=>setPage("Bookings")}>View all</button></div><div className="table-wrap"><table><thead><tr><th>Guest</th><th>Aadhaar</th><th>Property</th><th>Stay</th><th>Status</th></tr></thead><tbody>{bookings.slice(0,5).map(b=><tr key={b.id}><td><strong>{b.guest}</strong><small className="sub-cell">{b.phone}</small></td><td>{b.aadhaarFirst4 && b.aadhaarLast4 ? `${b.aadhaarFirst4}-XXXX-${b.aadhaarLast4}` : "—"}</td><td>{propName(b.propertyId)}</td><td>{b.checkIn} – {b.checkOut}</td><td><Status value={b.status}/></td></tr>)}</tbody></table>{!bookings.length&&<div className="empty">No bookings yet</div>}</div></div>
 <div className="card"><div className="section-head"><h2>Room Snapshot</h2><button className="text-btn" onClick={()=>setPage("Rooms")}>Manage</button></div><div className="occupancy"><div><b>{occupied}</b><small>Occupied</small></div><div><b>{rooms.filter(r=>r.status==="Available").length}</b><small>Available</small></div><div><b>{rooms.filter(r=>r.status==="Maintenance").length}</b><small>Maintenance</small></div></div><div className="progress"><span style={{width:`${rooms.length?occupied/rooms.length*100:0}%`}}/></div><p className="muted tiny">{rooms.length?Math.round(occupied/rooms.length*100):0}% occupancy across listed rooms/beds</p><div className="quick-links"><button onClick={()=>setPage("Properties")}>+ Add property</button><button onClick={()=>setPage("Rooms")}>+ Add room / bed</button><button onClick={()=>setPage("Bookings")}>+ Create booking</button></div></div></div>
 <div className="card property-strip"><div className="section-head"><h2>Your Properties</h2><button className="text-btn" onClick={()=>setPage("Properties")}>Manage properties</button></div><div className="property-cards">{properties.slice(0,4).map(p=><div className="property-mini" key={p.id}><div className="property-icon"><Building2/></div><div><b>{p.name}</b><small>{p.type} · {p.city}</small></div><Status value={p.status}/></div>)}</div></div></>;
}