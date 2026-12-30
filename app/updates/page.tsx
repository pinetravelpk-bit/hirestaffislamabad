import ExplainerVideo from '../../components/explainer-video';
import type {Metadata} from 'next';
import {Header} from '../next/ui';
import PostCard from '../../components/post-card';
import {publishedPosts} from '../../lib/posts';
import {employerMap} from '../../lib/jobs';
import {site,abs} from '../../lib/site';
import {JsonLd} from '../../lib/seo';
import '../next/next.css';
import './updates.css';
export const runtime='nodejs';export const dynamic='force-dynamic';
export const metadata:Metadata={title:{absolute:'Company Updates & Hiring News – Islamabad & Pakistan | Hirestaff Islamabad'},description:'Latest news, hiring announcements, events and achievements from companies and hospitals hiring in Islamabad, Rawalpindi and across Pakistan.',alternates:{canonical:abs('/updates/')}};
export default async function Page({searchParams}:{searchParams:Promise<{company?:string}>}){
  const {company=''}=await searchParams;const emp=employerMap();const c=emp[company]?company:'';
  const posts=publishedPosts(c,60);
  const companies=Object.entries(emp).filter(([,e])=>e.about?.length).map(([k,e])=>({k,n:e.name})).sort((a,b)=>a.n.localeCompare(b.n));
  const ld=[{'@type':'CollectionPage',name:'Company updates',url:abs('/updates/'),isPartOf:{'@id':abs('/#website')}},{'@type':'ItemList',itemListElement:posts.map((p,i)=>({'@type':'ListItem',position:i+1,url:abs(`/updates/${p.slug}/`),name:p.title}))}];
  return <div className="nx hb-app"><JsonLd data={ld}/><Header/>
    <main className="nx-container up-main">
      <section className="up-hero"><p className="nx-kicker">COMPANY UPDATES</p><h1>What’s new at companies<br/><em>hiring near you.</em></h1><p>Hiring announcements, news, events and achievements from employers in Islamabad, Rawalpindi and across Pakistan.</p></section>
      {!c&&<ExplainerVideo k="page-updates" path="/updates/" compact/>}
      <form className="up-bar" action="/updates/"><select name="company" defaultValue={c} aria-label="Filter by company"><option value="">All companies</option>{companies.map(x=><option key={x.k} value={x.k}>{x.n}</option>)}</select><button className="nx-btn nx-outline">Filter</button><a className="nx-btn nx-dark" href={'/updates/new/'+(c?'?company='+c:'')}>Share your company’s update</a></form>
      {posts.length?<div className="up-list">{posts.map(p=><PostCard key={p.id} p={p}/>)}</div>:<div className="up-empty"><p>No updates yet{c?' from '+emp[c].name:''}. Companies can share news and hiring announcements here.</p><a className="nx-btn nx-dark" href="/updates/new/">Share an update</a></div>}
      <p className="nx-note">Updates are submitted by companies or written by the {site.name} team, and reviewed before publishing. Never pay anyone to apply for a job.</p>
    </main></div>;
}
