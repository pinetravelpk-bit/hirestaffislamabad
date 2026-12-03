'use client';
import {useState} from 'react';
export default function UpdateForm({companies,initial}:{companies:{key:string;name:string}[];initial:string}){
  const [busy,setBusy]=useState(false),[err,setErr]=useState(''),[done,setDone]=useState(false);
  if(done)return <div className="up-ok" style={{marginTop:18}}><strong>Thank you — your update was submitted ✓</strong><p>Our team will review it and publish it on your company page. We may call you to verify.</p><a href="/updates/">See all updates</a></div>;
  return <form className="up-form" style={{marginTop:18}} onSubmit={async e=>{e.preventDefault();setBusy(true);setErr('');const f=Object.fromEntries(new FormData(e.currentTarget));try{const r=await fetch('/api/updates/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});const b=await r.json().catch(()=>({}));if(!r.ok)throw new Error(b.error||'Could not submit.');setDone(true)}catch(x){setErr((x as Error).message)}finally{setBusy(false)}}}>
    <div className="up-grid"><label className="nx-field">Company *<select name="company" defaultValue={initial} required><option value="">Choose your company</option>{companies.map(c=><option key={c.key} value={c.key}>{c.name}</option>)}</select></label>
      <label className="nx-field">Type of update<select name="kind" defaultValue="news"><option value="news">News</option><option value="hiring">Hiring</option><option value="event">Event</option><option value="achievement">Achievement</option><option value="announcement">Announcement</option></select></label></div>
    <label className="nx-field">Title *<input name="title" maxLength={140} required placeholder="e.g. Walk-in interviews for nurses on 15 December"/></label>
    <label className="nx-field">Update *<textarea name="body" maxLength={5000} required placeholder="Share the details. Leave a blank line between paragraphs."/></label>
    <div className="up-grid"><label className="nx-field">Image URL (optional)<input name="image" type="url" placeholder="https://…/photo.jpg"/></label><label className="nx-field">Link (optional)<input name="link" type="url" placeholder="https://…"/></label></div>
    <h3 style={{margin:'10px 0 0'}}>Your details (for verification, not published)</h3>
    <div className="up-grid"><label className="nx-field">Your name *<input name="name" autoComplete="name" required/></label><label className="nx-field">Designation<input name="role" placeholder="e.g. HR Manager"/></label><label className="nx-field">Phone / WhatsApp *<input name="phone" type="tel" autoComplete="tel" required/></label><label className="nx-field">Work email<input name="email" type="email" autoComplete="email"/></label></div>
    <input name="website" className="up-hp" tabIndex={-1} autoComplete="off" aria-hidden="true"/>
    {err&&<p className="up-err" role="alert">{err}</p>}
    <button className="nx-btn nx-dark nx-full" disabled={busy}>{busy?'Submitting…':'Submit update for review'}</button>
    <p className="nx-note">Company not listed? Contact us and we will create its profile.</p>
  </form>;
}
