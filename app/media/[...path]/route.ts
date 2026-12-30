import fs from 'node:fs';
import path from 'node:path';
import {mediaDir,SAFE} from '../../../lib/media';
export const runtime='nodejs';export const dynamic='force-dynamic';
const TYPES:Record<string,string>={'.mp4':'video/mp4','.jpg':'image/jpeg','.json':'application/json','.zip':'application/zip'};
// Public, range-capable file serving for explainer videos (needed for iPhone/Safari playback).
export async function GET(req:Request,{params}:{params:Promise<{path:string[]}>}){
  const rel=(await params).path.join('/');
  if(!SAFE.test(rel))return new Response('Not found',{status:404});
  const file=path.join(mediaDir(),rel);let st:fs.Stats;
  try{st=fs.statSync(file)}catch{return new Response('Not found',{status:404})}
  const ext=path.extname(file),size=st.size;
  const dl=new URL(req.url).searchParams.has('download');
  const base:Record<string,string>={'Content-Type':TYPES[ext]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':ext==='.json'?'no-store':'public, max-age=86400','Last-Modified':st.mtime.toUTCString()};
  if(dl)base['Content-Disposition']=`attachment; filename="hirestaffislamabad-${path.basename(file)}"`;
  const m=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'');
  const stream=(s:number,e:number)=>new ReadableStream({start(c){const r=fs.createReadStream(file,{start:s,end:e});r.on('data',d=>c.enqueue(new Uint8Array(d as Buffer)));r.on('end',()=>c.close());r.on('error',err=>c.error(err))}});
  if(m&&(m[1]||m[2])){
    let s=m[1]?Number(m[1]):size-Number(m[2]),e=m[1]&&m[2]?Number(m[2]):size-1;
    if(s<0)s=0;if(e>=size)e=size-1;
    if(s>e||s>=size)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}});
    return new Response(stream(s,e),{status:206,headers:{...base,'Content-Range':`bytes ${s}-${e}/${size}`,'Content-Length':String(e-s+1)}});
  }
  return new Response(stream(0,size-1),{headers:{...base,'Content-Length':String(size)}});
}
export const HEAD=GET;
