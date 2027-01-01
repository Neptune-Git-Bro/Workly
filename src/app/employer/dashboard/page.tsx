"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type EmployerJob={id:string;company_name:string;title:string;location:string|null;workplace_type:string;employment_type:string;status:string;created_at:string;application_count:number};\ntype Application={id:string;job_id:string;cover_letter:string;resume_url:string|null;status:string;created_at:string;applicant_name:string;applicant_email:string;applicant_headline:string|null;applicant_location:string|null;job_title:string};

export default function EmployerDashboard(){
 const router=useRouter();
 const [jobs,setJobs]=useState<EmployerJob[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState("");\n const [expandedJob,setExpandedJob]=useState("");\n const [applications,setApplications]=useState<Record<string,Application[]>>({});\n const [applicationLoading,setApplicationLoading]=useState("");\n const [applicationBusy,setApplicationBusy]=useState("");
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
 async function viewApplications(jobId:string){
  if(expandedJob===jobId){setExpandedJob("");return;}
  setExpandedJob(jobId);
  if(applications[jobId])return;
  setApplicationLoading(jobId);
  try{
   const response=await fetch(`/api/employer/applications?jobId=${encodeURIComponent(jobId)}`,{cache:"no-store"});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||"Unable to load applications.");
   setApplications(current=>({...current,[jobId]:data.applications||[]}));
  }catch(e){setError(e instanceof Error?e.message:"Unable to load applications.");}
  finally{setApplicationLoading("");}
 }
 async function updateApplication(applicationId:string,jobId:string,status:string){
  setApplicationBusy(applicationId);setError("");
  try{
   const response=await fetch("/api/employer/applications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({applicationId,status})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||"Unable to update application.");
   setApplications(current=>({...current,[jobId]:(current[jobId]||[]).map(app=>app.id===applicationId?{...app,status}:app)}));
  }catch(e){setError(e instanceof Error?e.message:"Unable to update application.");}
  finally{setApplicationBusy("");}
 }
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
     <div className="employer-job-controls">
      <button className="status-button" onClick={()=>viewApplications(job.id)}>{expandedJob===job.id?"Hide applicants":"View applicants"} ({job.application_count})</button>
      <button className="status-button" disabled={busy===job.id} onClick={()=>changeStatus(job)}>{busy===job.id?"Saving…":job.status==="closed"?"Reopen vacancy":"Close vacancy"}</button>
     </div>
     {expandedJob===job.id&&<div className="applicant-list">
      {applicationLoading===job.id?<p className="muted">Loading applications…</p>:
       (applications[job.id]||[]).length===0?<p className="muted">No applications for this vacancy yet.</p>:
       (applications[job.id]||[]).map(app=><article className="applicant-card" key={app.id}>
        <div className="applicant-heading"><div><h3>{app.applicant_name||"Applicant"}</h3><p>{app.applicant_email}</p>{app.applicant_headline&&<p>{app.applicant_headline}</p>}{app.applicant_location&&<p>{app.applicant_location}</p>}</div><span className={`status-pill ${app.status}`}>{app.status}</span></div>
        <h4>Cover letter</h4><p className="applicant-letter">{app.cover_letter}</p>
        {app.resume_url&&<a className="text-link" href={app.resume_url} target="_blank" rel="noreferrer">Open resume or portfolio</a>}
        <label className="applicant-status-label" htmlFor={`application-${app.id}`}>Application status</label>
        <select id={`application-${app.id}`} value={app.status} disabled={applicationBusy===app.id} onChange={e=>updateApplication(app.id,job.id,e.target.value)}>
         <option value="submitted">Submitted</option><option value="reviewing">Reviewing</option><option value="shortlisted">Shortlisted</option><option value="rejected">Rejected</option><option value="hired">Hired</option>
        </select>
       </article>)}
     </div>}
    </article>)}</div>}
  </section>
 </main>;
}
