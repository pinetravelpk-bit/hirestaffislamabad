import {getDb} from '../../../lib/db';
import {body,json,limited,sameOrigin} from '../../../lib/auth';
import {adminEnabled,checkAdminPassword,clearAdmin,isAdmin,setAdmin} from '../../../lib/admin';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const STATUSES=['new','shortlisted','interview','rejected','hired'];
type Row=Record<string,string|number|null>;

export async function GET(req:Request){
  if(!adminEnabled())return json({enabled:false,admin:false});
  if(!await isAdmin())return json({enabled:true,admin:false});
  const u=new URL(req.url),job=u.searchParams.get('job')||'',status=u.searchParams.get('status')||'',q=(u.searchParams.get('q')||'').trim();
  const where:string[]=[],args:string[]=[];
  if(job){where.push('job_id=?');args.push(job)}
  if(STATUSES.includes(status)){where.push('status=?');args.push(status)}
  if(q){where.push('(name LIKE ? OR phone LIKE ? OR email LIKE ? OR ref LIKE ? OR city LIKE ?)');args.push(...Array(5).fill(`%${q}%`))}
  const db=getDb();
  const rows=db.prepare(`SELECT id,ref,job_id,job_title,employer,name,phone,email,city,gender,experience,message,cv_file,cv_name,cv_link,photo_file,status,notes,created FROM applications ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY created DESC LIMIT 1000`).all(...args) as Row[];
  if(u.searchParams.get('format')==='csv'){
    const cols=['ref','created','job_title','employer','name','gender','phone','email','city','experience','status','notes','cv_link','message'];
    const esc=(v:unknown)=>{const s=String(v??'');return /[",\n]/.test(s)||/^[=+\-@]/.test(s)?'"'+s.replace(/^([=+\-@])/,"'$1").replace(/"/g,'""')+'"':s};
    const csv='﻿'+[cols.join(','),...rows.map(r=>cols.map(c=>esc(r[c])).join(','))].join('\n');
    return new Response(csv,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="applications.csv"','Cache-Control':'private, no-store'}});
  }
  const counts=Object.fromEntries((db.prepare('SELECT status,COUNT(*) n FROM applications GROUP BY status').all() as {status:string;n:number}[]).map(r=>[r.status,Number(r.n)]));
  const jobs=db.prepare('SELECT job_id,job_title,COUNT(*) n FROM applications GROUP BY job_id ORDER BY n DESC').all();
  return json({enabled:true,admin:true,rows,counts,jobs});
}

export async function POST(req:Request){
  if(!sameOrigin(req))return json({error:'Request blocked.'},403);
  const b=await body(req);const action=String(b.action||'');
  if(action==='login'){
    if(limited(req,'admin',8,900000))return json({error:'Too many attempts. Try again later.'},429);
    if(!checkAdminPassword(String(b.password||'')))return json({error:'Wrong password.'},401);
    await setAdmin();return json({ok:true});
  }
  if(action==='logout'){await clearAdmin();return json({ok:true})}
  if(!await isAdmin())return json({error:'Please log in.'},401);
  if(action==='update'){
    const id=Number(b.id),status=String(b.status||''),notes=String(b.notes??'').slice(0,2000);
    if(!STATUSES.includes(status))return json({error:'Invalid status.'},400);
    getDb().prepare('UPDATE applications SET status=?,notes=? WHERE id=?').run(status,notes,id);
    return json({ok:true});
  }
  if(action==='delete'){
    const r=getDb().prepare('SELECT cv_file,photo_file FROM applications WHERE id=?').get(Number(b.id)) as {cv_file:string;photo_file:string}|undefined;
    if(r?.photo_file&&/^HS-[\dA-Z-]+\.(jpg|png|webp)$/.test(r.photo_file)){const fs=await import('node:fs'),path=await import('node:path'),{dataDir}=await import('../../../lib/db');try{fs.unlinkSync(path.join(dataDir(),'photos',r.photo_file))}catch{}}
    if(r?.cv_file&&/^HS-[\dA-Z-]+\.(pdf|docx?)$/.test(r.cv_file)){const fs=await import('node:fs'),path=await import('node:path'),{dataDir}=await import('../../../lib/db');try{fs.unlinkSync(path.join(dataDir(),'cvs',r.cv_file))}catch{}}
    getDb().prepare('DELETE FROM applications WHERE id=?').run(Number(b.id));return json({ok:true});
  }
  return json({error:'Unknown action.'},400);
}
