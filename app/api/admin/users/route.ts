import {guard,ok,bad} from '../../../../lib/admin';
import {getDb} from '../../../../lib/db';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(req:Request){
  const g=await guard(req);if(g)return g;
  const rows=getDb().prepare(`SELECT u.id,u.username,u.created,c.published,c.show_contact,c.views,c.updated,c.data,
    (SELECT COUNT(*) FROM applications a WHERE a.user_id=u.id) apps FROM users u LEFT JOIN cvs c ON c.user_id=u.id ORDER BY u.created DESC LIMIT 2000`).all() as Record<string,unknown>[];
  return ok({users:rows.map(r=>{let name='',headline='',city='',template='';if(r.data){try{const d=JSON.parse(String(r.data));name=d.name;headline=d.headline;city=d.city;template=d.template}catch{}}
    return {id:r.id,username:r.username,created:r.created,hasCv:!!r.data,published:!!r.published,views:Number(r.views||0),updated:r.updated,apps:Number(r.apps),name,headline,city,template}})});
}
export async function POST(req:Request){
  const g=await guard(req,true);if(g)return g;
  let b:Record<string,unknown>;try{b=await req.json()}catch{return bad('Invalid request.')}
  const db=getDb();const id=Number(b.id);
  if(b.action==='publish'){db.prepare('UPDATE cvs SET published=? WHERE user_id=?').run(b.published?1:0,id);return ok({ok:true})}
  if(b.action==='delete'){db.prepare('UPDATE applications SET user_id=NULL WHERE user_id=?').run(id);db.prepare('DELETE FROM users WHERE id=?').run(id);return ok({ok:true})}
  return bad('Unknown action.');
}
