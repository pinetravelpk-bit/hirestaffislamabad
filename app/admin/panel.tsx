'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import {sectors,jobTypes,workModes} from '../job-board/model';
import './admin.css';

/* ---------- helpers ---------- */
type Any=Record<string,any>; // eslint-disable-line @typescript-eslint/no-explicit-any
async function api(path:string,body?:object){
  const r=await fetch('/api/admin/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
  const j=await r.json().catch(()=>({error:'Unexpected response.'}));
  if(!r.ok)throw new Error(j.error||'Something went wrong.');return j;
}
const fmt=(d:string,t=false)=>d?new Date(d).toLocaleString('en-GB',t?{dateStyle:'medium',timeStyle:'short'}:{dateStyle:'medium'}):'—';
const wa=(p:string)=>'https://wa.me/'+p.replace(/\D/g,'').replace(/^0/,'92');
const APP_ST=['new','shortlisted','interview','rejected','hired'];
const I:Record<string,string>={dashboard:'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z',apps:'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4',jobs:'M20 7H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1ZM16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2',requests:'M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',employers:'M3 21h18M5 21V7l7-4 7 4v14M9 9h1m4 0h1M9 13h1m4 0h1M9 17h1m4 0h1',users:'M17 20h5v-2a4 4 0 0 0-5-3.9M17 20H7m10 0v-2c0-.7-.1-1.3-.4-1.9M7 20H2v-2a4 4 0 0 1 5-3.9M7 20v-2c0-.7.1-1.3.4-1.9m0 0a5 5 0 0 1 9.2 0M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',ext:'M14 3h7v7M10 14 21 3M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5',out:'M17 16l4-4-4-4M21 12H9M13 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8',plus:'M12 5v14M5 12h14',menu:'M4 6h16M4 12h16M4 18h16',updates:'M19 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h10l6 6v8a2 2 0 0 1-2 2ZM7 9h5M7 13h10M7 17h10',x:'M6 6l12 12M18 6 6 18'};
const Ico=({n}:{n:string})=><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[n]}/></svg>;
const Badge=({s}:{s:string})=><span className={'ad-badge s-'+s}>{s}</span>;
function Modal({title,onClose,children,wide=false}:{title:string;onClose:()=>void;children:React.ReactNode;wide?:boolean}){
  useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[onClose]);
  return <div className="ad-modal-bg" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className={'ad-modal'+(wide?' wide':'')} role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><button className="ad-icon" onClick={onClose} aria-label="Close"><Ico n="x"/></button></header><div className="ad-modal-body">{children}</div></div></div>;
}

/* ---------- login ---------- */
function Login({onDone,enabled}:{onDone:()=>void;enabled:boolean}){
  const [pw,setPw]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  return <div className="ad-login"><div className="ad-login-card">
    <div className="ad-brand big">hirestaff<span>✦</span><small>ADMIN</small></div>
    {!enabled?<><h1>Admin is not set up</h1><p>Add <code>ADMIN_PASSWORD=your-strong-password</code> (10+ characters) to <code>/etc/hirestaffislamabad.env</code> on the server, then run the deploy script with <code>--force</code>.</p></>
    :<form onSubmit={async e=>{e.preventDefault();setBusy(true);setErr('');try{await api('',{action:'login',password:pw});onDone()}catch(x){setErr((x as Error).message)}finally{setBusy(false)}}}>
      <h1>Welcome back</h1><p>Sign in to manage jobs, applications and users.</p>
      <label className="ad-field">Admin password<input type="password" value={pw} onChange={e=>setPw(e.target.value)} autoComplete="current-password" autoFocus required/></label>
      {err&&<p className="ad-err">{err}</p>}<button className="ad-btn primary full" disabled={busy}>{busy?'Signing in…':'Sign in'}</button></form>}
  </div></div>;
}

/* ---------- dashboard ---------- */
function Dashboard({go}:{go:(t:string)=>void}){
  const [d,setD]=useState<Any|null>(null);
  useEffect(()=>{api('stats').then(setD).catch(()=>{})},[]);
  if(!d)return <p className="ad-muted">Loading…</p>;
  const max=Math.max(1,...d.days.map((x:Any)=>x.n));
  const cards=[['Applications',d.applications,`${d.newApplications} new · ${d.today} today`,'apps'],['Open jobs',d.openJobs,`${d.totalJobs} total`,'jobs'],['Job requests',d.pendingJobs,'waiting for review','requests'],['Users',d.users,`${d.cvs} public CVs · ${d.cvViews} views`,'users'],['Employers',d.employers,'companies','employers']];
  return <>
    {d.pendingJobs>0&&<button className="ad-alert" onClick={()=>go('requests')}><Ico n="requests"/><span><b>{d.pendingJobs} job request{d.pendingJobs>1?'s':''}</b> waiting for your review</span><span>Review →</span></button>}
    <div className="ad-cards">{cards.map(([t,v,s,k])=><button key={t} className="ad-card" onClick={()=>go(k)}><span className="ad-card-ico"><Ico n={k}/></span><small>{t}</small><b>{v}</b><em>{s}</em></button>)}</div>
    <div className="ad-two">
      <section className="ad-panel"><h3>Applications · last 14 days</h3>
        <div className="ad-chart">{d.days.map((x:Any)=><div key={x.d} title={`${x.d}: ${x.n}`}><span style={{height:Math.max(3,x.n/max*100)+'%'}}><i>{x.n||''}</i></span><small>{x.d.slice(8)}</small></div>)}</div></section>
      <section className="ad-panel"><h3>Most applied jobs</h3>{d.topJobs.length?<ol className="ad-top">{d.topJobs.map((j:Any)=><li key={j.job_id}><span>{j.job_title}</span><b>{j.n}</b></li>)}</ol>:<p className="ad-muted">No applications yet.</p>}</section>
    </div>
    <section className="ad-panel"><div className="ad-row-head"><h3>Latest applications</h3><button className="ad-link" onClick={()=>go('apps')}>View all →</button></div>
      {d.recent.length?<table className="ad-table"><thead><tr><th>Candidate</th><th>Job</th><th className="hide-sm">City</th><th className="hide-sm">Date</th><th>Status</th></tr></thead><tbody>{d.recent.map((r:Any)=><tr key={r.ref}><td><b>{r.name}</b></td><td>{r.job_title}</td><td className="hide-sm">{r.city}</td><td className="hide-sm">{fmt(r.created,true)}</td><td><Badge s={r.status}/></td></tr>)}</tbody></table>:<p className="ad-muted">No applications yet. They will appear here as soon as candidates apply.</p>}</section>
  </>;
}

/* ---------- applications ---------- */
function Applications(){
  const [d,setD]=useState<Any|null>(null),[f,setF]=useState({job:'',status:'',q:''}),[sel,setSel]=useState<Any|null>(null),[msg,setMsg]=useState('');
  const qs=new URLSearchParams(Object.entries(f).filter(([,v])=>v)).toString();
  const load=useCallback(()=>api('?'+qs).then(setD).catch(e=>setMsg(e.message)),[qs]);
  useEffect(()=>{const t=setTimeout(load,250);return()=>clearTimeout(t)},[load]);
  const total=Object.values((d?.counts||{}) as Record<string,number>).reduce((a,b)=>a+b,0);
  return <>
    <div className="ad-tabs">{['',...APP_ST].map(s=><button key={s||'all'} className={f.status===s?'on':''} onClick={()=>setF({...f,status:s})}>{s||'All'}<b>{s?d?.counts?.[s]||0:total}</b></button>)}</div>
    <div className="ad-toolbar"><input className="ad-search" placeholder="Search name, phone, email, reference or city…" value={f.q} onChange={e=>setF({...f,q:e.target.value})}/>
      <select value={f.job} onChange={e=>setF({...f,job:e.target.value})}><option value="">All jobs</option>{d?.jobs?.map((j:Any)=><option key={j.job_id} value={j.job_id}>{j.job_title} ({j.n})</option>)}</select>
      <a className="ad-btn" href={'/api/admin/?format=csv&'+qs}>Export CSV</a></div>
    {!d?<p className="ad-muted">Loading…</p>:!d.rows.length?<div className="ad-empty">No applications match.</div>:
    <div className="ad-panel flush"><table className="ad-table click"><thead><tr><th>Candidate</th><th>Job</th><th className="hide-sm">Experience</th><th className="hide-sm">Received</th><th>CV</th><th>Status</th></tr></thead>
      <tbody>{d.rows.map((r:Any)=><tr key={r.id} onClick={()=>setSel(r)}><td><div className="ad-cand">{r.photo_file?<img src={'/api/admin/photo/'+r.ref+'/'} alt="" loading="lazy"/>:<span>{r.name.slice(0,1).toUpperCase()}</span>}<div><b>{r.name}</b><small>{r.phone} · {r.city}{r.gender?' · '+r.gender:''}</small></div></div></td><td>{r.job_title}<small>{r.employer}</small></td><td className="hide-sm">{r.experience||'—'}</td><td className="hide-sm">{fmt(r.created,true)}</td><td onClick={e=>e.stopPropagation()}>{r.cv_file?<a className="ad-mini" href={'/api/admin/cv/'+r.ref+'/?inline=1'} target="_blank" rel="noopener">View CV</a>:r.cv_link?<a className="ad-mini" href={r.cv_link} target="_blank" rel="noopener noreferrer">Online CV</a>:'—'}</td><td><Badge s={r.status}/></td></tr>)}</tbody></table></div>}
    {msg&&<p className="ad-err">{msg}</p>}
    {sel&&<Modal title={sel.name} onClose={()=>setSel(null)}>
      {sel.photo_file&&<a href={'/api/admin/photo/'+sel.ref+'/'} target="_blank" rel="noopener"><img className="ad-photo" src={'/api/admin/photo/'+sel.ref+'/'} alt={sel.name}/></a>}<div className="ad-quick"><a className="ad-btn" href={'tel:'+sel.phone}>Call</a><a className="ad-btn wa" href={wa(sel.phone)} target="_blank" rel="noopener">WhatsApp</a>{sel.email&&<a className="ad-btn" href={'mailto:'+sel.email}>Email</a>}{sel.cv_file&&<><a className="ad-btn primary" href={'/api/admin/cv/'+sel.ref+'/?inline=1'} target="_blank" rel="noopener">View CV</a><a className="ad-btn" href={'/api/admin/cv/'+sel.ref+'/'}>Download CV</a></>}{sel.cv_link&&<a className="ad-btn" href={sel.cv_link} target="_blank" rel="noopener noreferrer">Online CV</a>}</div>
      <dl className="ad-dl"><div><dt>Job</dt><dd><a href={'/vacancies/'+sel.job_id+'/'} target="_blank">{sel.job_title}</a> · {sel.employer}</dd></div><div><dt>Reference</dt><dd>{sel.ref}</dd></div><div><dt>Phone</dt><dd>{sel.phone}</dd></div><div><dt>Email</dt><dd>{sel.email||'—'}</dd></div><div><dt>City / area</dt><dd>{sel.city}</dd></div><div><dt>Gender</dt><dd>{sel.gender||'—'}</dd></div><div><dt>Experience</dt><dd>{sel.experience||'—'}</dd></div><div><dt>Received</dt><dd>{fmt(sel.created,true)}</dd></div></dl>
      {sel.message&&<blockquote className="ad-msg">{sel.message}</blockquote>}
      <form className="ad-form" onSubmit={async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);try{await api('',{action:'update',id:sel.id,status:fd.get('status'),notes:fd.get('notes')});setSel(null);load()}catch(x){setMsg((x as Error).message)}}}>
        <label className="ad-field">Status<select name="status" defaultValue={sel.status}>{APP_ST.map(s=><option key={s}>{s}</option>)}</select></label>
        <label className="ad-field">Private notes<textarea name="notes" rows={3} defaultValue={sel.notes} maxLength={2000} placeholder="e.g. Interview on Monday 11am"/></label>
        <div className="ad-actions"><button className="ad-btn primary">Save</button><button type="button" className="ad-btn danger" onClick={async()=>{if(!confirm('Delete this application and its CV permanently?'))return;await api('',{action:'delete',id:sel.id});setSel(null);load()}}>Delete</button></div></form>
    </Modal>}
  </>;
}

/* ---------- jobs ---------- */
const blank={title:'',companyName:'',sector:'Healthcare',city:'Islamabad',area:'',type:'Full-time',mode:'On-site',salaryMin:'',salaryMax:'',currency:'PKR',payPeriod:'month',vacancies:'1',experience:'',description:'',requirements:'',benefits:'',applyMethod:'url',applyUrl:'',applyEmail:'',deadline:new Date(Date.now()+30*86400000).toISOString().slice(0,10),companyId:''};
function JobEditor({job,employers,onClose,onSaved}:{job:Any|null;employers:Any[];onClose:()=>void;onSaved:()=>void}){
  const [j,setJ]=useState<Any>(job?{...blank,...job.job}:blank),[emp,setEmp]=useState(job?.employerKey||''),[edu,setEdu]=useState(job?.education||''),[addr,setAddr]=useState<Any>(job?.address||{}),[status,setStatus]=useState(job?.adminStatus||'published'),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  const set=(k:string)=>(e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>)=>setJ({...j,[k]:e.target.value});
  const F=({k,l,t='text',area=false,ph=''}:{k:string;l:string;t?:string;area?:boolean;ph?:string})=><label className="ad-field">{l}{area?<textarea rows={6} value={j[k]} onChange={set(k)} placeholder={ph}/>:<input type={t} value={j[k]} onChange={set(k)} placeholder={ph}/>}</label>;
  return <Modal title={job?'Edit job':'New job'} onClose={onClose} wide><form className="ad-form" onSubmit={async e=>{e.preventDefault();setBusy(true);setErr('');try{const e2=employers.find(x=>x.key===emp);await api('jobs',{action:'save',id:job?.id,job:{...j,companyName:e2?.name||j.companyName},employer:emp,education:edu,address:addr,status});onSaved()}catch(x){setErr((x as Error).message)}finally{setBusy(false)}}}>
    <div className="ad-grid">{F({k:'title',l:'Job title *',ph:'e.g. Home Nurse'})}
      <label className="ad-field">Employer *<select value={emp} onChange={e=>setEmp(e.target.value)}><option value="">— Other (type name below) —</option>{employers.map(x=><option key={x.key} value={x.key}>{x.name}</option>)}</select></label>
      {!emp&&F({k:'companyName',l:'Employer name *'})}
      <label className="ad-field">Sector<select value={j.sector} onChange={set('sector')}>{sectors.map(s=><option key={s}>{s}</option>)}</select></label>
      <label className="ad-field">Job type<select value={j.type} onChange={set('type')}>{jobTypes.map(s=><option key={s}>{s}</option>)}</select></label>
      <label className="ad-field">Work arrangement<select value={j.mode} onChange={set('mode')}>{workModes.map(s=><option key={s}>{s}</option>)}</select></label>
      {F({k:'city',l:'City *',ph:'Islamabad'})}{F({k:'area',l:'Area / location',ph:'e.g. G-11 or Client offices in Islamabad'})}
      {j.mode!=='Remote'&&<><label className="ad-field">Street address<input value={addr.streetAddress||''} onChange={e=>setAddr({...addr,streetAddress:e.target.value})}/></label><label className="ad-field">Postal code<input value={addr.postalCode||''} onChange={e=>setAddr({...addr,postalCode:e.target.value})} placeholder="44000"/></label></>}
      {F({k:'vacancies',l:'Openings',t:'number'})}{F({k:'deadline',l:'Closing date *',t:'date'})}
      {F({k:'salaryMin',l:'Salary from (PKR/month)',t:'number',ph:'Blank = Market competitive'})}{F({k:'salaryMax',l:'Salary to (PKR/month)',t:'number'})}
      <label className="ad-field">Education<input value={edu} onChange={e=>setEdu(e.target.value)} placeholder="e.g. BSc Nursing (PNMC registered)"/></label>{F({k:'experience',l:'Experience',ph:'e.g. 2 years in an ICU'})}</div>
    {F({k:'description',l:'Job description * (one point per line with •)',area:true})}
    {F({k:'requirements',l:'Requirements *',area:true})}
    {F({k:'benefits',l:'Benefits',area:true,ph:'e.g. Transport, meals, paid leave'})}
    <label className="ad-field">Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="published">Published (live)</option><option value="closed">Closed</option><option value="pending">Pending review</option><option value="rejected">Rejected</option></select></label>
    {err&&<p className="ad-err">{err}</p>}
    <div className="ad-actions"><button className="ad-btn primary" disabled={busy}>{busy?'Saving…':job?'Save changes':'Publish job'}</button><button type="button" className="ad-btn" onClick={onClose}>Cancel</button></div>
  </form></Modal>;
}
function Jobs({pendingOnly=false,onChange}:{pendingOnly?:boolean;onChange:()=>void}){
  const [jobs,setJobs]=useState<Any[]|null>(null),[emps,setEmps]=useState<Any[]>([]),[q,setQ]=useState(''),[st,setSt]=useState(''),[edit,setEdit]=useState<Any|null|undefined>(undefined),[msg,setMsg]=useState('');
  const load=useCallback(()=>{api('jobs').then(r=>setJobs(r.jobs)).catch(e=>setMsg(e.message));api('employers').then(r=>setEmps(r.employers)).catch(()=>{})},[]);
  useEffect(load,[load]);
  const act=async(id:string,body:object,confirmText='')=>{if(confirmText&&!confirm(confirmText))return;try{await api('jobs',{id,...body});load();onChange()}catch(e){setMsg((e as Error).message)}};
  const list=useMemo(()=>(jobs||[]).filter(j=>pendingOnly?j.adminStatus==='pending':j.adminStatus!=='pending').filter(j=>!st||(st==='expired'?j.status==='expired':j.adminStatus===st&&j.status!=='expired')).filter(j=>!q||(j.job.title+' '+j.job.companyName+' '+j.job.city).toLowerCase().includes(q.toLowerCase())),[jobs,q,st,pendingOnly]);
  const label=(j:Any)=>j.adminStatus==='published'&&j.status==='expired'?'expired':j.adminStatus;
  return <>
    {!pendingOnly&&<div className="ad-toolbar"><input className="ad-search" placeholder="Search jobs…" value={q} onChange={e=>setQ(e.target.value)}/>
      <select value={st} onChange={e=>setSt(e.target.value)}><option value="">All statuses</option><option value="published">Published</option><option value="expired">Expired</option><option value="closed">Closed</option><option value="rejected">Rejected</option></select>
      <button className="ad-btn primary" onClick={()=>setEdit(null)}><Ico n="plus"/>New job</button></div>}
    {pendingOnly&&<p className="ad-muted">Jobs submitted by employers through “Post a job”. Check the details and contact the employer, then approve to publish or reject.</p>}
    {!jobs?<p className="ad-muted">Loading…</p>:!list.length?<div className="ad-empty">{pendingOnly?'No job requests waiting. 🎉':'No jobs match.'}</div>:
    pendingOnly?<div className="ad-req">{list.map(j=><article key={j.id} className="ad-panel">
      <div className="ad-row-head"><div><h3>{j.job.title}</h3><p className="ad-muted">{j.job.companyName} · {j.job.city}{j.job.area?' · '+j.job.area:''} · {j.job.type} · submitted {fmt(j.created,true)}</p></div><Badge s="pending"/></div>
      {j.submitter&&<p className="ad-contact">👤 <b>{j.submitter.name}</b> · <a href={'tel:'+j.submitter.phone}>{j.submitter.phone}</a> · <a href={wa(j.submitter.phone)} target="_blank" rel="noopener">WhatsApp</a>{j.submitter.email&&<> · <a href={'mailto:'+j.submitter.email}>{j.submitter.email}</a></>}</p>}
      <details><summary>Read full job</summary><p className="pre">{j.job.description}</p><h4>Requirements</h4><p className="pre">{j.job.requirements}</p>{j.job.benefits&&<><h4>Benefits</h4><p className="pre">{j.job.benefits}</p></>}<p className="ad-muted">Salary: {j.job.salaryMin||j.job.salaryMax?`PKR ${j.job.salaryMin}–${j.job.salaryMax}`:'Market competitive'} · Openings: {j.job.vacancies} · Closes {j.job.deadline}</p></details>
      <div className="ad-actions"><button className="ad-btn primary" onClick={()=>act(j.id,{action:'status',status:'published'})}>Approve & publish</button><button className="ad-btn" onClick={()=>setEdit(j)}>Edit first</button><button className="ad-btn danger" onClick={()=>act(j.id,{action:'status',status:'rejected'})}>Reject</button></div>
    </article>)}</div>:
    <div className="ad-panel flush"><table className="ad-table"><thead><tr><th>Job</th><th className="hide-sm">Location</th><th className="hide-sm">Closes</th><th>Applicants</th><th>Status</th><th></th></tr></thead>
      <tbody>{list.map(j=><tr key={j.id}><td><b>{j.job.title}</b><small>{j.job.companyName} · {j.job.type}</small></td><td className="hide-sm">{j.job.mode==='Remote'?'Remote':j.job.city}</td><td className="hide-sm">{j.job.deadline||'—'}</td><td>{j.applications}</td><td><Badge s={label(j)}/></td>
        <td className="ad-row-actions"><a className="ad-mini" href={'/vacancies/'+j.id+'/'} target="_blank" title="View"><Ico n="ext"/></a><button className="ad-mini" onClick={()=>setEdit(j)}>Edit</button>
          {j.adminStatus==='published'?<button className="ad-mini" onClick={()=>act(j.id,{action:'status',status:'closed'})}>Close</button>:<button className="ad-mini" onClick={()=>act(j.id,{action:'status',status:'published'})}>Publish</button>}
          <button className="ad-mini danger" onClick={()=>act(j.id,{action:'delete'},`Delete “${j.job.title}” permanently? Its applications are kept.`)}>Delete</button></td></tr>)}</tbody></table></div>}
    {msg&&<p className="ad-err">{msg}</p>}
    {edit!==undefined&&<JobEditor job={edit} employers={emps} onClose={()=>setEdit(undefined)} onSaved={()=>{setEdit(undefined);load();onChange()}}/>}
  </>;
}

/* ---------- employers ---------- */
function Employers(){
  const [list,setList]=useState<Any[]|null>(null),[edit,setEdit]=useState<Any|null|undefined>(undefined),[err,setErr]=useState('');
  const load=useCallback(()=>{api('employers').then(r=>setList(r.employers)).catch(e=>setErr(e.message))},[]);useEffect(load,[load]);
  return <>
    <div className="ad-toolbar"><p className="ad-muted" style={{margin:0,flex:1}}>Employer details appear on job pages and in Google job results.</p><button className="ad-btn primary" onClick={()=>setEdit(null)}><Ico n="plus"/>Add employer</button></div>
    {!list?<p className="ad-muted">Loading…</p>:<div className="ad-emps">{list.map(e=><article key={e.key} className="ad-panel ad-emp"><div className="ad-emp-logo">{e.logo?<img src={e.logo} alt=""/>:<span>{e.name.slice(0,1)}</span>}</div>
      <div><h3>{e.about?.length?<a href={"/companies/"+e.key+"/"} target="_blank">{e.name}</a>:e.name}</h3><p className="ad-muted">{[e.streetAddress,e.addressLocality].filter(Boolean).join(', ')||'No address'}</p><p className="ad-muted">{e.jobs} job{e.jobs===1?'':'s'}</p></div>
      <div className="ad-actions"><button className="ad-mini" onClick={()=>setEdit(e)}>Edit</button><button className="ad-mini danger" onClick={async()=>{if(!confirm(`Delete ${e.name}?`))return;try{await api('employers',{action:'delete',key:e.key});load()}catch(x){alert((x as Error).message)}}}>Delete</button></div></article>)}</div>}
    {err&&<p className="ad-err">{err}</p>}
    {edit!==undefined&&<Modal title={edit?'Edit employer':'Add employer'} onClose={()=>setEdit(undefined)}><form className="ad-form" onSubmit={async ev=>{ev.preventDefault();const fd=Object.fromEntries(new FormData(ev.currentTarget));try{await api('employers',{action:'save',key:edit?.key,...fd});setEdit(undefined);load()}catch(x){setErr((x as Error).message)}}}>
      <label className="ad-field">Company name *<input name="name" defaultValue={edit?.name} required/></label>
      <div className="ad-grid"><label className="ad-field">Industry<input name="industry" defaultValue={edit?.industry} placeholder="e.g. Hospital & healthcare"/></label><label className="ad-field">Type<select name="type" defaultValue={edit?.type||""}><option value="">Company</option><option value="Hospital">Hospital</option></select></label><label className="ad-field">Area<input name="area" defaultValue={edit?.area} placeholder="e.g. F-10 Markaz"/></label></div><label className="ad-field">Tagline<input name="tagline" defaultValue={edit?.tagline} maxLength={160}/></label><label className="ad-field">About (one paragraph per line — needed for a public profile page)<textarea name="about" rows={5} defaultValue={(edit?.about||[]).join("\n")}/></label><label className="ad-field">Services / departments (one per line)<textarea name="services" rows={4} defaultValue={(edit?.services||[]).join("\n")}/></label><label className="ad-field">Logo image URL<input name="logo" type="url" defaultValue={edit?.logo} placeholder="https://…/logo.png"/></label>
      <label className="ad-field">Website (used only in Google job data)<input name="sameAs" type="url" defaultValue={edit?.sameAs} placeholder="Leave blank to hide"/></label>
      <div className="ad-grid"><label className="ad-field">Street address<input name="streetAddress" defaultValue={edit?.streetAddress}/></label><label className="ad-field">City<input name="addressLocality" defaultValue={edit?.addressLocality} placeholder="Rawalpindi"/></label><label className="ad-field">Postal code<input name="postalCode" defaultValue={edit?.postalCode}/></label></div>
      <div className="ad-actions"><button className="ad-btn primary">Save</button><button type="button" className="ad-btn" onClick={()=>setEdit(undefined)}>Cancel</button></div></form></Modal>}
  </>;
}

/* ---------- users & CVs ---------- */
function Users(){
  const [list,setList]=useState<Any[]|null>(null),[q,setQ]=useState(''),[err,setErr]=useState('');
  const load=useCallback(()=>{api('users').then(r=>setList(r.users)).catch(e=>setErr(e.message))},[]);useEffect(load,[load]);
  const shown=(list||[]).filter(u=>!q||(u.username+' '+u.name+' '+u.headline+' '+u.city).toLowerCase().includes(q.toLowerCase()));
  return <>
    <div className="ad-toolbar"><input className="ad-search" placeholder="Search users, names, headlines, cities…" value={q} onChange={e=>setQ(e.target.value)}/></div>
    {!list?<p className="ad-muted">Loading…</p>:!shown.length?<div className="ad-empty">No users yet.</div>:
    <div className="ad-panel flush"><table className="ad-table"><thead><tr><th>User</th><th className="hide-sm">CV</th><th className="hide-sm">Views</th><th className="hide-sm">Applied</th><th>Public</th><th></th></tr></thead>
      <tbody>{shown.map(u=><tr key={u.id}><td><b>{u.name||u.username}</b><small>@{u.username} · joined {fmt(u.created)}</small></td><td className="hide-sm">{u.hasCv?<>{u.headline||'—'}<small>{u.city} · {u.template}</small></>:<span className="ad-muted">No CV yet</span>}</td><td className="hide-sm">{u.views}</td><td className="hide-sm">{u.apps}</td>
        <td>{u.hasCv?<label className="ad-switch"><input type="checkbox" checked={u.published} onChange={async e=>{await api('users',{action:'publish',id:u.id,published:e.target.checked});load()}}/><span/></label>:'—'}</td>
        <td className="ad-row-actions">{u.hasCv&&u.published&&<a className="ad-mini" href={'/cv/'+u.username+'/'} target="_blank" title="View CV"><Ico n="ext"/></a>}<button className="ad-mini danger" onClick={async()=>{if(!confirm(`Delete user @${u.username} and their online CV?`))return;await api('users',{action:'delete',id:u.id});load()}}>Delete</button></td></tr>)}</tbody></table></div>}
    {err&&<p className="ad-err">{err}</p>}
  </>;
}


/* ---------- company updates ---------- */
function Updates({onChange}:{onChange:()=>void}){
  const [d,setD]=useState<Any|null>(null),[tab,setTab]=useState('pending'),[edit,setEdit]=useState<Any|null|undefined>(undefined),[err,setErr]=useState('');
  const load=useCallback(()=>{api('updates').then(setD).catch(e=>setErr(e.message))},[]);useEffect(load,[load]);
  const act=async(body:object,c='')=>{if(c&&!confirm(c))return;try{await api('updates',body);load();onChange()}catch(e){setErr((e as Error).message)}};
  const list=(d?.posts||[]).filter((p:Any)=>p.status===tab);
  const count=(s:string)=>(d?.posts||[]).filter((p:Any)=>p.status===s).length;
  return <>
    <div className="ad-toolbar"><div className="ad-tabs">{['pending','published','rejected'].map(t=><button key={t} className={tab===t?'on':''} onClick={()=>setTab(t)}>{t}<b>{count(t)}</b></button>)}</div><span style={{flex:1}}/><button className="ad-btn primary" onClick={()=>setEdit(null)}><Ico n="plus"/>New update</button></div>
    {!d?<p className="ad-muted">Loading…</p>:!list.length?<div className="ad-empty">{tab==='pending'?'No updates waiting for review.':'Nothing here.'}</div>:<div className="ad-req">{list.map((p:Any)=><article key={p.id} className="ad-panel">
      <div className="ad-row-head"><div><h3>{p.title}</h3><p className="ad-muted">{p.companyName} · {p.kind} · {fmt(p.created,true)}</p></div><Badge s={p.status==='pending'?'pending':p.status==='published'?'published':'rejected'}/></div>
      {p.author?.phone&&<p className="ad-contact">👤 <b>{p.author.name}</b>{p.author.role&&' · '+p.author.role} · <a href={'tel:'+p.author.phone}>{p.author.phone}</a> · <a href={wa(p.author.phone)} target="_blank" rel="noopener">WhatsApp</a>{p.author.email&&<> · <a href={'mailto:'+p.author.email}>{p.author.email}</a></>}</p>}
      <details><summary>Read update</summary><p className="pre">{p.body}</p>{p.image&&<p className="ad-muted">Image: {p.image}</p>}{p.link&&<p className="ad-muted">Link: {p.link}</p>}</details>
      <div className="ad-actions">{p.status!=='published'&&<button className="ad-btn primary" onClick={()=>act({action:'status',id:p.id,status:'published'})}>Approve & publish</button>}{p.status==='published'&&<a className="ad-btn" href={'/updates/'+p.slug+'/'} target="_blank">View</a>}<button className="ad-btn" onClick={()=>setEdit(p)}>Edit</button>{p.status!=='rejected'&&<button className="ad-btn danger" onClick={()=>act({action:'status',id:p.id,status:'rejected'})}>{p.status==='published'?'Unpublish':'Reject'}</button>}<button className="ad-btn danger" onClick={()=>act({action:'delete',id:p.id},'Delete this update permanently?')}>Delete</button></div>
    </article>)}</div>}
    {err&&<p className="ad-err">{err}</p>}
    {edit!==undefined&&<Modal title={edit?'Edit update':'New update'} onClose={()=>setEdit(undefined)} wide><form className="ad-form" onSubmit={async ev=>{ev.preventDefault();const f=Object.fromEntries(new FormData(ev.currentTarget));try{await api('updates',{action:'save',id:edit?.id,...f});setEdit(undefined);load();onChange()}catch(x){setErr((x as Error).message)}}}>
      <div className="ad-grid"><label className="ad-field">Company *<select name="employer" defaultValue={edit?.employer||''} required><option value="">Choose…</option>{d?.companies?.map((c:Any)=><option key={c.key} value={c.key}>{c.name}</option>)}</select></label>
        <label className="ad-field">Type<select name="kind" defaultValue={edit?.kind||'news'}><option value="news">News</option><option value="hiring">Hiring</option><option value="event">Event</option><option value="achievement">Achievement</option><option value="announcement">Announcement</option></select></label>
        <label className="ad-field">Status<select name="status" defaultValue={edit?.status||'published'}><option value="published">Published</option><option value="pending">Pending</option><option value="rejected">Rejected</option></select></label></div>
      <label className="ad-field">Title *<input name="title" defaultValue={edit?.title} maxLength={140} required/></label>
      <label className="ad-field">Update * (blank line between paragraphs)<textarea name="body" rows={8} defaultValue={edit?.body} required/></label>
      <div className="ad-grid"><label className="ad-field">Image URL<input name="image" defaultValue={edit?.image}/></label><label className="ad-field">Link (URL or /path)<input name="link" defaultValue={edit?.link}/></label></div>
      <div className="ad-actions"><button className="ad-btn primary">Save</button><button type="button" className="ad-btn" onClick={()=>setEdit(undefined)}>Cancel</button></div></form></Modal>}
  </>;
}
/* ---------- shell ---------- */
const NAV:[string,string][]=[['dashboard','Dashboard'],['apps','Applications'],['jobs','Jobs'],['requests','Job requests'],['updates','Company updates'],['employers','Employers'],['users','Users & CVs']];
export default function Admin(){
  const [state,setState]=useState<'loading'|'login'|'off'|'in'>('loading'),[tab,setTab]=useState('dashboard'),[menu,setMenu]=useState(false),[badges,setBadges]=useState<Any>({});
  const check=useCallback(()=>api('?status=new').then(r=>setState(!r.enabled?'off':r.admin?'in':'login')).catch(()=>setState('login')),[]);
  const refreshBadges=useCallback(()=>api('stats').then(s=>setBadges({apps:s.newApplications,requests:s.pendingJobs,updates:s.pendingPosts})).catch(()=>{}),[]);
  useEffect(()=>{check();const h=()=>setTab((location.hash.slice(1)||'dashboard'));h();addEventListener('hashchange',h);return()=>removeEventListener('hashchange',h)},[check]);
  useEffect(()=>{if(state==='in')refreshBadges()},[state,tab,refreshBadges]);
  const go=(t:string)=>{location.hash=t;setMenu(false)};
  if(state==='loading')return <div className="ad-login"><p className="ad-muted">Loading…</p></div>;
  if(state!=='in')return <Login enabled={state!=='off'} onDone={check}/>;
  const title=NAV.find(n=>n[0]===tab)?.[1]||'Dashboard';
  return <div className={'ad-shell'+(menu?' menu-open':'')}>
    <aside className="ad-side"><div className="ad-brand">hirestaff<span>✦</span><small>ADMIN</small></div>
      <nav>{NAV.map(([k,l])=><button key={k} className={tab===k?'on':''} onClick={()=>go(k)}><Ico n={k}/>{l}{badges[k]?<b>{badges[k]}</b>:null}</button>)}</nav>
      <div className="ad-side-foot"><a href="/" target="_blank"><Ico n="ext"/>View website</a><button onClick={async()=>{await api('',{action:'logout'});check()}}><Ico n="out"/>Log out</button></div></aside>
    <div className="ad-scrim" onClick={()=>setMenu(false)}/>
    <main className="ad-main"><header className="ad-head"><button className="ad-icon ad-burger" onClick={()=>setMenu(!menu)} aria-label="Menu"><Ico n="menu"/></button><h1>{title}</h1></header>
      <div className="ad-content">{tab==='apps'?<Applications/>:tab==='jobs'?<Jobs onChange={refreshBadges}/>:tab==='requests'?<Jobs pendingOnly onChange={refreshBadges}/>:tab==='updates'?<Updates onChange={refreshBadges}/>:tab==='employers'?<Employers/>:tab==='users'?<Users/>:<Dashboard go={go}/>}</div></main>
  </div>;
}
