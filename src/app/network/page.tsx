"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Person={id:string;name:string;image:string|null;username:string|null;headline:string|null;bio:string|null;location:string|null;account_type:string;is_following:boolean};
type Post={id:string;user_id:string;content:string;created_at:string;author_name:string;author_image:string|null;author_headline:string|null;author_location:string|null;is_following:boolean};

function initials(name:string){return name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase()||"W";}
function timeAgo(value:string){const ms=Date.now()-new Date(value).getTime();const mins=Math.floor(ms/60000);if(mins<1)return "Just now";if(mins<60)return `${mins}m ago`;const hours=Math.floor(mins/60);if(hours<24)return `${hours}h ago`;return new Date(value).toLocaleDateString(undefined,{day:"numeric",month:"short"});}

export default function NetworkPage(){
 const router=useRouter();
 const [posts,setPosts]=useState<Post[]>([]);
 const [people,setPeople]=useState<Person[]>([]);
 const [content,setContent]=useState("");
 const [query,setQuery]=useState("");
 const [loading,setLoading]=useState(true);
 const [posting,setPosting]=useState(false);
 const [notice,setNotice]=useState("");
 const [tab,setTab]=useState<"feed"|"people">("feed");

 async function loadFeed(){const response=await fetch("/api/network/feed",{cache:"no-store"});if(response.status===401){router.replace("/login");return;}const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Could not load feed.");setPosts(data.posts||[]);}
 async function loadPeople(search=query){const response=await fetch(`/api/network? q=${encodeURIComponent(search)}`.replace("? q=","?q="),{cache:"no-store"});if(response.status===401){router.replace("/login");return;}const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Could not load professionals.");setPeople(data.people||[]);}
 useEffect(()=>{let active=true;(async()=>{try{await Promise.all([loadFeed(),loadPeople("")]);}catch(e){if(active)setNotice(e instanceof Error?e.message:"Unable to load the network.");}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[]);

 async function publish(event:FormEvent){event.preventDefault();if(!content.trim()||posting)return;setPosting(true);setNotice("");try{const response=await fetch("/api/network/feed",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({content})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Could not publish update.");setPosts(current=>[data.post,...current]);setContent("");setNotice("Your update has been published.");}catch(e){setNotice(e instanceof Error?e.message:"Could not publish update.");}finally{setPosting(false);}}
 async function toggleFollow(person:Person){const following=person.is_following;setPeople(current=>current.map(p=>p.id===person.id?{...p,is_following:!following}:p));try{const response=await fetch("/api/network/follow",{method:following?"DELETE":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:person.id})});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Could not update follow.");setNotice(following?"You unfollowed this professional.":"You are now following this professional.");await loadFeed();}catch(e){setPeople(current=>current.map(p=>p.id===person.id?{...p,is_following:following}:p));setNotice(e instanceof Error?e.message:"Could not update follow.");}}
 async function searchPeople(event:FormEvent){event.preventDefault();try{await loadPeople();}catch(e){setNotice(e instanceof Error?e.message:"Search failed.");}}

 return <main className="network-page">
  <header className="employer-topbar"><Link href="/" className="brand"><img className="brand-image" src="/workly-logo.jpg" alt="WORKLY"/></Link><div className="dashboard-actions"><Link className="employer-back" href="/career">My career</Link><Link className="employer-back" href="/">Find jobs</Link></div></header>
  <div className="network-layout">
   <div className="network-intro"><p className="eyebrow">WORKLY COMMUNITY</p><h1 className="page-title">Build your professional network.</h1><p className="muted">Connect with people, share what you're working on and discover new opportunities.</p></div>
   <div className="network-tabs"><button className={tab==="feed"?"active":""} onClick={()=>setTab("feed")}>Community feed</button><button className={tab==="people"?"active":""} onClick={()=>setTab("people")}>Discover people</button></div>
   {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice("")} aria-label="Dismiss">×</button></div>}
   {loading?<div className="panel muted">Loading your network…</div>:tab==="feed"?<>
    <form className="network-compose" onSubmit={publish}><label htmlFor="network-update">Share an update with your network</label><textarea id="network-update" value={content} onChange={e=>setContent(e.target.value)} maxLength={1200} placeholder="What are you learning, building or working on?"/><div className="network-compose-footer"><span>{content.length}/1,200</span><button className="primary-button" type="submit" disabled={posting||!content.trim()}>{posting?"Publishing…":"Share update"}</button></div></form>
    <div className="network-feed">{posts.length?posts.map(post=><article className="network-post" key={post.id}><div className="network-post-head"><div className="network-avatar">{post.author_image?<img src={post.author_image} alt=""/>:initials(post.author_name)}</div><div className="network-author"><strong><Link href={`/people/${post.user_id}`} className="network-profile-link">{post.author_name||"WORKLY member"}</Link></strong><span>{post.author_headline||"WORKLY member"}{post.author_location?` · ${post.author_location}`:""}</span><time>{timeAgo(post.created_at)}</time></div></div><p className="network-post-content">{post.content}</p></article>):<div className="panel"><h3>Your community feed is quiet.</h3><p className="muted">Follow professionals or share the first update to get conversations started.</p><button className="network-inline-link" onClick={()=>setTab("people")}>Discover professionals</button></div>}</div>
   </>:<>
    <form className="network-search" onSubmit={searchPeople}><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by name, role or location"/><button className="primary-button" type="submit">Search</button></form>
    <div className="network-people">{people.length?people.map(person=><article className="network-person" key={person.id}><div className="network-avatar">{person.image?<img src={person.image} alt=""/>:initials(person.name)}</div><div className="network-person-info"><strong><Link href={`/people/${person.id}`} className="network-profile-link">{person.name}</Link></strong><span>{person.headline||"Professional"}</span><span>{person.location||"Location not added"}</span>{person.bio&&<p>{person.bio.slice(0,150)}{person.bio.length>150?"…":""}</p>}</div><button className={person.is_following?"network-follow following":"network-follow"} onClick={()=>toggleFollow(person)}>{person.is_following?"Following":"Follow"}</button></article>):<div className="panel"><h3>No professionals found</h3><p className="muted">Try another name, role or location. Public profiles appear here.</p></div>}</div>
   </>}
  </div>
 </main>;
}
