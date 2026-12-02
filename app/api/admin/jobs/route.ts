import {guard,ok,bad} from '../../../../lib/admin';
import {adminJobs,ensureSeeded} from '../../../../lib/jobs';
import {normalizeJob,jobErrors} from '../../../job-board/model';
export const runtime='nodejs';export const dynamic='force-dynamic';
const STATUSES=['published','closed','pending','rejected'];
const s=(v:unknown,m=300)=>typeof v==='string'?v.trim().slice(0,m):'';

export async function GET(req:Request){
  const g=await guard(req);if(g)return g;
  const db=ensureSeeded();
  const counts=Object.fromEntries((db.prepare('SELECT job_id,COUNT(*) n FROM applications GROUP BY job_id').all() as {job_id:string;n:number}[]).map(r=>[r.job_id,Number(r.n)]));
  const jobs=adminJobs().map(j=>({id:j.id,job:j.job,status:j.status,adminStatus:j.adminStatus,source:j.source,submitter:j.submitter?JSON.parse(j.submitter):null,employerKey:j.employerKey,education:j.education,address:j.address,publishedAt:j.publishedAt,created:j.createdAt,applications:counts[j.id]||0}));
  return ok({jobs});
}

export async function POST(req:Request){
  const g=await guard(req,true);if(g)return g;
  let b:Record<string,unknown>;try{b=await req.json()}catch{return bad('Invalid request.')}
  const db=ensureSeeded();const action=s(b.action,20),id=s(b.id,90),now=new Date().toISOString();
  if(action==='save'){
    const employerKey=s(b.employer,40);const emp=employerKey?(db.prepare('SELECT data FROM employers WHERE key=?').get(employerKey) as {data:string}|undefined):undefined;
    const job=normalizeJob({...(b.job as object),...(emp?{companyName:JSON.parse(emp.data).name}:{})});
    // Admin posts apply on-site, so the external application fields are optional here.
    const errs=jobErrors({...job,applyMethod:'url',applyUrl:job.applyUrl||'https://hirestaffislamabad.pk/'}).filter(e=>!/application|closing date/i.test(e));
    if(!job.deadline)errs.push('Choose a closing date.');
    if(errs.length)return bad(errs.join(' '));
    const a=(b.address||{}) as Record<string,unknown>;
    const data={job,education:s(b.education,300),remoteCountry:'PK',address:job.mode==='Remote'?{}:{streetAddress:s(a.streetAddress,200),addressLocality:s(a.addressLocality,100)||job.city,addressRegion:s(a.addressRegion,100),postalCode:s(a.postalCode,12)}};
    const employer=emp?employerKey:'';const status=STATUSES.includes(s(b.status,20))?s(b.status,20):'published';
    if(id&&db.prepare('SELECT 1 FROM jobs WHERE id=?').get(id)){
      db.prepare("UPDATE jobs SET data=?,employer=?,status=?,published_at=CASE WHEN ?='published' AND published_at='' THEN ? ELSE published_at END,updated=? WHERE id=?").run(JSON.stringify(data),employer,status,status,now.slice(0,10),now,id);
      return ok({ok:true,id});
    }
    const base=(job.title+'-'+job.city).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'job';
    let nid=base;let k=2;while(db.prepare('SELECT 1 FROM jobs WHERE id=?').get(nid))nid=`${base}-${k++}`;
    db.prepare("INSERT INTO jobs(id,data,employer,status,source,published_at,created,updated) VALUES(?,?,?,?,'admin',?,?,?)").run(nid,JSON.stringify(data),employer,status,status==='published'?now.slice(0,10):'',now,now);
    return ok({ok:true,id:nid});
  }
  if(!db.prepare('SELECT 1 FROM jobs WHERE id=?').get(id))return bad('Job not found.',404);
  if(action==='status'){
    const st=s(b.status,20);if(!STATUSES.includes(st))return bad('Invalid status.');
    db.prepare("UPDATE jobs SET status=?,published_at=CASE WHEN ?='published' AND published_at='' THEN ? ELSE published_at END,updated=? WHERE id=?").run(st,st,now.slice(0,10),now,id);
    return ok({ok:true});
  }
  if(action==='delete'){db.prepare('DELETE FROM jobs WHERE id=?').run(id);return ok({ok:true})}
  return bad('Unknown action.');
}
