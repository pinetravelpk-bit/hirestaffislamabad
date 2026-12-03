import {guard,ok} from '../../../../lib/admin';
import {ensureSeeded,expired} from '../../../../lib/jobs';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(req:Request){
  const g=await guard(req);if(g)return g;
  const db=ensureSeeded();
  const n=(sql:string,...a:string[])=>Number((db.prepare(sql).get(...a) as {n:number}).n);
  const jobs=db.prepare("SELECT data,status FROM jobs").all() as {data:string;status:string}[];
  const open=jobs.filter(j=>j.status==='published'&&!expired(JSON.parse(j.data).job?.deadline||'')).length;
  const since=new Date(Date.now()-13*86400000).toISOString().slice(0,10);
  const byDay=Object.fromEntries((db.prepare("SELECT substr(created,1,10) d,COUNT(*) n FROM applications WHERE substr(created,1,10)>=? GROUP BY d").all(since) as {d:string;n:number}[]).map(r=>[r.d,Number(r.n)]));
  const days=Array.from({length:14},(_,i)=>{const d=new Date(Date.now()-(13-i)*86400000).toISOString().slice(0,10);return {d,n:byDay[d]||0}});
  return ok({
    applications:n('SELECT COUNT(*) n FROM applications'),newApplications:n("SELECT COUNT(*) n FROM applications WHERE status='new'"),
    today:n('SELECT COUNT(*) n FROM applications WHERE substr(created,1,10)=?',new Date().toISOString().slice(0,10)),
    openJobs:open,totalJobs:jobs.length,pendingJobs:jobs.filter(j=>j.status==='pending').length,
    users:n('SELECT COUNT(*) n FROM users'),cvs:n('SELECT COUNT(*) n FROM cvs WHERE published=1'),cvViews:n('SELECT COALESCE(SUM(views),0) n FROM cvs'),
    employers:n('SELECT COUNT(*) n FROM employers'),pendingPosts:n("SELECT COUNT(*) n FROM posts WHERE status='pending'"),posts:n("SELECT COUNT(*) n FROM posts WHERE status='published'"),days,
    recent:db.prepare('SELECT ref,name,job_title,city,status,created FROM applications ORDER BY created DESC LIMIT 8').all(),
    topJobs:db.prepare('SELECT job_id,job_title,COUNT(*) n FROM applications GROUP BY job_id ORDER BY n DESC LIMIT 6').all(),
  });
}
