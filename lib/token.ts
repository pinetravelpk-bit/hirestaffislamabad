import crypto from 'node:crypto';
// Bearer DEPLOY_TOKEN check shared by server-control endpoints (deploy, media upload).
export function tokenOk(req:Request){
  const t=(process.env.DEPLOY_TOKEN||'').trim();if(t.length<24)return false;
  const got=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'').trim();
  const a=crypto.createHash('sha256').update(got).digest(),b=crypto.createHash('sha256').update(t).digest();
  return crypto.timingSafeEqual(a,b);
}
