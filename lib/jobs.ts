import raw from '../data/jobs.json';
import employers from '../data/employers.json';
import {normalizeJob,type Job,type JobRecord,type JobSummary} from '../app/job-board/model';

export type Employer={name:string;sameAs:string;logo:string;streetAddress:string;applyUrl:string};
export type Address={streetAddress:string;addressLocality:string;addressRegion:string;postalCode:string};
type Stored={id:string;publishedAt?:string;closed?:boolean;employer?:string;education?:string;remoteCountry?:string;address?:Partial<Address>;job:Partial<Job>};
export type JobDetail=JobRecord&{employer:Employer|null;education:string;address:Address;remoteCountry:string};

const PK=5*3600000;
const expired=(d:string)=>!!d&&Date.parse(d+'T23:59:59Z')-PK<Date.now();
const emp=employers as Record<string,Employer>;

export function allJobs():JobDetail[]{
  return (raw as Stored[]).filter(j=>j&&/^[a-z0-9-]{3,80}$/.test(j.id)).map(j=>{
    const job=normalizeJob(j.job);const status=j.closed?'closed':expired(job.deadline)?'expired':'published';
    const at=j.publishedAt||'2026-11-29';
    const e=j.employer?emp[j.employer]||null:null;
    const a=j.address||{};
    return {id:j.id,job,status,storedStatus:'published',version:1,isOwner:false,createdAt:at,updatedAt:at,publishedAt:at,company:null,
      employer:e,education:j.education||'',remoteCountry:j.remoteCountry||'PK',
      address:job.mode==='Remote'&&!a.addressLocality?{streetAddress:'',addressLocality:'',addressRegion:'',postalCode:''}:{streetAddress:a.streetAddress||'',addressLocality:a.addressLocality||job.city,addressRegion:a.addressRegion||(/rawalpindi/i.test(job.city)?'Punjab':'Islamabad Capital Territory'),postalCode:a.postalCode||''}} as JobDetail;
  });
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
    directApply:false,url,industry:j.sector,totalJobOpenings:Number(j.vacancies)||1};
  if(j.deadline)s.validThrough=`${j.deadline}T23:59:59+05:00`;
  if(j.mode==='Remote'){s.jobLocationType='TELECOMMUTE';s.applicantLocationRequirements={'@type':'Country',name:r.remoteCountry==='PK'?'Pakistan':r.remoteCountry}}
  if(j.salaryMin||j.salaryMax){const v:Record<string,unknown>={'@type':'QuantitativeValue',unitText:j.payPeriod.toUpperCase()};if(j.salaryMin&&j.salaryMax&&j.salaryMin!==j.salaryMax){v.minValue=Number(j.salaryMin);v.maxValue=Number(j.salaryMax)}else v.value=Number(j.salaryMin||j.salaryMax);s.baseSalary={'@type':'MonetaryAmount',currency:j.currency,value:v}}
  if(r.education){const t=r.education.toLowerCase();const cat=/master|postgraduate|mba/.test(t)?'postgraduate degree':/bachelor|bsc|b\.com|bba|degree in|llb/.test(t)?'bachelor degree':/diploma|certified|certificate|training|course|ccna|acca|ca inter/.test(t)?'professional certificate':/matric|intermediate|high school/.test(t)?'high school':'';s.educationRequirements=cat?{'@type':'EducationalOccupationalCredential',credentialCategory:cat,description:r.education}:r.education}
  if(j.experience){const m=j.experience.match(/(\d+)\s*year/i);s.experienceRequirements=m?{'@type':'OccupationalExperienceRequirements',monthsOfExperience:Number(m[1])*12,description:j.experience}:/no experience/i.test(j.experience)?'no requirements':j.experience;if(/no experience/i.test(j.experience))s.experienceInPlaceOfEducation=false}
  return s;
}
