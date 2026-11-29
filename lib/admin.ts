import crypto from 'node:crypto';
import {cookies} from 'next/headers';

const COOKIE='hs_admin';
const pass=()=>(process.env.ADMIN_PASSWORD||'').trim();
const token=()=>crypto.createHash('sha256').update('hs-admin-v1:'+pass()).digest('hex');
export const adminEnabled=()=>pass().length>=10;
export function checkAdminPassword(p:string){if(!adminEnabled())return false;const a=crypto.createHash('sha256').update(p).digest(),b=crypto.createHash('sha256').update(pass()).digest();return crypto.timingSafeEqual(a,b)}
export async function setAdmin(){(await cookies()).set(COOKIE,token(),{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production'&&process.env.INSECURE_COOKIES!=='1',path:'/',maxAge:12*3600})}
export async function clearAdmin(){(await cookies()).delete(COOKIE)}
export async function isAdmin(){if(!adminEnabled())return false;const v=(await cookies()).get(COOKIE)?.value||'';const t=token();return v.length===t.length&&crypto.timingSafeEqual(Buffer.from(v),Buffer.from(t))}
