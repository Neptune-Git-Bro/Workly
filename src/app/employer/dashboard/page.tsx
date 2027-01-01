"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type EmployerJob={id:string;company_name:string;title:string;location:string|null;workplace_type:string;employment_type:string;status:string;created_at:string;application_count:number};

export default function EmployerDashboard(){
 const router=useRouter();
 const [jobs,setJobs]=useState<EmployerJob[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState("");
 async function load(){
  setLoading(true);setError("");
  try{
   const response=await fetch("/api/employer/jobs",{cache:"no-store"});
   const data=await response.json().catch(()=>({}));
   if(response.status===401){router.push("/login");return;}
   if(!response.ok)throw new Error(data.error||"Unable to load jobs.");
   setJobs(data.jobs||[]);
  }catch(e){setError(e instanceof Error?e.message:"Unable to load jobs.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{load();},[]);
 async function changeStatus(job:EmployerJob){
  setBusy(job.id);setError("");
  try{
   const status=job.status==="closed"?"published":"closed";
   const response=await fetch(`/api/jobs/${job.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||"Unable to update vacancy.");
   setJobs(current=>current.map(item=>item.id===job.id?{...item,status}:item));
  }catch(e){setError(e instanceof Error?e.message:"Unable to update vacancy.");}
  finally{setBusy("");}
 }
 return <main className="employer-page">
  <header className="employer-topbar"><Link href="/" className="brand"><img className="brand-image" src="/workly-logo.jpg" alt="WORKLY"/></Link><div className="dashboard-actions"><Link href="/" className="employer-back">View marketplace</Link><Link href="/employer/jobs/new" className="dashboard-create">Post a job</Link></div></header>
  <section className="dashboard-layout">
   <p className="eyebrow">EMPLOYER WORKSPACE</p><h1 className="page-title">Manage your vacancies</h1><p className="muted dashboard-lead">Review your listings and keep track of applications.</p>
   {error&&<p className="form-error">{error}</p>}
   {loading?<p className="muted">Loading your vacancies…</p>:jobs.length===0?<div className="detail-card"><h2>No vacancies yet</h2><p className="muted">Your published jobs will appear here.</p><Link className="dashboard-create" href="/employer/jobs/new">Publish your first job</Link></div>:
    <div className="employer-job-list">{jobs.map(job=><article className="employer-job-card" key={job.id}>
     <div><span className={`status-pill ${job.status}`}>{job.status}</span><h2>{job.title}</h2><p>{job.company_name} · {job.location||"Location not specified"}</p><div className="employer-job-meta">{job.workplace_type} · {job.employment_type} · {job.application_count} applications</div></div>
     <button className="status-button" disabled={busy===job.id} onClick={()=>changeStatus(job)}>{busy===job.id?"Saving…":job.status==="closed"?"Reopen vacancy":"Close vacancy"}</button>
    </article>)}</div>}
  </section>
 </main>;
}
