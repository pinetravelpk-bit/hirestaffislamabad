import fs from 'node:fs';
import path from 'node:path';
import {getDb,dataDir} from '../../../../../lib/db';
import {isAdmin} from '../../../../../lib/admin';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const TYPES:Record<string,string>={pdf:'application/pdf',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};

export async function GET(req:Request,{params}:{params:Promise<{ref:string}>}){
  if(!await isAdmin())return new Response('Not found',{status:404});
  const {ref}=await params;
  const r=getDb().prepare('SELECT cv_file,name FROM applications WHERE ref=?').get(ref) as {cv_file:string;name:string}|undefined;
  if(!r?.cv_file||!/^HS-[\dA-Z-]+\.(pdf|docx?)$/.test(r.cv_file))return new Response('Not found',{status:404});
  const file=path.join(dataDir(),'cvs',r.cv_file);if(!fs.existsSync(file))return new Response('Not found',{status:404});
  const ext=r.cv_file.split('.').pop()!;const safe=(r.name.replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'')||'candidate')+'-CV.'+ext;
  return new Response(fs.readFileSync(file),{headers:{'Content-Type':TYPES[ext],'Content-Disposition':`${new URL(req.url).searchParams.get('inline')&&ext==='pdf'?'inline':'attachment'}; filename="${safe}"`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
