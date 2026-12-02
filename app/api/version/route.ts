import fs from 'node:fs';
import path from 'node:path';
export const runtime='nodejs';export const dynamic='force-dynamic';
// Which git commit this server is running (written by deploy/pull-deploy.sh), for deploy checks.
export function GET(){
  let commit='unknown';try{commit=fs.readFileSync(path.join(process.cwd(),'.release'),'utf8').trim()}catch{}
  return Response.json({commit,short:commit.slice(0,7),started:startedAt},{headers:{'Cache-Control':'no-store'}});
}
const startedAt=new Date().toISOString();
