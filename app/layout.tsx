import type { Metadata, Viewport } from 'next';
import './globals.css';
import Pwa from './pwa';
import SiteNav from '../components/site-nav';
import {site} from '../lib/site';
import {JsonLd,orgSchema,websiteSchema} from '../lib/seo';
const verification:Metadata['verification']={};
verification.google=process.env.GOOGLE_SITE_VERIFICATION||'G3Fi9ZK5FK21fqbIEAZkkqYjfooFQOJbhOZvk7q9Dh8';
if(process.env.BING_SITE_VERIFICATION)verification.other={'msvalidate.01':process.env.BING_SITE_VERIFICATION};
export const metadata: Metadata = { metadataBase:new URL(site.url), title: 'Hirestaff Islamabad | Jobs in Islamabad & Rawalpindi', description: 'Find jobs in Islamabad and Rawalpindi, apply online for free, build a free CV and post a job for free on Hirestaff Islamabad.', manifest: '/manifest.webmanifest', appleWebApp: { capable: true, title: 'Hirestaff', statusBarStyle: 'default' }, verification, other:{'geo.region':'PK-IS','geo.placename':'Islamabad'} };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f34e25' };
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="en"><head><meta name="google-adsense-account" content="ca-pub-6692893401731713"/><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6692893401731713" crossOrigin="anonymous"></script></head><body><JsonLd data={[orgSchema(),websiteSchema()]}/>{children}<SiteNav/><Pwa/></body></html> }
