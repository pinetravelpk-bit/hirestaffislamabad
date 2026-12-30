import ExplainerVideo from '../../../components/explainer-video';
import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import {Header,Icon,Tag} from '../../next/ui';
import {allJobs,employerMap} from '../../../lib/jobs';
import {salaryLabel,dateText} from '../../job-board/model';
import {site,abs} from '../../../lib/site';
import {JsonLd} from '../../../lib/seo';
import {publishedPosts} from '../../../lib/posts';
import PostCard from '../../../components/post-card';
import '../../updates/updates.css';
import '../../next/next.css';
import '../../job-board/jobs.css';
import './company.css';

export const runtime='nodejs';
export const dynamic='force-dynamic';

function load(slug:string){const e=employerMap()[slug];if(!e||!e.about?.length)return null;return {e,jobs:allJobs().filter(j=>j.employerKey===slug&&j.status==='published')}}

export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const {slug}=await params;const d=load(slug);if(!d)return {};
  const {e,jobs}=d;const where=e.area?`${e.area}, ${e.city}`:e.city||'Pakistan';
  const title=`${e.name} Jobs & Company Profile${e.city&&e.city!=='Remote'&&e.city!=='Pakistan'?' – '+e.city:''} | Hirestaff Islamabad`;
  const description=`${e.name}: ${e.tagline||e.industry}. ${jobs.length?`${jobs.length} open job${jobs.length>1?'s':''}`:'Company profile'} in ${where}. Apply free on Hirestaff Islamabad.`.slice(0,158);
  const url=abs(`/companies/${slug}/`);
  return {title:{absolute:title},description,alternates:{canonical:url},openGraph:{type:'website',title,description,url,siteName:site.name,images:[{url:abs('/opengraph-image/')}]},twitter:{card:'summary_large_image',title,description}};
}

export default async function Page({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;const d=load(slug);if(!d)notFound();
  const {e,jobs}=d;const url=abs(`/companies/${slug}/`);
  const address=[e.streetAddress,e.city!=='Remote'&&e.city!=='Pakistan'?e.addressLocality||e.city:''].filter(Boolean).join(', ');
  const org:Record<string,unknown>={'@type':e.type==='Hospital'?'Hospital':'Organization','@id':url+'#org',name:e.name,description:e.about!.join(' '),url};
  if(address)org.address={'@type':'PostalAddress',streetAddress:e.streetAddress||undefined,addressLocality:e.addressLocality||e.city,postalCode:e.postalCode||undefined,addressCountry:'PK'};
  if(e.logo)org.logo=e.logo;if(e.sameAs)org.sameAs=e.sameAs;
  if(e.services?.length)org.knowsAbout=e.services;
  const ld=[org,{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:abs('/')},{'@type':'ListItem',position:2,name:'Companies',item:abs('/companies/')},{'@type':'ListItem',position:3,name:e.name,item:url}]},
    ...(jobs.length?[{'@type':'ItemList',name:`Open jobs at ${e.name}`,itemListElement:jobs.map((j,i)=>({'@type':'ListItem',position:i+1,url:abs(`/vacancies/${j.id}/`),name:j.job.title}))}]:[])];
  const posts=publishedPosts(slug,10);
  const openings=jobs.reduce((n,j)=>n+(Number(j.job.vacancies)||1),0);
  return <div className="nx hb-app cp">
    <JsonLd data={ld}/>
    <Header/>
    <main className="nx-container cp-main">
      <nav className="vc-crumbs cp-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/companies/">Companies</a> / <span aria-current="page">{e.name}</span></nav>
      <section className="cp-hero">
        <div className="cp-logo">{e.logo?<img src={e.logo} alt={e.name+' logo'}/>:<span>{e.name.replace(/[^A-Za-z]/g,'').slice(0,2).toUpperCase()}</span>}</div>
        <div><p className="nx-kicker">{(e.industry||'Employer').toUpperCase()}</p><h1>{e.name}</h1>{e.tagline&&<p className="cp-tagline">{e.tagline}</p>}
          <div className="hb-wrap">{address&&<Tag><Icon name="location"/>{address}</Tag>}<Tag tone="lime">{jobs.length} open job{jobs.length===1?'':'s'}{openings>jobs.length?` · ${openings} openings`:''}</Tag></div></div>
        {jobs.length>0&&<a className="nx-btn nx-dark" href="#jobs">See open jobs</a>}
      </section>
      <div className="cp-grid">
        <article>
          <h2>About {e.name}</h2>{e.about!.map((p,i)=><p key={i}>{p}</p>)}
          {e.services?.length?<><h2>Services & departments</h2><div className="cp-chips">{e.services.map(s=><span key={s}>{s}</span>)}</div></>:null}
          <ExplainerVideo k={'company-'+slug} path={`/companies/${slug}/`} heading={`${e.name} in 20 seconds`} compact/>
          <h2 id="jobs">Open jobs at {e.name}</h2>
          {jobs.length?<div className="cp-jobs">{jobs.map(j=><a key={j.id} href={`/vacancies/${j.id}/`} className="cp-job"><div><h3>{j.job.title}</h3><p>{j.job.type} · {j.job.mode==='Remote'?'Remote':j.job.city}{Number(j.job.vacancies)>1?` · ${j.job.vacancies} openings`:''}</p></div><div className="cp-job-side"><strong>{salaryLabel(j.job)}</strong><small>Apply by {dateText(j.job.deadline)}</small></div></a>)}</div>
          :<div className="cp-empty"><p>No open vacancies right now. New jobs appear here as soon as they are posted.</p><div className="hb-wrap"><a className="nx-btn nx-dark" href="/find-jobs/">Browse all jobs</a><a className="nx-btn nx-outline" href="/cv/">Get your CV ready</a></div></div>}
          <div className="cp-upd-head"><h2 id="updates">Latest updates</h2><a className="nx-btn nx-outline" href={`/updates/new/?company=${slug}`}>Share an update</a></div>
          {posts.length?<div className="up-list">{posts.map(p=><PostCard key={p.id} p={p} showCompany={false}/>)}</div>:<div className="cp-empty"><p>No updates from {e.name} yet. Works here? Share hiring news, events or achievements.</p></div>}
        </article>
        <aside className="cp-side"><h2>At a glance</h2><dl>
          <div><dt>Industry</dt><dd>{e.industry||'—'}</dd></div>
          <div><dt>Location</dt><dd>{address||(e.city==='Remote'?'Remote team':e.city)||'—'}</dd></div>
          <div><dt>Open jobs</dt><dd>{jobs.length}</dd></div>
          {openings>0&&<div><dt>Total openings</dt><dd>{openings}</dd></div>}
        </dl>
        <p className="nx-note">Profile compiled by Hirestaff Islamabad from public information. This is not an official page of {e.name.replace(/\.$/,'')}. Never pay anyone to apply for a job.</p></aside>
      </div>
    </main>
  </div>;
}
