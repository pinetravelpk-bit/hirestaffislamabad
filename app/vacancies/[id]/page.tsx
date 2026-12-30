import ExplainerVideo from '../../../components/explainer-video';
import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import {Header,Icon,Tag} from '../../next/ui';
import {jobById,jobPostingSchema} from '../../../lib/jobs';
import {salaryLabel,dateText} from '../../job-board/model';
import ApplyForm from './apply-form';
import {site,abs} from '../../../lib/site';
import {JsonLd} from '../../../lib/seo';
import '../../next/next.css';
import '../../job-board/jobs.css';
import './vacancy.css';

export const dynamic='force-dynamic';
export const runtime='nodejs';

export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
  const r=jobById((await params).id);if(!r)return {};
  const j=r.job,url=abs(`/vacancies/${r.id}/`);
  const title=`${j.title} Job in ${j.city} – ${j.companyName} | Hirestaff Islamabad`;
  const description=`${j.title} (${j.type}) at ${j.companyName}, ${j.city}. ${j.description.split('\n')[0]}`.slice(0,158);
  return {title:{absolute:title},description,alternates:{canonical:url},robots:r.status==='published'?{index:true,follow:true}:{index:false,follow:true},
    openGraph:{type:'website',title,description,url,siteName:site.name,images:[{url:abs('/opengraph-image/')}]},twitter:{card:'summary_large_image',title,description}};
}

export default async function Page({params}:{params:Promise<{id:string}>}){
  const r=jobById((await params).id);if(!r)notFound();
  const j=r.job,url=abs(`/vacancies/${r.id}/`),open=r.status==='published';
  const crumbs={'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:abs('/')},{'@type':'ListItem',position:2,name:'Find jobs',item:abs('/find-jobs/')},{'@type':'ListItem',position:3,name:j.title,item:url}]};
  const place=j.area?(j.area.includes(j.city)?j.area:`${j.area}, ${j.city}`):j.city;
  const lines=(s:string)=>s.split('\n').map(l=>l.trim()).filter(Boolean);
  const facts:[string,string][]=[['Employer',j.companyName],['Location',j.mode==='Remote'?place:`${place}, Pakistan`],['Job type',j.type],['Work arrangement',j.mode],['Sector',j.sector],['Openings',j.vacancies],['Salary',salaryLabel(j)||'Discussed at interview'],['Education',r.education||'—'],['Experience',j.experience||'—'],['Posted',dateText(r.publishedAt||'')],['Apply by',dateText(j.deadline)||'Open until filled']];
  return <div className="nx hb-app vc">
    <JsonLd data={[crumbs,...(open?[jobPostingSchema(r,url)]:[])]}/>
    <Header/>
    <main className="nx-container vc-main">
      <nav className="vc-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/find-jobs/">Find jobs</a> / <span aria-current="page">{j.title}</span></nav>
      <div className="vc-head">
        <div><p className="nx-kicker">{j.sector.toUpperCase()} · {j.city.toUpperCase()}</p><h1>{j.title}</h1><p className="vc-company">{r.employer?.about?.length?<a href={'/companies/'+r.employerKey+'/'}>{j.companyName}</a>:j.companyName} · {place}</p>
          <div className="hb-wrap"><Tag tone="lime">{j.type}</Tag><Tag>{j.mode}</Tag><Tag>{j.vacancies} opening{j.vacancies==='1'?'':'s'}</Tag></div></div>
        {open?<a className="nx-btn nx-dark" href="#apply">Apply now <Icon name="proof"/></a>:<span className="vc-closed">Applications closed</span>}
      </div>
      <div className="vc-grid">
        <article className="vc-body">
          {!open&&<p className="vc-closed-note">This vacancy is no longer accepting applications. <a href="/find-jobs/">See open jobs</a>.</p>}
          <h2>Job description</h2>
          {j.description.split(/\n{2,}/).map((par,i)=>{const ls=lines(par);const bullets=ls.filter(l=>l.startsWith('•'));return <div key={i}>{ls.filter(l=>!l.startsWith('•')).map((l,k)=><p key={k}>{l}</p>)}{bullets.length>0&&<ul>{bullets.map(b=><li key={b}>{b.replace(/^•\s*/,'')}</li>)}</ul>}</div>})}
          <h2>Requirements</h2>
          <ul>{lines(j.requirements).map(l=><li key={l}>{l.replace(/^•\s*/,'')}</li>)}</ul>
          {j.benefits&&<><h2>Benefits</h2><p>{j.benefits}</p></>}
          <ExplainerVideo k={'job-'+r.id} path={`/vacancies/${r.id}/`} heading={`${j.title}: the job in 20 seconds`} compact/>
          {open&&<section id="apply" className="ap-section"><h2>Apply for this job</h2><p>Send your application directly on Hirestaff Islamabad. It takes about two minutes.</p><ApplyForm jobId={r.id} title={j.title}/></section>}
          <p className="nx-note">Applying is free. Never pay anyone to apply for a job. Report suspicious requests to the Hirestaff team.</p>
        </article>
        <aside className="vc-facts"><h2>Job overview</h2><dl>{facts.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>{open&&<a className="nx-btn nx-dark nx-full" href="#apply" style={{marginBottom:10}}>Apply now</a>}<a className="nx-btn nx-outline nx-full" href="/cv/">Build a free CV first</a></aside>
      </div>
    </main>
  </div>;
}
