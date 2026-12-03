import type {Metadata} from 'next';
import {Header} from '../../next/ui';
import UpdateForm from './form';
import {employerMap} from '../../../lib/jobs';
import '../../next/next.css';
import '../updates.css';
export const runtime='nodejs';export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Share a company update | Hirestaff Islamabad',robots:{index:false,follow:true}};
export default async function Page({searchParams}:{searchParams:Promise<{company?:string}>}){
  const {company=''}=await searchParams;
  const companies=Object.entries(employerMap()).filter(([,e])=>e.about?.length).map(([k,e])=>({key:k,name:e.name})).sort((a,b)=>a.name.localeCompare(b.name));
  return <div className="nx hb-app"><Header/><main className="nx-container up-main">
    <p className="nx-kicker">FOR COMPANIES</p><h1 style={{fontSize:'clamp(30px,4.5vw,52px)',margin:'0 0 10px'}}>Share your company’s update.</h1>
    <p style={{color:'#4b5243',maxWidth:640}}>Post hiring news, events, achievements or announcements. Our team reviews every update before it appears on your company page and in the updates feed — usually within one working day. Free.</p>
    <UpdateForm companies={companies} initial={companies.some(c=>c.key===company)?company:''}/>
  </main></div>;
}
