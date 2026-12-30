import fs from 'node:fs';
import path from 'node:path';
import {dataDir} from './db';
import {abs} from './site';
// Explainer videos live in DATA_DIR/media (outside the git repo) and are served by /media/….
export const mediaDir=()=>path.join(dataDir(),'media');
export const SAFE=/^videos\/(web|tiktok|poster)\/[a-z0-9][a-z0-9-]{0,150}\.(mp4|jpg)$|^videos\/(manifest\.json|tiktok-all\.zip)$/;
export type VideoInfo={key:string;title:string;description:string;seconds:number;uploaded:string;kind:'page'|'job'|'company';url:string};
let cache:{at:number;data:Record<string,VideoInfo>}|null=null;
export function manifest():Record<string,VideoInfo>{
  if(cache&&Date.now()-cache.at<30000)return cache.data;
  let data:Record<string,VideoInfo>={};
  try{data=JSON.parse(fs.readFileSync(path.join(mediaDir(),'videos/manifest.json'),'utf8'))}catch{}
  cache={at:Date.now(),data};return data;
}
export function video(key:string){
  const v=manifest()[key];if(!v)return null;
  return {...v,web:`/media/videos/web/${key}.mp4`,tiktok:`/media/videos/tiktok/${key}.mp4`,poster:`/media/videos/poster/${key}.jpg`,tiktokPoster:`/media/videos/poster/${key}-tt.jpg`};
}
export function videoSchema(key:string,pageUrl:string){
  const v=video(key);if(!v)return null;
  return {'@type':'VideoObject',name:v.title,description:v.description,thumbnailUrl:[abs(v.poster)],uploadDate:v.uploaded,duration:`PT${Math.round(v.seconds)}S`,contentUrl:abs(v.web),embedUrl:pageUrl,inLanguage:'en-PK',publisher:{'@type':'Organization',name:'Hirestaff Islamabad',url:abs('/')}};
}
