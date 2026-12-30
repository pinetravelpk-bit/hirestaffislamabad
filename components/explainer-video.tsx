import {video,videoSchema} from '../lib/media';
import {JsonLd} from '../lib/seo';
import {abs} from '../lib/site';
import './explainer-video.css';
// "Watch in 20 seconds" block with VideoObject schema; renders nothing until the video is uploaded.
export default function ExplainerVideo({k,path,heading,compact=false}:{k:string;path:string;heading?:string;compact?:boolean}){
  const v=video(k);if(!v)return null;
  const schema=videoSchema(k,abs(path));
  return <section className={'hs-video'+(compact?' compact':'')} aria-label="Explainer video">
    {schema&&<JsonLd data={[schema]}/>}
    <div className="hs-video-head"><p className="nx-kicker">WATCH IN {Math.round(v.seconds)} SECONDS</p><h2>{heading||v.title}</h2></div>
    <video controls playsInline muted preload="none" poster={v.poster} width={1280} height={720}><source src={v.web} type="video/mp4"/>Your browser cannot play this video. <a href={v.web}>Download it</a>.</video>
  </section>;
}
