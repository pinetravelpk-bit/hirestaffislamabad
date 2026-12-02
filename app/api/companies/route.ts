import {employerMap,allJobs} from '../../../lib/jobs';
export const runtime='nodejs';export const dynamic='force-dynamic';
// Company directory used by the theme's /companies/ page.
export function GET(){
  const emp=employerMap();const jobs=allJobs().filter(j=>j.status==='published');
  const profiles=Object.entries(emp).filter(([,e])=>e.about?.length).map(([k,e])=>({id:k,name:e.name,tagline:e.tagline||'',industry:e.industry||'Employer',city:e.city||e.addressLocality||'',size:'',logo:e.logo||'',accent:'#bb3c20',roles:jobs.filter(j=>j.employerKey===k).length,status:'published'}))
    .sort((a,b)=>b.roles-a.roles||a.name.localeCompare(b.name));
  return Response.json({profiles},{headers:{'Cache-Control':'public, max-age=60'}});
}
export function POST(){return Response.json({error:'Company profiles are managed by the Hirestaff team.'},{status:403})}
