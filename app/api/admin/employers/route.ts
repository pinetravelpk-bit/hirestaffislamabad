import {guard,ok,bad} from '../../../../lib/admin';
import {ensureSeeded} from '../../../../lib/jobs';
export const runtime='nodejs';export const dynamic='force-dynamic';
const s=(v:unknown,m=300)=>typeof v==='string'?v.trim().slice(0,m):'';
const url=(v:unknown)=>{const x=s(v,500);if(!x)return '';try{const u=new URL(x);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};

export async function GET(req:Request){
  const g=await guard(req);if(g)return g;
  const db=ensureSeeded();
  const jobs=Object.fromEntries((db.prepare('SELECT employer,COUNT(*) n FROM jobs GROUP BY employer').all() as {employer:string;n:number}[]).map(r=>[r.employer,Number(r.n)]));
  const rows=(db.prepare('SELECT key,data FROM employers ORDER BY key').all() as {key:string;data:string}[]).map(r=>({key:r.key,...JSON.parse(r.data),jobs:jobs[r.key]||0}));
  return ok({employers:rows});
}
export async function POST(req:Request){
  const g=await guard(req,true);if(g)return g;
  let b:Record<string,unknown>;try{b=await req.json()}catch{return bad('Invalid request.')}
  const db=ensureSeeded();const action=s(b.action,20);
  if(action==='save'){
    const name=s(b.name,150);if(name.length<2)return bad('Add the employer name.');
    let key=s(b.key,40).toLowerCase().replace(/[^a-z0-9-]/g,'');
    if(!key){key=name.toLowerCase().replace(/[^a-z0-9]+/g,'').slice(0,30)||'employer';let k=2,base=key;while(db.prepare('SELECT 1 FROM employers WHERE key=?').get(key))key=base+k++}
    const list=(v:unknown,m:number)=>s(v,m*200).split('\n').map(x=>x.trim()).filter(Boolean).slice(0,m);
    const data={name,sameAs:url(b.sameAs),logo:url(b.logo),streetAddress:s(b.streetAddress,200),addressLocality:s(b.addressLocality,100),postalCode:s(b.postalCode,12),applyUrl:'',industry:s(b.industry,80),type:s(b.type,20)==='Hospital'?'Hospital':'',tagline:s(b.tagline,160),city:s(b.addressLocality,100),area:s(b.area,80),about:list(b.about,6),services:list(b.services,15)};
    db.prepare('INSERT INTO employers(key,data,updated) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET data=excluded.data,updated=excluded.updated').run(key,JSON.stringify(data),new Date().toISOString());
    // keep the company name shown on its jobs in sync
    for(const r of db.prepare('SELECT id,data FROM jobs WHERE employer=?').all(key) as {id:string;data:string}[]){const d=JSON.parse(r.data);d.job.companyName=name;db.prepare('UPDATE jobs SET data=? WHERE id=?').run(JSON.stringify(d),r.id)}
    return ok({ok:true,key});
  }
  if(action==='delete'){
    const key=s(b.key,40);const n=Number((db.prepare('SELECT COUNT(*) n FROM jobs WHERE employer=?').get(key) as {n:number}).n);
    if(n)return bad(`This employer has ${n} job(s). Move or delete those jobs first.`);
    db.prepare('DELETE FROM employers WHERE key=?').run(key);return ok({ok:true});
  }
  return bad('Unknown action.');
}
