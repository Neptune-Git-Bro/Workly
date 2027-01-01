"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { JobApplicationForm } from "@/components/job-application-form";

type Job={id:string;company_name:string;title:string;description:string;location:string|null;workplace_type:string;employment_type:string;salary_min:string|number|null;salary_max:string|number|null;salary_currency:string;skills:string[]};
export default function JobDetailPage(){
 const params=useParams<{id:string}>();
 const [job,setJob]=useState<Job|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  fetch(`/api/jobs/${params.id}`,{cache:"no-store"}).then(async response=>{
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||"This job is unavailable.");
   if(active)setJob(data.job);
  }).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load job.");}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[params.id]);
 function salary(){
  if(!job||job.salary_min==null&&job.salary_max==null)return "Salary not specified";
  const fmt=(v:string|number)=>new Intl.NumberFormat("en",{maximumFractionDigits:0}).format(Number(v));
  return `${job.salary_currency} ${job.salary_min!=null?fmt(job.salary_min):"—"} to ${job.salary_max!=null?fmt(job.salary_max):"—"}`;
 }
 return <main className="detail-page">
  <header className="employer-topbar"><Link href="/" className="brand"><img className="brand-image" src="/workly-logo.jpg" alt="WORKLY"/></Link><Link href="/" className="employer-back">Back to jobs</Link></header>
  <div className="detail-layout">
   {loading?<div className="detail-card">Loading job details…</div>:error?<div className="detail-card"><h1>Job unavailable</h1><p className="muted">{error}</p><Link href="/">Return to jobs</Link></div>:job&&<>
    <article className="detail-card">
     <p className="eyebrow">JOB OPPORTUNITY</p><h1>{job.title}</h1><h2>{job.company_name}</h2>
     <div className="detail-meta"><span>{job.location||"Location not specified"}</span><span>{job.workplace_type}</span><span>{job.employment_type}</span><span>{salary()}</span></div>
     <h3>About the role</h3><p className="job-description">{job.description}</p>
     {!!job.skills?.length&&<><h3>Skills and requirements</h3><div className="job-tags">{job.skills.map(skill=><span className="tag" key={skill}>{skill}</span>)}</div></>}
    </article><JobApplicationForm jobId={job.id}/>
   </>}
  </div>
 </main>;
}
