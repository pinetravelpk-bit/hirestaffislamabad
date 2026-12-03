import {kindLabel,type Post} from '../lib/posts';
const date=(d:string)=>d?new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'';
const initials=(n:string)=>n.replace(/[^A-Za-z ]/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'H';
export default function PostCard({p,showCompany=true,full=false}:{p:Post;showCompany?:boolean;full?:boolean}){
  const paras=p.body.split(/\n{2,}/).map(x=>x.trim()).filter(Boolean);
  return <article className={'up-card'+(full?' full':'')} id={'u-'+p.slug}>
    <header>{showCompany&&<a className="up-avatar" href={`/companies/${p.employer}/`} aria-hidden="true" tabIndex={-1}>{initials(p.companyName||'')}</a>}
      <div>{showCompany&&<a className="up-company" href={`/companies/${p.employer}/`}>{p.companyName}</a>}<p className="up-meta"><span className={'up-kind k-'+p.kind}>{kindLabel(p.kind)}</span> · <time dateTime={p.published_at}>{date(p.published_at)}</time></p></div></header>
    {full?<h1>{p.title}</h1>:<h3><a href={`/updates/${p.slug}/`}>{p.title}</a></h3>}
    {p.image&&<img className="up-img" src={p.image} alt="" loading="lazy"/>}
    {(full?paras:paras.slice(0,2)).map((t,i)=><p key={i} className="up-body">{t}</p>)}
    <div className="up-foot">{!full&&paras.length>2&&<a href={`/updates/${p.slug}/`}>Read more →</a>}{p.link&&<a href={p.link} rel={p.link.startsWith('/')?undefined:'nofollow noopener'} target={p.link.startsWith('/')?undefined:'_blank'}>{p.link.startsWith('/')?'View details →':'Learn more ↗'}</a>}</div>
  </article>;
}
