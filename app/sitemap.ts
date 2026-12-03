import type {MetadataRoute} from 'next';
import {site} from '../lib/site';
import {getDb} from '../lib/db';
import {openJobs,employerMap} from '../lib/jobs';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const d=new Date(site.updated);
  const pages=[['/',1],['/find-jobs/',.9],['/post-job/',.8],['/cv/',.8],['/companies/',.6],['/company-builder/',.6]].map(([p,priority])=>({url:site.url+p,lastModified:d,changeFrequency:'weekly' as const,priority:priority as number}));
  let cvs:MetadataRoute.Sitemap=[];
  try{cvs=(getDb().prepare('SELECT u.username,c.updated FROM cvs c JOIN users u ON u.id=c.user_id WHERE c.published=1 ORDER BY c.updated DESC LIMIT 5000').all() as {username:string;updated:string}[]).map(r=>({url:`${site.url}/cv/${r.username}/`,lastModified:new Date(r.updated),changeFrequency:'monthly' as const,priority:.5}))}catch{}
  const jobs=openJobs().map(j=>({url:`${site.url}/vacancies/${j.id}/`,lastModified:new Date(j.publishedAt||site.updated),changeFrequency:'daily' as const,priority:.7}));
  let companies:MetadataRoute.Sitemap=[];try{companies=Object.entries(employerMap()).filter(([,e])=>e.about?.length).map(([k])=>({url:`${site.url}/companies/${k}/`,lastModified:d,changeFrequency:'weekly' as const,priority:.6}))}catch{}
  let posts:MetadataRoute.Sitemap=[{url:`${site.url}/updates/`,lastModified:d,changeFrequency:'daily' as const,priority:.6}];try{const {publishedPosts}=await import('../lib/posts');posts=posts.concat(publishedPosts('',1000).map(p=>({url:`${site.url}/updates/${p.slug}/`,lastModified:new Date(p.published_at||site.updated),changeFrequency:'monthly' as const,priority:.5})))}catch{}
  return [...pages,...jobs,...companies,...posts,...cvs];
}
