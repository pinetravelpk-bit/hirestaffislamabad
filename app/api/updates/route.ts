import {publishedPosts,KINDS,slugify} from '../../../lib/posts';
import {ensureSeeded,employerMap} from '../../../lib/jobs';
import {sameOrigin,limited} from '../../../lib/auth';
export const runtime='nodejs';export const dynamic='force-dynamic';
const s=(v:unknown,m:number)=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,m):'';
const url=(v:unknown)=>{const x=s(v,500);if(!x)return '';try{const u=new URL(x);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
export function GET(req:Request){
  const company=new URL(req.url).searchParams.get('company')||'';
  const companies=Object.entries(employerMap()).filter(([,e])=>e.about?.length).map(([k,e])=>({key:k,name:e.name})).sort((a,b)=>a.name.localeCompare(b.name));
  return Response.json({posts:publishedPosts(company,60),companies},{headers:{'Cache-Control':'public, max-age=60'}});
}
// Companies submit updates; they are published after admin review.
export async function POST(req:Request){
  const no=(error:string,status=400)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
  if(!sameOrigin(req))return no('Request blocked.',403);
  if(limited(req,'post-update',5,3600000))return no('Too many submissions. Please try again later.',429);
  let b:Record<string,unknown>;try{b=await req.json()}catch{return no('Invalid request.')}
  if(s(b.website,50))return Response.json({ok:true});
  const employer=s(b.company,40);if(!employerMap()[employer])return no('Choose your company.');
  const title=s(b.title,140),body=s(b.body,5000),kind=KINDS.includes(s(b.kind,20) as typeof KINDS[number])?s(b.kind,20):'news';
  if(title.length<8)return no('Add a title of at least 8 characters.');
  if(body.length<60)return no('Write at least 60 characters in your update.');
  const author={name:s(b.name,100),role:s(b.role,100),phone:s(b.phone,30),email:s(b.email,150)};
  if(author.name.length<2||author.phone.replace(/\D/g,'').length<10)return no('Add your name and phone number so we can verify the update.');
  const db=ensureSeeded();let slug=slugify(title),k=2;while(db.prepare('SELECT 1 FROM posts WHERE slug=?').get(slug))slug=slugify(title)+'-'+k++;
  db.prepare("INSERT INTO posts(slug,employer,kind,title,body,image,link,status,author,created) VALUES(?,?,?,?,?,?,?,'pending',?,?)").run(slug,employer,kind,title,body,url(b.image),url(b.link),JSON.stringify(author),new Date().toISOString());
  return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}});
}
