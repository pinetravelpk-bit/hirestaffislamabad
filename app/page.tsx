import ExplainerVideo from '../components/explainer-video';
import SeoContent from '../components/seo-content';
import Home from './next/home';
import {meta} from '../lib/seo';
import {openJobs,summary} from '../lib/jobs';
export const dynamic='force-dynamic';
export const metadata=meta({title:'Hirestaff Islamabad | Jobs in Islamabad, Free CV & Free Job Posting',description:'Find jobs in Islamabad and across Pakistan, post a job for free, build a free CV and create a company profile. Your next job? Think bigger.',path:'/'});
export default function Page(){const open=openJobs();const seen=new Set<string>();const live=open.filter(j=>{const k=j.job.companyName;if(seen.has(k))return false;seen.add(k);return true}).slice(0,3).map(summary);return <Home live={live}><ExplainerVideo k="page-home" path="/"/><SeoContent page="home" path="/" wrap={false}/></Home>}
