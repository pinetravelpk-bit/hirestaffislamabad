import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {getDb,dataDir} from '../../../lib/db';
import {currentUser,json,limited,sameOrigin} from '../../../lib/auth';
import {jobById} from '../../../lib/jobs';

export const runtime='nodejs';
export const dynamic='force-dynamic';

const MAX=5*1024*1024;
function cvType(b:Buffer):string{
  if(b.subarray(0,4).toString()==='%PDF')return 'pdf';
  if(b.subarray(0,4).equals(Buffer.from([0xd0,0xcf,0x11,0xe0])))return 'doc';
  if(b.subarray(0,4).equals(Buffer.from([0x50,0x4b,0x03,0x04])))return 'docx';
  return '';
}
const clean=(v:FormDataEntryValue|null,max:number)=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,max):'';

export async function POST(req:Request){
  if(!sameOrigin(req))return json({error:'Request blocked.'},403);
  if(limited(req,'apply',8,600000))return json({error:'Too many applications from this connection. Please try again later.'},429);
  let f:FormData;try{f=await req.formData()}catch{return json({error:'Could not read your application. Please try again.'},400)}
  if(clean(f.get('website'),100))return json({ok:true,ref:'HS-OK'}); // honeypot for bots
  const job=jobById(clean(f.get('job'),80));
  if(!job||job.status!=='published')return json({error:'This job is no longer accepting applications.'},400);
  const a={name:clean(f.get('name'),100),phone:clean(f.get('phone'),30),email:clean(f.get('email'),150),city:clean(f.get('city'),100),experience:clean(f.get('experience'),60),message:clean(f.get('message'),3000),cvLink:clean(f.get('cvLink'),300)};
  const errors:string[]=[];
  if(a.name.length<2)errors.push('Enter your full name.');
  if(a.phone.replace(/\D/g,'').length<10)errors.push('Enter a phone number we can call.');
  if(a.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email))errors.push('Enter a valid email or leave it blank.');
  if(!a.city)errors.push('Enter your city or area.');
  if(a.cvLink&&!/^https?:\/\/[^\s]+$/.test(a.cvLink))errors.push('Enter a valid CV link starting with https://');
  const file=f.get('cv');let buf:Buffer|null=null,ext='',orig='';
  if(file&&typeof file!=='string'&&file.size>0){
    if(file.size>MAX)errors.push('Your CV must be smaller than 5 MB.');
    else{buf=Buffer.from(await file.arrayBuffer());ext=cvType(buf);orig=file.name.slice(0,120);if(!ext)errors.push('Upload your CV as a PDF or Word (DOC/DOCX) file.')}
  }
  if(!buf&&!a.cvLink)errors.push('Attach your CV or add your online CV link.');
  if(errors.length)return json({error:errors.join(' ')},400);
  const db=getDb();
  if(db.prepare("SELECT 1 FROM applications WHERE job_id=? AND phone=? AND created>?").get(job.id,a.phone,new Date(Date.now()-86400000).toISOString()))return json({error:'You have already applied for this job in the last 24 hours.'},409);
  const ref='HS-'+new Date().toISOString().slice(2,10).replace(/-/g,'')+'-'+crypto.randomBytes(3).toString('hex').toUpperCase();
  let stored='';
  if(buf){const dir=path.join(dataDir(),'cvs');fs.mkdirSync(dir,{recursive:true});stored=`${ref}.${ext}`;fs.writeFileSync(path.join(dir,stored),buf,{mode:0o600})}
  const user=await currentUser();
  db.prepare('INSERT INTO applications(ref,job_id,job_title,employer,name,phone,email,city,experience,message,cv_file,cv_name,cv_link,user_id,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(ref,job.id,job.job.title,job.job.companyName,a.name,a.phone,a.email,a.city,a.experience,a.message,stored,orig,a.cvLink,user?.id??null,new Date().toISOString());
  return json({ok:true,ref});
}
