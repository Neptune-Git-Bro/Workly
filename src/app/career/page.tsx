"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Application={
 id:string;status:string;cover_letter:string;resume_url:string|null;created_at:string;updated_at:string;
 job_id:string;job_title:string;company_name:string;location:string|null;
 workplace_type:string;employment_type:string;job_status:string;
};

const statusCopy:Record<string,string>={submitted:"Submitted",reviewing:"Under review",shortlisted:"Shortlisted",rejected:"Not selected",hired:"Hired"};

export default function CareerDashboard(){
 const router=useRouter();
 const [applications,setApplications]=useState<Application[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  fetch("/api/career/applications",{cache:"no-store"}).then(async response=>{
   const data=await response.json().catch(()=>({}));
   if(response.status===401){router.push("/login");return;}
   if(!response.ok)throw new Error(data.error||"Unable to load your applications.");
   if(active)setApplications(data.applications||[]);
  }).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load your applications.");})
   .finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[router]);
 const counts=applications.reduce((acc,app)=>{acc[app.status]=(acc[app.status]||0)+1;return acc;},{} as Record<string,number>);
 return <main className="career-page">
  <header className="employer-topbar"><Link href="/" className="brand"><img className="brand-image" src="/workly-logo.jpg" alt="WORKLY"/></Link><div className="dashboard-actions"><Link href="/career/assistant" className="dashboard-create">Career assistant</Link><Link href="/" className="employer-back">Browse jobs</Link></div></header>
  <section className="career-layout">
   <p className="eyebrow">JOB SEEKER WORKSPACE</p>
   <h1 className="page-title">Your applications</h1>
   <p className="muted career-lead">Keep track of the opportunities you have applied for and the latest status of each application.</p>
   <div className="career-stats">
    <div><strong>{applications.length}</strong><span>Total applications</span></div>
    <div><strong>{counts.submitted||0}</strong><span>Submitted</span></div>
    <div><strong>{counts.reviewing||0}</strong><span>Under review</span></div>
    <div><strong>{counts.shortlisted||0}</strong><span>Shortlisted</span></div>
   </div>
   <div className="career-heading"><h2>Application history</h2><Link className="dashboard-create" href="/">Find jobs</Link></div>
   {error&&<p className="form-error" role="alert">{error}</p>}
   {loading?<div className="detail-card">Loading your applications…</div>:
    applications.length===0?<div className="detail-card"><h2>You haven't applied for a job yet</h2><p className="muted">When you apply for a vacancy, you will be able to follow its progress here.</p><Link className="dashboard-create" href="/">Explore opportunities</Link></div>:
    <div className="career-list">{applications.map(app=><article className="career-card" key={app.id}>
     <div className="career-card-top"><div><h3>{app.job_title}</h3><p className="career-company">{app.company_name}</p></div><span className={`status-pill ${app.status}`}>{statusCopy[app.status]||app.status}</span></div>
     <div className="career-meta"><span>{app.location||"Location not specified"}</span><span>{app.workplace_type}</span><span>{app.employment_type}</span></div>
     <p className="career-date">Applied {new Date(app.created_at).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}</p>
     <div className="career-card-bottom"><Link className="text-link" href={`/jobs/${app.job_id}`}>View job</Link>{app.resume_url&&<a className="text-link" href={app.resume_url} target="_blank" rel="noreferrer">Your resume link</a>}</div>
    </article>)}</div>}
  </section>
 </main>;
}
