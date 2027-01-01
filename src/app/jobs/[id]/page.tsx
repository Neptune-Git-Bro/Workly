import Link from "next/link";
import { notFound } from "next/navigation";
import { JobApplicationForm } from "@/components/job-application-form";

type Job = {
  id:string; company_name:string; title:string; description:string; location:string|null;
  workplace_type:string; employment_type:string; salary_min:string|number|null;
  salary_max:string|number|null; salary_currency:string; skills:string[]; published_at:string|null;
};

async function loadJob(id:string):Promise<Job|null>{
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://workly.rulemoni8.workers.dev";
  const response = await fetch(`${base}/api/jobs/${id}`,{cache:"no-store"});
  if(!response.ok) return null;
  const data=await response.json();
  return data.job || null;
}
function salary(job:Job){
  if(job.salary_min==null&&job.salary_max==null)return "Salary not specified";
  const fmt=(v:string|number)=>new Intl.NumberFormat("en",{maximumFractionDigits:0}).format(Number(v));
  return `${job.salary_currency} ${job.salary_min!=null?fmt(job.salary_min):"—"} to ${job.salary_max!=null?fmt(job.salary_max):"—"}`;
}
export default async function JobDetailPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const job=await loadJob(id);
  if(!job) notFound();
  return <main className="detail-page">
    <header className="employer-topbar"><Link href="/" className="brand"><img className="brand-image" src="/workly-logo.jpg" alt="WORKLY"/></Link><Link href="/" className="employer-back">Back to jobs</Link></header>
    <div className="detail-layout">
      <article className="detail-card">
        <p className="eyebrow">JOB OPPORTUNITY</p>
        <h1>{job.title}</h1>
        <h2>{job.company_name}</h2>
        <div className="detail-meta"><span>{job.location||"Location not specified"}</span><span>{job.workplace_type}</span><span>{job.employment_type}</span><span>{salary(job)}</span></div>
        <h3>About the role</h3>
        <p className="job-description">{job.description}</p>
        {!!job.skills?.length&&<><h3>Skills and requirements</h3><div className="job-tags">{job.skills.map(skill=><span className="tag" key={skill}>{skill}</span>)}</div></>}
      </article>
      <JobApplicationForm jobId={job.id}/>
    </div>
  </main>;
}
