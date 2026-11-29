'use client';
import {useCallback,useEffect,useState} from 'react';
import {Header} from '../next/ui';
import '../next/next.css';
import './admin.css';

type Row={id:number;ref:string;job_id:string;job_title:string;employer:string;name:string;phone:string;email:string;city:string;experience:string;message:string;cv_file:string;cv_name:string;cv_link:string;status:string;notes:string;created:string};
type Data={enabled:boolean;admin:boolean;rows?:Row[];counts?:Record<string,number>;jobs?:{job_id:string;job_title:string;n:number}[]};
const STATUSES=['new','shortlisted','interview','rejected','hired'];
const post=(b:object)=>fetch('/api/admin/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(async r=>{const j=await r.json();if(!r.ok)throw new Error(j.error||'Error');return j});

export default function Admin(){
  const [d,setD]=useState<Data|null>(null),[pw,setPw]=useState(''),[err,setErr]=useState(''),[f,setF]=useState({job:'',status:'',q:''}),[open,setOpen]=useState<number|null>(null),[saved,setSaved]=useState('');
  const qs=new URLSearchParams(Object.entries(f).filter(([,v])=>v)).toString();
  const load=useCallback(()=>fetch('/api/admin/?'+qs,{cache:'no-store'}).then(r=>r.json()).then(setD).catch(()=>setErr('Could not load.')),[qs]);
  useEffect(()=>{const t=setTimeout(load,250);return()=>clearTimeout(t)},[load]);
  const wa=(p:string)=>'https://wa.me/'+p.replace(/\D/g,'').replace(/^0/,'92');
  if(!d)return <div className="nx"><Header/><main className="nx-container ad-main"><p>Loading…</p></main></div>;
  if(!d.enabled)return <div className="nx"><Header/><main className="nx-container ad-main"><h1>Admin is not set up</h1><p>Add <code>ADMIN_PASSWORD=your-strong-password</code> (at least 10 characters) to <code>/etc/hirestaffislamabad.env</code> on the server, then run the deploy script with <code>--force</code>.</p></main></div>;
  if(!d.admin)return <div className="nx"><Header/><main className="nx-container ad-main ad-login"><h1>Admin login</h1>
    <form onSubmit={async e=>{e.preventDefault();setErr('');try{await post({action:'login',password:pw});setPw('');load()}catch(x){setErr((x as Error).message)}}}>
      <label className="nx-field">Password<input type="password" value={pw} onChange={e=>setPw(e.target.value)} autoComplete="current-password" required/></label>
      <button className="nx-btn nx-dark nx-full">Log in</button>{err&&<p className="ad-err">{err}</p>}</form></main></div>;
  const rows=d.rows||[],total=Object.values(d.counts||{}).reduce((a,b)=>a+b,0);
  return <div className="nx"><Header/><main className="nx-container ad-main">
    <div className="ad-top"><div><p className="nx-kicker">ADMIN</p><h1>Job applications</h1></div>
      <div className="ad-actions"><a className="nx-btn nx-outline" href={'/api/admin/?format=csv&'+qs}>Export CSV</a><button className="nx-btn nx-outline" onClick={async()=>{await post({action:'logout'});load()}}>Log out</button></div></div>
    <div className="ad-stats"><button className={!f.status?'on':''} onClick={()=>setF({...f,status:''})}><b>{total}</b>All</button>{STATUSES.map(s=><button key={s} className={f.status===s?'on':''} onClick={()=>setF({...f,status:s})}><b>{d.counts?.[s]||0}</b>{s}</button>)}</div>
    <div className="ad-filters"><input placeholder="Search name, phone, email, ref or city" value={f.q} onChange={e=>setF({...f,q:e.target.value})}/>
      <select value={f.job} onChange={e=>setF({...f,job:e.target.value})}><option value="">All jobs</option>{d.jobs?.map(j=><option key={j.job_id} value={j.job_id}>{j.job_title} ({j.n})</option>)}</select></div>
    {!rows.length?<p className="ad-empty">No applications yet.</p>:<div className="ad-list">{rows.map(r=><article key={r.id} className={'ad-row st-'+r.status}>
      <button className="ad-sum" onClick={()=>setOpen(open===r.id?null:r.id)} aria-expanded={open===r.id}>
        <span><b>{r.name}</b><small>{r.job_title} · {r.employer}</small></span><span className="ad-meta">{r.city}<small>{new Date(r.created).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})}</small></span><span className={'ad-badge '+r.status}>{r.status}</span></button>
      {open===r.id&&<div className="ad-detail">
        <dl><div><dt>Reference</dt><dd>{r.ref}</dd></div><div><dt>Phone</dt><dd><a href={'tel:'+r.phone}>{r.phone}</a> · <a href={wa(r.phone)} target="_blank" rel="noopener">WhatsApp</a></dd></div><div><dt>Email</dt><dd>{r.email?<a href={'mailto:'+r.email}>{r.email}</a>:'—'}</dd></div><div><dt>Experience</dt><dd>{r.experience||'—'}</dd></div>
        <div><dt>CV</dt><dd>{r.cv_file&&<a href={'/api/admin/cv/'+r.ref+'/'}>Download {r.cv_name||'CV'}</a>}{r.cv_file&&r.cv_link&&' · '}{r.cv_link&&<a href={r.cv_link} target="_blank" rel="noopener noreferrer">Online CV</a>}</dd></div><div><dt>Job page</dt><dd><a href={'/vacancies/'+r.job_id+'/'} target="_blank">{r.job_title}</a></dd></div></dl>
        {r.message&&<p className="ad-msg">{r.message}</p>}
        <form className="ad-edit" onSubmit={async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);try{await post({action:'update',id:r.id,status:fd.get('status'),notes:fd.get('notes')});setSaved(r.ref);load();setTimeout(()=>setSaved(''),2000)}catch(x){setErr((x as Error).message)}}}>
          <select name="status" defaultValue={r.status}>{STATUSES.map(s=><option key={s}>{s}</option>)}</select>
          <input name="notes" defaultValue={r.notes} placeholder="Notes (only visible to admins)" maxLength={2000}/>
          <button className="nx-btn nx-dark">{saved===r.ref?'Saved ✓':'Save'}</button></form>
      </div>}</article>)}</div>}
    {err&&<p className="ad-err">{err}</p>}
  </main></div>;
}
