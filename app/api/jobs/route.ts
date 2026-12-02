export const dynamic='force-dynamic';
export const runtime='nodejs';
import {openJobs,summary} from '../../../lib/jobs';
const json=(b:unknown,status=200)=>Response.json(b,{status,headers:{'Cache-Control':'public, max-age=60'}});
export function GET(req:Request){
  const u=new URL(req.url),p=u.searchParams;
  if(p.get('mine')||p.get('company'))return json({jobs:[],total:0,hasMore:false});
  const q=(p.get('q')||'').toLowerCase().slice(0,100),city=(p.get('city')||'').toLowerCase().slice(0,100),type=p.get('type')||'',mode=p.get('mode')||'';
  const page=Math.max(1,Math.min(100,parseInt(p.get('page')||'1')||1)),size=12;
  const list=openJobs().filter(r=>{const j=r.job;return (!q||[j.title,j.companyName,j.description,j.requirements,j.sector].join(' ').toLowerCase().includes(q))&&(!city||(j.city+' '+j.area).toLowerCase().includes(city))&&(!type||j.type===type)&&(!mode||j.mode===mode)})
    .sort((a,b)=>(b.publishedAt||'').localeCompare(a.publishedAt||''));
  return json({jobs:list.slice((page-1)*size,page*size).map(summary),total:list.length,hasMore:page*size<list.length});
}
// Employer job-post submissions: stored as pending until an admin approves them.
export async function POST(req:Request){
  const {sameOrigin,limited}=await import('../../../lib/auth');
  const {ensureSeeded}=await import('../../../lib/jobs');
  const {normalizeJob,jobErrors}=await import('../../job-board/model');
  const no=(error:string,status=400)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
  if(!sameOrigin(req))return no('Request blocked.',403);
  if(limited(req,'post-job',5,3600000))return no('Too many job posts from this connection. Please try again later.',429);
  let b:Record<string,unknown>;try{b=await req.json()}catch{return no('Invalid request.')}
  if(b.authorized!==true)return no('Confirm you are authorised to post this vacancy.');
  const job=normalizeJob(b.job);const errs=jobErrors(job);if(errs.length)return no(errs.join(' '));
  const c=(b.contact||{}) as Record<string,unknown>;const s=(v:unknown,m:number)=>typeof v==='string'?v.trim().slice(0,m):'';
  const contact={name:s(c.name,100),phone:s(c.phone,30),email:s(c.email,150)};
  if(contact.name.length<2||contact.phone.replace(/\D/g,'').length<10)return no('Add your name and phone number so our team can verify the vacancy.');
  const base=(job.title+'-'+job.city).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'job';
  const id=base+'-'+Math.random().toString(36).slice(2,7);const now=new Date().toISOString();
  ensureSeeded().prepare("INSERT INTO jobs(id,data,employer,status,source,submitter,published_at,created,updated) VALUES(?,?,'','pending','employer',?,'',?,?)").run(id,JSON.stringify({job}),JSON.stringify(contact),now,now);
  return Response.json({ok:true,id},{headers:{'Cache-Control':'no-store'}});
}
