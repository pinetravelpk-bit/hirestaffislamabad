'use client';
import {usePathname} from 'next/navigation';
import {Icon} from '../app/next/ui';
import './site-nav.css';
const ITEMS:[string,string,string][]=[['/','Home','home'],['/find-jobs/','Jobs','search'],['/cv/','Free CV','proof'],['/companies/','Companies','team'],['/updates/','Updates','spark']];
const HIDE=['/admin','/studio','/platform'];
// One bottom navigation bar for phones and small tablets, shown on every public page.
export default function SiteNav(){
  const path=usePathname()||'/';
  if(HIDE.some(h=>path.startsWith(h)))return null;
  const on=(href:string)=>href==='/'?path==='/':path.startsWith(href)||(href==='/find-jobs/'&&path.startsWith('/vacancies/'))||(href==='/cv/'&&path.startsWith('/account/'));
  return <nav className="hs-mnav" aria-label="Quick navigation">{ITEMS.map(([href,label,icon])=><a key={href} href={href} className={on(href)?'active':''} aria-current={on(href)?'page':undefined}><Icon name={icon}/>{label}</a>)}</nav>;
}
