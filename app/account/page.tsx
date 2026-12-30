import ExplainerVideo from '../../components/explainer-video';
export const dynamic='force-dynamic';
import AccountPage from './panel';
import {meta} from '../../lib/seo';
export const metadata=meta({title:'My account | Hirestaff Islamabad',description:'Manage your online CV, password and account.',path:'/account/',noindex:true});
export default function Page(){return <><AccountPage/><ExplainerVideo k="page-account" path="/account/"/></>}
