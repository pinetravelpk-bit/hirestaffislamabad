import seedJobs from '../data/jobs.json';
import seedEmployers from '../data/employers.json';
import batches from '../data/batches';
import {getDb} from './db';
import {normalizeJob,type Job,type JobRecord,type JobSummary} from '../app/job-board/model';

export type Employer={name:string;sameAs:string;logo:string;streetAddress:string;addressLocality?:string;postalCode?:string;applyUrl:string;industry?:string;type?:string;tagline?:string;city?:string;area?:string;about?:string[];services?:string[]};
export type Address={streetAddress:string;addressLocality:string;addressRegion:string;postalCode:string};
export type Stored={id:string;publishedAt?:string;closed?:boolean;employer?:string;education?:string;remoteCountry?:string;address?:Partial<Address>;job:Partial<Job>};
export type JobDetail=JobRecord&{employer:Employer|null;employerKey:string;education:string;address:Address;remoteCountry:string;adminStatus:string;source:string;submitter:string};

const PK=5*3600000;
export const expired=(d:string)=>!!d&&Date.parse(d+'T23:59:59Z')-PK<Date.now();

// One-time import of the bundled vacancies and employers into the database.
type Batch={name:string;employers?:Record<string,unknown>;employerProfiles?:Record<string,Record<string,unknown>>;jobs?:Stored[];posts?:{slug:string;employer:string;kind:string;title:string;body:string;link?:string;image?:string;publishedAt?:string}[]};
let ready=false;
// Imports the bundled vacancies once, then each new batch in data/batches once (tracked in meta).
export function ensureSeeded(){
  const db=getDb();
  if(ready)return db;
  const now=new Date().toISOString();
  const ins=db.prepare('INSERT OR IGNORE INTO jobs(id,data,employer,status,source,published_at,created,updated) VALUES(?,?,?,?,?,?,?,?)');
  const ie=db.prepare('INSERT OR IGNORE INTO employers(key,data,updated) VALUES(?,?,?)');
  const addJobs=(list:Stored[],source:string)=>{for(const j of list){const {id,closed,publishedAt,employer,...rest}=j;ins.run(id,JSON.stringify(rest),employer||'',closed?'closed':'published',source,publishedAt||now.slice(0,10),now,now)}};
  if(!db.prepare("SELECT 1 FROM meta WHERE key='seeded'").get()){
    addJobs(seedJobs as Stored[],'seed');
    for(const [k,v] of Object.entries(seedEmployers))ie.run(k,JSON.stringify(v),now);
    db.prepare("INSERT INTO meta(key,value) VALUES('seeded',?)").run(now);
  }
  for(const b of batches as Batch[]){
    const key='batch:'+b.name;if(db.prepare('SELECT 1 FROM meta WHERE key=?').get(key))continue;
    for(const [k,v] of Object.entries(b.employers||{}))ie.run(k,JSON.stringify(v),now);
    // profile fields fill in what an employer does not have yet; admin edits are kept
    for(const [k,v] of Object.entries(b.employerProfiles||{})){const cur=db.prepare('SELECT data FROM employers WHERE key=?').get(k) as {data:string}|undefined;const base=cur?JSON.parse(cur.data):{};const merged={...v,...Object.fromEntries(Object.entries(base).filter(([,x])=>x!==''&&x!=null))};db.prepare('INSERT INTO employers(key,data,updated) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET data=excluded.data,updated=excluded.updated').run(k,JSON.stringify(merged),now)}
    addJobs(b.jobs||[],'batch');
    for(const p of b.posts||[])db.prepare("INSERT OR IGNORE INTO posts(slug,employer,kind,title,body,image,link,status,author,created,published_at) VALUES(?,?,?,?,?,?,?,'published','Hirestaff Islamabad',?,?)").run(p.slug,p.employer,p.kind,p.title,p.body,p.image||'',p.link||'',now,p.publishedAt||now.slice(0,10));
    db.prepare('INSERT INTO meta(key,value) VALUES(?,?)').run(key,now);
  }
  ready=true;return db;
}
export function employerMap():Record<string,Employer>{
  const rows=ensureSeeded().prepare('SELECT key,data FROM employers').all() as {key:string;data:string}[];
  return Object.fromEntries(rows.map(r=>[r.key,JSON.parse(r.data)]));
}
type Row={id:string;data:string;employer:string;status:string;source:string;submitter:string;published_at:string;created:string;updated:string};
export function toDetail(r:Row,emp:Record<string,Employer>):JobDetail{
  const d=JSON.parse(r.data) as Omit<Stored,'id'>;
  const job=normalizeJob(d.job);
  const status=r.status==='closed'?'closed':r.status!=='published'?'draft':expired(job.deadline)?'expired':'published';
  const at=r.published_at||r.created.slice(0,10);
  const e=r.employer?emp[r.employer]||null:null;
  const a=d.address||{};
  return {id:r.id,job,status,storedStatus:r.status,version:1,isOwner:false,createdAt:r.created,updatedAt:r.updated,publishedAt:at,company:null,
    employer:e,employerKey:r.employer,education:d.education||'',remoteCountry:d.remoteCountry||'PK',adminStatus:r.status,source:r.source,submitter:r.submitter,
    address:job.mode==='Remote'&&!a.addressLocality?{streetAddress:'',addressLocality:'',addressRegion:'',postalCode:''}:{streetAddress:a.streetAddress||'',addressLocality:a.addressLocality||job.city,addressRegion:a.addressRegion||(/rawalpindi/i.test(job.city)?'Punjab':'Islamabad Capital Territory'),postalCode:a.postalCode||''}} as JobDetail;
}
// Every job the public can see (open, closed or expired); pending/rejected submissions are excluded.
export function allJobs():JobDetail[]{
  const db=ensureSeeded();const emp=employerMap();
  return (db.prepare("SELECT * FROM jobs WHERE status IN ('published','closed') ORDER BY published_at DESC,created DESC").all() as Row[]).map(r=>toDetail(r,emp));
}
export function adminJobs():JobDetail[]{
  const db=ensureSeeded();const emp=employerMap();
  return (db.prepare('SELECT * FROM jobs ORDER BY created DESC').all() as Row[]).map(r=>toDetail(r,emp));
}
export const openJobs=()=>allJobs().filter(j=>j.status==='published');
export const jobById=(id:string)=>allJobs().find(j=>j.id===id);
export function summary(r:JobRecord):JobSummary{const j=r.job;return {id:r.id,title:j.title,companyName:j.companyName,companyId:'',city:j.city,area:j.area,sector:j.sector,type:j.type,mode:j.mode,salaryMin:j.salaryMin,salaryMax:j.salaryMax,currency:j.currency,payPeriod:j.payPeriod,deadline:j.deadline,status:r.status,createdAt:r.createdAt,publishedAt:r.publishedAt||r.createdAt}}

const EMP:Record<string,string>={'Full-time':'FULL_TIME','Part-time':'PART_TIME','Contract':'CONTRACTOR','Temporary':'TEMPORARY','Internship':'INTERN'};
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const htmlText=(s:string)=>s.split(/\n{2,}/).map(par=>{const lines=par.split('\n');const items=lines.filter(l=>/^\s*[•-]/.test(l));if(items.length&&items.length===lines.length-1&&!/^\s*[•-]/.test(lines[0]))return `<p>${esc(lines[0])}</p><ul>${items.map(l=>`<li>${esc(l.replace(/^\s*[•-]\s*/,''))}</li>`).join('')}</ul>`;if(items.length===lines.length)return `<ul>${items.map(l=>`<li>${esc(l.replace(/^\s*[•-]\s*/,''))}</li>`).join('')}</ul>`;return `<p>${lines.map(esc).join('<br>')}</p>`}).join('');

// Google JobPosting structured data with all required and recommended properties that the data supports.
export function jobPostingSchema(r:JobDetail,url:string){
  const j=r.job,e=r.employer;
  const org:Record<string,unknown>={'@type':'Organization',name:j.companyName};
  if(e?.sameAs)org.sameAs=e.sameAs;
  if(e?.logo)org.logo=e.logo;
  const address:Record<string,string>={'@type':'PostalAddress',addressLocality:r.address.addressLocality,addressRegion:r.address.addressRegion,addressCountry:'PK'};
  if(r.address.streetAddress)address.streetAddress=r.address.streetAddress;
  if(r.address.postalCode)address.postalCode=r.address.postalCode;
  const s:Record<string,unknown>={'@type':'JobPosting',title:j.title,
    description:htmlText(j.description)+'<p><strong>Requirements</strong></p>'+htmlText(j.requirements)+(j.benefits?'<p><strong>Benefits</strong></p>'+htmlText(j.benefits):''),
    datePosted:r.publishedAt,hiringOrganization:org,
    ...(r.address.addressLocality?{jobLocation:{'@type':'Place',address}}:{}),
    employmentType:EMP[j.type]||'OTHER',
    identifier:{'@type':'PropertyValue',name:j.companyName,value:r.id},
    directApply:true,url,industry:j.sector,totalJobOpenings:Number(j.vacancies)||1};
  if(j.deadline)s.validThrough=`${j.deadline}T23:59:59+05:00`;
  if(j.mode==='Remote'){s.jobLocationType='TELECOMMUTE';s.applicantLocationRequirements={'@type':'Country',name:r.remoteCountry==='PK'?'Pakistan':r.remoteCountry}}
  if(j.salaryMin||j.salaryMax){const v:Record<string,unknown>={'@type':'QuantitativeValue',unitText:j.payPeriod.toUpperCase()};if(j.salaryMin&&j.salaryMax&&j.salaryMin!==j.salaryMax){v.minValue=Number(j.salaryMin);v.maxValue=Number(j.salaryMax)}else if(j.salaryMin&&!j.salaryMax)v.minValue=Number(j.salaryMin);else v.value=Number(j.salaryMin||j.salaryMax);s.baseSalary={'@type':'MonetaryAmount',currency:j.currency,value:v}}
  if(r.education){const t=r.education.toLowerCase();const cat=/master|postgraduate|mba/.test(t)?'postgraduate degree':/bachelor|bsc|b\.com|bba|degree in|llb/.test(t)?'bachelor degree':/diploma|certified|certificate|training|course|ccna|acca|ca inter/.test(t)?'professional certificate':/matric|intermediate|high school/.test(t)?'high school':'';s.educationRequirements=cat?{'@type':'EducationalOccupationalCredential',credentialCategory:cat,description:r.education}:r.education}
  if(j.experience){const m=j.experience.match(/(\d+)\s*year/i);s.experienceRequirements=m?{'@type':'OccupationalExperienceRequirements',monthsOfExperience:Number(m[1])*12,description:j.experience}:/no experience/i.test(j.experience)?'no requirements':j.experience;if(/no experience/i.test(j.experience))s.experienceInPlaceOfEducation=false}
  return s;
}
