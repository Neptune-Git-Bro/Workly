"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Application = {
  id:string; status:string; cover_letter:string; resume_url:string|null; created_at:string;
  job_id:string; job_title:string; company_name:string; location:string|null;
  workplace_type:string; employment_type:string;
};
type Job = { id:string; title:string; company_name:string; location:string|null; workplace_type:string; employment_type:string; salary_min:string|null; salary_max:string|null; salary_currency:string; match_score?:number; saved_at?:string };
type Profile = { headline:string|null; bio:string|null; location:string|null; website_url:string|null; username:string|null; account_type:string };
const statusCopy:Record<string,string>={submitted:"Submitted",reviewing:"Under review",shortlisted:"Shortlisted",rejected:"Not selected",hired:"Hired"};

function JobCard({job, onRemove}:{job:Job;onRemove?: (id:string)=>void}) {
  return <article className="career-card">
    <div className="career-card-top"><div><h3><Link href={`/jobs/${job.id}`}>{job.title}</Link></h3><p className="career-company">{job.company_name}</p></div>{job.match_score!==undefined&&<span className="career-match">{job.match_score>0?"Relevant to your profile":"Recently published"}</span>}</div>
    <div className="career-meta"><span>{job.location||"Location not specified"}</span><span>{job.workplace_type}</span><span>{job.employment_type}</span></div>
    <div className="career-card-bottom"><Link className="text-link" href={`/jobs/${job.id}`}>View job</Link>{onRemove&&<button className="career-remove" onClick={()=>onRemove(job.id)}>Remove saved job</button>}</div>
  </article>;
}

export default function CareerDashboard(){
  const router=useRouter();
  const [applications,setApplications]=useState<Application[]>([]);
  const [savedJobs,setSavedJobs]=useState<Job[]>([]);
  const [recommendations,setRecommendations]=useState<Job[]>([]);
  const [profile,setProfile]=useState<Profile|null>(null);
  const [displayName,setDisplayName]=useState("there");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  useEffect(()=>{
    let active=true;
    async function load(){
      try{
        const responses=await Promise.all([
          fetch("/api/career/applications",{cache:"no-store"}),
          fetch("/api/saved-jobs",{cache:"no-store"}),
          fetch("/api/career/recommendations",{cache:"no-store"}),
          fetch("/api/profile",{cache:"no-store"})
        ]);
        if(responses.some(response=>response.status===401)){router.replace("/login");return;}
        const data=await Promise.all(responses.map(response=>response.json().catch(()=>({}))));
        if(!responses[0].ok)throw new Error(data[0].error||"Unable to load your applications.");
        if(!active)return;
        setApplications(data[0].applications||[]);
        if(responses[1].ok)setSavedJobs(data[1].jobs||[]);
        if(responses[2].ok)setRecommendations(data[2].jobs||[]);
        if(responses[3].ok){setProfile(data[3].profile||null);setDisplayName(data[3].user?.name||"there");}
      }catch(e){if(active)setError(e instanceof Error?e.message:"Unable to load your dashboard.");}
      finally{if(active)setLoading(false);}
    }
    load();
    return()=>{active=false;};
  },[router]);

  const counts=applications.reduce((acc,app)=>{acc[app.status]=(acc[app.status]||0)+1;return acc;},{} as Record<string,number>);
  const profileItems=useMemo(()=>[
    {label:"Professional headline",done:Boolean(profile?.headline)},
    {label:"Location",done:Boolean(profile?.location)},
    {label:"About you",done:Boolean(profile?.bio)},
    {label:"Portfolio or website",done:Boolean(profile?.website_url)},
  ],[profile]);
  const completion=Math.round(profileItems.filter(item=>item.done).length/profileItems.length*100);

  async function removeSaved(id:string){
    const previous=savedJobs;
    setSavedJobs(current=>current.filter(job=>job.id!==id));
    try{
      const response=await fetch("/api/saved-jobs",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({jobId:id})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"Could not remove saved job.");
      setNotice("Saved job removed.");
    }catch(e){setSavedJobs(previous);setNotice(e instanceof Error?e.message:"Could not remove saved job.");}
  }

  return <main className="career-page">
    <header className="employer-topbar"><Link href="/" className="brand"><img className="brand-image" src="/workly-logo.jpg" alt="WORKLY"/></Link><div className="dashboard-actions"><Link href="/career/assistant" className="dashboard-create">Career assistant</Link><Link href="/" className="employer-back">Browse jobs</Link></div></header>
    <section className="career-layout">
      <p className="eyebrow">JOB SEEKER WORKSPACE</p>
      <h1 className="page-title">Welcome back, {displayName.split(" ")[0]}.</h1>
      <p className="muted career-lead">Your applications, saved opportunities and next career moves in one place.</p>
      {error&&<p className="form-error" role="alert">{error}</p>}
      {notice&&<p className="form-success" role="status">{notice}</p>}
      {loading?<div className="detail-card">Loading your workspace…</div>:<>
        <div className="career-stats">
          <div><strong>{applications.length}</strong><span>Total applications</span></div>
          <div><strong>{counts.submitted||0}</strong><span>Submitted</span></div>
          <div><strong>{counts.reviewing||0}</strong><span>Under review</span></div>
          <div><strong>{savedJobs.length}</strong><span>Saved jobs</span></div>
        </div>

        <section className="career-profile-panel">
          <div className="career-profile-head"><div><p className="eyebrow">YOUR PROFILE</p><h2>Make your profile work harder.</h2><p className="muted">A complete profile gives employers a clearer picture of your experience.</p></div><strong>{completion}%</strong></div>
          <div className="career-progress"><span style={{width:`${completion}%`}}/></div>
          <div className="career-checklist">{profileItems.map(item=><span key={item.label} className={item.done?"complete":""}>{item.done?"✓":"○"} {item.label}</span>)}</div>
          <Link className="dashboard-create" href="/onboarding">Edit profile</Link>
        </section>

        <div className="career-heading"><h2>Recommended opportunities</h2><Link className="text-link" href="/#jobs">Browse all jobs</Link></div>
        {recommendations.length?<div className="career-list">{recommendations.map(job=><JobCard key={job.id} job={job}/>)}</div>:<div className="detail-card"><h3>No recommendations yet</h3><p className="muted">Add a professional headline, location and short bio to help us find relevant roles. New published jobs will appear here too.</p><Link className="text-link" href="/onboarding">Complete your profile</Link></div>}

        <div className="career-heading" id="saved"><h2>Saved jobs</h2><span className="muted">{savedJobs.length} saved</span></div>
        {savedJobs.length?<div className="career-list">{savedJobs.map(job=><JobCard key={job.id} job={job} onRemove={removeSaved}/>)}</div>:<div className="detail-card"><h3>Your saved jobs will appear here</h3><p className="muted">Save interesting vacancies while browsing and come back to them whenever you're ready.</p><Link className="text-link" href="/#jobs">Explore jobs</Link></div>}

        <div className="career-heading"><h2>Application history</h2><Link className="dashboard-create" href="/#jobs">Find jobs</Link></div>
        {applications.length===0?<div className="detail-card"><h3>You haven't applied for a job yet</h3><p className="muted">When you apply for a vacancy, you can follow its progress here.</p><Link className="text-link" href="/#jobs">Explore opportunities</Link></div>:
          <div className="career-list">{applications.map(app=><article className="career-card" key={app.id}>
            <div className="career-card-top"><div><h3><Link href={`/jobs/${app.job_id}`}>{app.job_title}</Link></h3><p className="career-company">{app.company_name}</p></div><span className={`status-pill ${app.status}`}>{statusCopy[app.status]||app.status}</span></div>
            <div className="career-meta"><span>{app.location||"Location not specified"}</span><span>{app.workplace_type}</span><span>{app.employment_type}</span></div>
            <p className="career-date">Applied {new Date(app.created_at).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}</p>
            <div className="career-card-bottom"><Link className="text-link" href={`/jobs/${app.job_id}`}>View job</Link>{app.resume_url&&<a className="text-link" href={app.resume_url} target="_blank" rel="noreferrer">Your resume link</a>}</div>
          </article>)}</div>}
      </>}
    </section>
  </main>;
}
