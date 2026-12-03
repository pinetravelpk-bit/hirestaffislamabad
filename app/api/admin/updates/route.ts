import {guard,ok,bad} from '../../../../lib/admin';
import {ensureSeeded,employerMap} from '../../../../lib/jobs';
import {KINDS,slugify} from '../../../../lib/posts';
export const runtime='nodejs';export const dynamic='force-dynamic';
const s=(v:unknown,m:number)=>typeof v==='string'?v.trim().slice(0,m):'';
const url=(v:unknown)=>{const x=s(v,500);if(!x)return '';if(x.startsWith('/'))return x;try{const u=new URL(x);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
export async function GET(req:Request){
  const g=await guard(req);if(g)return g;const emp=employerMap();
  const posts=(ensureSeeded().prepare('SELECT * FROM posts ORDER BY created DESC LIMIT 1000').all() as Record<string,string>[]).map(p=>({...p,companyName:emp[p.employer]?.name||p.employer,author:p.author&&p.author.startsWith('{')?JSON.parse(p.author):{name:p.author}}));
  const companies=Object.entries(emp).map(([k,e])=>({key:k,name:e.name})).sort((a,b)=>a.name.localeCompare(b.name));
  return ok({posts,companies});
}
export async function POST(req:Request){
  const g=await guard(req,true);if(g)return g;
  let b:Record<string,unknown>;try{b=await req.json()}catch{return bad('Invalid request.')}
  const db=ensureSeeded();const id=Number(b.id)||0,action=s(b.action,20),now=new Date().toISOString();
  if(action==='save'){
    const employer=s(b.employer,40);if(!employerMap()[employer])return bad('Choose a company.');
    const title=s(b.title,140),body=s(b.body,5000),kind=KINDS.includes(s(b.kind,20) as typeof KINDS[number])?s(b.kind,20):'news',status=['published','pending','rejected'].includes(s(b.status,20))?s(b.status,20):'published';
    if(title.length<5||body.length<20)return bad('Add a title and some text.');
    if(id){db.prepare("UPDATE posts SET employer=?,kind=?,title=?,body=?,image=?,link=?,status=?,published_at=CASE WHEN ?='published' AND published_at='' THEN ? ELSE published_at END WHERE id=?").run(employer,kind,title,body,url(b.image),url(b.link),status,status,now.slice(0,10),id);return ok({ok:true})}
    let slug=slugify(title),k=2;while(db.prepare('SELECT 1 FROM posts WHERE slug=?').get(slug))slug=slugify(title)+'-'+k++;
    db.prepare('INSERT INTO posts(slug,employer,kind,title,body,image,link,status,author,created,published_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(slug,employer,kind,title,body,url(b.image),url(b.link),status,'Hirestaff Islamabad',now,status==='published'?now.slice(0,10):'');
    return ok({ok:true,slug});
  }
  if(action==='status'){const st=s(b.status,20);if(!['published','pending','rejected'].includes(st))return bad('Invalid status.');db.prepare("UPDATE posts SET status=?,published_at=CASE WHEN ?='published' AND published_at='' THEN ? ELSE published_at END WHERE id=?").run(st,st,now.slice(0,10),id);return ok({ok:true})}
  if(action==='delete'){db.prepare('DELETE FROM posts WHERE id=?').run(id);return ok({ok:true})}
  return bad('Unknown action.');
}
