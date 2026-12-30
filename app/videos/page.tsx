import {manifest,video} from '../../lib/media';
import {meta} from '../../lib/seo';
import {Header} from '../next/ui';
import '../next/next.css';
import './videos.css';
export const dynamic='force-dynamic';
export const metadata=meta({title:'Explainer videos | Hirestaff Islamabad',description:'Short explainer videos for every page, job and company on Hirestaff Islamabad, in website (16:9) and TikTok (9:16) formats.',path:'/videos/',noindex:true});
const GROUPS:[string,string][]=[['page','Website pages & services'],['job','Jobs'],['company','Companies']];
export default function Page(){
  const all=Object.values(manifest()).sort((a,b)=>a.title.localeCompare(b.title));
  return <div className="nx"><Header/><main className="hs-vlist nx-container">
    <p className="nx-kicker">VIDEO LIBRARY</p><h1>Explainer videos</h1>
    <p>Every video comes in two versions: <b>Website</b> (16:9) and <b>TikTok / Reels / Shorts</b> (9:16, 1080×1920). Tap a button to download.</p>
    {GROUPS.map(([kind,label])=>{const list=all.filter(v=>v.kind===kind);if(!list.length)return null;return <section key={kind}><h2>{label} <small>({list.length})</small></h2><div className="hs-vgrid">{list.map(m=>{const v=video(m.key)!;return <article key={m.key}><a href={v.url}><img src={v.tiktokPoster} alt={v.title} loading="lazy" width={270} height={480}/></a><h3><a href={v.url}>{v.title}</a></h3><div className="hs-vbtns"><a className="nx-btn nx-dark" href={v.tiktok+'?download'}>TikTok 9:16</a><a className="nx-btn nx-outline" href={v.web+'?download'}>Website 16:9</a></div></article>})}</div></section>})}
    {!all.length&&<p>Videos are being prepared.</p>}
  </main></div>;
}
