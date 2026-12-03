import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import {Header} from '../../next/ui';
import PostCard from '../../../components/post-card';
import {postBySlug,publishedPosts} from '../../../lib/posts';
import {site,abs} from '../../../lib/site';
import {JsonLd} from '../../../lib/seo';
import '../../next/next.css';
import '../updates.css';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const p=postBySlug((await params).slug);if(!p)return {};
  const description=p.body.replace(/\s+/g,' ').slice(0,155);const url=abs(`/updates/${p.slug}/`);
  return {title:{absolute:`${p.title} | ${p.companyName} | Hirestaff Islamabad`},description,alternates:{canonical:url},openGraph:{type:'article',title:p.title,description,url,siteName:site.name,images:[{url:p.image||abs('/opengraph-image/')}]},twitter:{card:'summary_large_image',title:p.title,description}};
}
export default async function Page({params}:{params:Promise<{slug:string}>}){
  const p=postBySlug((await params).slug);if(!p)notFound();
  const url=abs(`/updates/${p.slug}/`);const more=publishedPosts(p.employer,4).filter(x=>x.slug!==p.slug).slice(0,3);
  const ld=[{'@type':p.kind==='news'?'NewsArticle':'BlogPosting',headline:p.title,articleBody:p.body,datePublished:p.published_at,dateModified:p.published_at,mainEntityOfPage:url,url,image:p.image||abs('/opengraph-image/'),
    author:{'@type':'Organization',name:p.author&&!p.author.startsWith('{')?p.author:p.companyName},publisher:{'@type':'Organization','@id':abs('/#organization'),name:site.name},about:{'@type':'Organization',name:p.companyName,url:abs(`/companies/${p.employer}/`)}},
    {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:abs('/')},{'@type':'ListItem',position:2,name:'Updates',item:abs('/updates/')},{'@type':'ListItem',position:3,name:p.title,item:url}]}];
  return <div className="nx hb-app"><JsonLd data={ld}/><Header/>
    <main className="nx-container up-main">
      <nav className="vc-crumbs" style={{fontSize:13,marginBottom:16}}><a href="/">Home</a> / <a href="/updates/">Updates</a> / <span>{p.companyName}</span></nav>
      <PostCard p={p} full/>
      <p style={{marginTop:16}}><a className="nx-btn nx-outline" href={`/companies/${p.employer}/`}>More about {p.companyName}</a></p>
      {more.length>0&&<><h2 style={{fontSize:24,margin:'30px 0 12px'}}>More from {p.companyName}</h2><div className="up-list">{more.map(x=><PostCard key={x.id} p={x} showCompany={false}/>)}</div></>}
    </main></div>;
}
