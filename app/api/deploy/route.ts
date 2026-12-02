import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {dataDir} from '../../../lib/db';
export const runtime='nodejs';export const dynamic='force-dynamic';

// Token-protected deploy control. GET: running commit + deploy log. POST: ask the server's
// deploy cron to rebuild from GitHub main within a minute. Disabled unless DEPLOY_TOKEN is set.
const LOG='/var/log/hirestaffislamabad-deploy.log';
function authorised(req:Request){
  const t=(process.env.DEPLOY_TOKEN||'').trim();if(t.length<24)return false;
  const got=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'').trim();
  const a=crypto.createHash('sha256').update(got).digest(),b=crypto.createHash('sha256').update(t).digest();
  return crypto.timingSafeEqual(a,b);
}
const no=()=>Response.json({error:'Not found'},{status:404});
function tail(file:string,lines:number){try{const s=fs.readFileSync(file,'utf8');return s.split('\n').slice(-lines).join('\n')}catch{return ''}}

export function GET(req:Request){
  if(!authorised(req))return no();
  let commit='unknown';try{commit=fs.readFileSync(path.join(process.cwd(),'.release'),'utf8').trim()}catch{}
  const pending=fs.existsSync(path.join(dataDir(),'deploy.request'));
  return Response.json({commit,pending,log:tail(LOG,120)},{headers:{'Cache-Control':'no-store'}});
}
export function POST(req:Request){
  if(!authorised(req))return no();
  fs.mkdirSync(dataDir(),{recursive:true});
  fs.writeFileSync(path.join(dataDir(),'deploy.request'),new Date().toISOString());
  return Response.json({ok:true,message:'Deploy requested; the server picks it up within a minute.'},{headers:{'Cache-Control':'no-store'}});
}
