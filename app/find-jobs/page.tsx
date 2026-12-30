import ExplainerVideo from '../../components/explainer-video';
export const dynamic='force-dynamic';
import SeoContent from '../../components/seo-content';
import {FindJobs} from '../job-board/pages';
import {meta} from '../../lib/seo';
export const metadata=meta({title:'Find Jobs in Islamabad & Pakistan | Hirestaff Islamabad',description:'Search current jobs in Islamabad, Rawalpindi and across Pakistan by role, city, job type and work arrangement. Apply directly to the employer.',path:'/find-jobs/'});
export default function Page(){return <><FindJobs/><ExplainerVideo k="page-find-jobs" path="/find-jobs/"/><SeoContent page="find-jobs" path="/find-jobs/"/></>}
