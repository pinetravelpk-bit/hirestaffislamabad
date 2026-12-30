import fs from 'node:fs';
import path from 'node:path';
import {tokenOk} from '../../../lib/token';
import {mediaDir,SAFE} from '../../../lib/media';
export const runtime='nodejs';export const dynamic='force-dynamic';
// Token-protected upload of explainer videos: PUT /api/media/?path=videos/web/page-home.mp4 with the file as body.
export async function PUT(req:Request){
  if(!tokenOk(req))return Response.json({error:'Not found'},{status:404});
  const rel=new URL(req.url).searchParams.get('path')||'';
  if(!SAFE.test(rel))return Response.json({error:'Bad path'},{status:400});
  const buf=Buffer.from(await req.arrayBuffer());
  if(!buf.length||buf.length>60*1024*1024)return Response.json({error:'Bad size'},{status:400});
  const file=path.join(mediaDir(),rel);fs.mkdirSync(path.dirname(file),{recursive:true});
  const tmp=file+'.part';fs.writeFileSync(tmp,buf);fs.renameSync(tmp,file);
  return Response.json({ok:true,path:rel,bytes:buf.length});
}
