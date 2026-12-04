import fs from 'node:fs';
import path from 'node:path';
import {getDb,dataDir} from '../../../../../lib/db';
import {isAdmin} from '../../../../../lib/admin';
export const runtime='nodejs';export const dynamic='force-dynamic';
const TYPES:Record<string,string>={jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
// Candidate photo, visible to admins only.
export async function GET(_:Request,{params}:{params:Promise<{ref:string}>}){
  if(!await isAdmin())return new Response('Not found',{status:404});
  const {ref}=await params;
  const r=getDb().prepare('SELECT photo_file FROM applications WHERE ref=?').get(ref) as {photo_file:string}|undefined;
  if(!r?.photo_file||!/^HS-[\dA-Z-]+\.(jpg|png|webp)$/.test(r.photo_file))return new Response('Not found',{status:404});
  const file=path.join(dataDir(),'photos',r.photo_file);if(!fs.existsSync(file))return new Response('Not found',{status:404});
  return new Response(fs.readFileSync(file),{headers:{'Content-Type':TYPES[r.photo_file.split('.').pop()!],'Cache-Control':'private, max-age=3600','X-Content-Type-Options':'nosniff'}});
}
