import {ensureSeeded,employerMap} from './jobs';
export const KINDS=['news','hiring','event','achievement','announcement'] as const;
export type Post={id:number;slug:string;employer:string;kind:string;title:string;body:string;image:string;link:string;status:string;author:string;created:string;published_at:string;companyName?:string};
export function publishedPosts(employer='',limit=100):Post[]{
  const db=ensureSeeded();const emp=employerMap();
  const rows=(employer?db.prepare("SELECT * FROM posts WHERE status='published' AND employer=? ORDER BY published_at DESC,id DESC LIMIT ?").all(employer,limit):db.prepare("SELECT * FROM posts WHERE status='published' ORDER BY published_at DESC,id DESC LIMIT ?").all(limit)) as Post[];
  return rows.map(r=>({...r,companyName:emp[r.employer]?.name||r.employer}));
}
export function postBySlug(slug:string):Post|null{
  const r=ensureSeeded().prepare("SELECT * FROM posts WHERE slug=? AND status='published'").get(slug) as Post|undefined;
  return r?{...r,companyName:employerMap()[r.employer]?.name||r.employer}:null;
}
export const slugify=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'update';
export const kindLabel=(k:string)=>({news:'News',hiring:'Hiring',event:'Event',achievement:'Achievement',announcement:'Announcement'} as Record<string,string>)[k]||'Update';
