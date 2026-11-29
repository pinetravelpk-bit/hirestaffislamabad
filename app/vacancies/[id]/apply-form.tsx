'use client';
import {useEffect,useRef,useState} from 'react';

export default function ApplyForm({jobId,title}:{jobId:string;title:string}){
  const [busy,setBusy]=useState(false),[err,setErr]=useState(''),[ref,setRef]=useState(''),[cvLink,setCvLink]=useState(''),[fileName,setFileName]=useState('');
  const form=useRef<HTMLFormElement>(null);
  useEffect(()=>{fetch('/api/account/',{cache:'no-store'}).then(r=>r.json()).then(s=>{if(s?.user&&s?.cv?.published)setCvLink(`${location.origin}/cv/${s.user.username}/`)}).catch(()=>{})},[]);
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setErr('');setBusy(true);
    try{
      const fd=new FormData(e.currentTarget);fd.set('job',jobId);
      const r=await fetch('/api/apply/',{method:'POST',body:fd});const b=await r.json().catch(()=>({error:'Something went wrong. Please try again.'}));
      if(!r.ok)throw new Error(b.error||'Could not send your application.');
      setRef(b.ref);form.current?.reset();setFileName('');
      document.getElementById('apply')?.scrollIntoView({behavior:'smooth',block:'start'});
    }catch(x){setErr(x instanceof Error?x.message:'Could not send your application.')}finally{setBusy(false)}
  }
  if(ref)return <div className="ap-done" role="status"><strong>Application sent ✓</strong><p>Thank you for applying for <b>{title}</b>. Your reference number is <b>{ref}</b>. Keep your phone on — if your profile matches, the hiring team will call or message you.</p><p className="nx-note">Applying is free. Never pay anyone to apply for a job.</p></div>;
  return <form ref={form} className="ap-form" onSubmit={submit} encType="multipart/form-data" noValidate>
    <div className="ap-grid">
      <label className="nx-field">Full name *<input name="name" autoComplete="name" required maxLength={100}/></label>
      <label className="nx-field">Phone / WhatsApp *<input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="03xx xxxxxxx" required maxLength={30}/></label>
      <label className="nx-field">Email<input name="email" type="email" autoComplete="email" maxLength={150}/></label>
      <label className="nx-field">City / area *<input name="city" autoComplete="address-level2" placeholder="e.g. G-11, Islamabad" required maxLength={100}/></label>
      <label className="nx-field">Experience<select name="experience" defaultValue=""><option value="">Select</option><option>Fresh / no experience</option><option>Less than 1 year</option><option>1–2 years</option><option>3–5 years</option><option>6–10 years</option><option>More than 10 years</option></select></label>
      <label className="nx-field">Online CV link<input name="cvLink" type="url" value={cvLink} onChange={e=>setCvLink(e.target.value)} placeholder="https://hirestaffislamabad.pk/cv/your-name/" maxLength={300}/></label>
    </div>
    <label className="ap-file">
      <input name="cv" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={e=>setFileName(e.target.files?.[0]?.name||'')}/>
      <span><b>{fileName||'Upload your CV'}</b><small>PDF or Word, up to 5 MB. Or use your online CV link above.</small></span>
    </label>
    <label className="nx-field">Short message<textarea name="message" rows={4} maxLength={3000} placeholder="Why are you a good fit? When can you start?"/></label>
    <input name="website" tabIndex={-1} autoComplete="off" className="ap-hp" aria-hidden="true"/>
    {err&&<p className="ap-err" role="alert">{err}</p>}
    <button className="nx-btn nx-dark nx-full" disabled={busy}>{busy?'Sending…':`Apply for ${title}`}</button>
    <p className="nx-note">No account needed. Don’t have a CV? <a href="/cv/">Make one free in 5 minutes</a>. Your details are shared only with the hiring team for this job.</p>
  </form>;
}
