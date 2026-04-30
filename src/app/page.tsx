"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import API from "@/lib/api";
import {
  ZONES, REGION_MAP, ZONE_GROUPS, ORIENTATION_STEPS,
  JOB_TYPES, ARRIVAL_WINDOWS, DURATIONS, SPECIALTIES,
  getRegionForZone, getZoneShort, getZoneFull,
  crewNeeded, jobTypeLabel,
} from "@/lib/constants";

function StarRating({ rating }: { rating: number | null }) {
  if (!rating) return <span className="text-ptn-muted text-xs">—</span>;
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(s => <span key={s} style={{color: s<=Math.round(rating)?"#d4a843":"#1e2d4a",fontSize:14}}>★</span>)}
      <span className="text-ptn-gold text-xs ml-1 font-semibold">{rating.toFixed(1)}</span>
    </div>
  );
}

function Badge({ children, color = "#d4a843" }: { children: React.ReactNode; color?: string }) {
  return <span style={{background:color+"18",color,border:"1px solid "+color+"30"}} className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase whitespace-nowrap">{children}</span>;
}

function ZoneBadge({ zone }: { zone: string }) { const z = ZONES.find(x => x.id === zone); return z ? <Badge color="#2dd4bf">{z.short}</Badge> : null; }
function TierBadge({ tier }: { tier: string | null }) { return tier ? <Badge color={tier==="A"?"#d4a843":"#6b8afd"}>{tier}-Team</Badge> : <Badge color="#5a6380">unranked</Badge>; }
function StatusDot({ status }: { status: string }) { const c: Record<string,string>={active:"#34d399",orientation:"#d4a843",inactive:"#ef4444",benched:"#f59e0b"}; return <span className="inline-block w-2 h-2 rounded-full" style={{background:c[status]||"#666",boxShadow:"0 0 6px "+(c[status]||"#666")+"60"}} />; }

function MobileIcon({ mobile, size = 18, onClick }: { mobile: boolean; size?: number; onClick?: () => void }) {
  return (
    <span onClick={onClick} title={mobile?"Has vehicle":"Needs ride"} className="inline-flex items-center justify-center rounded-md shrink-0" style={{width:size+6,height:size+6,background:mobile?"rgba(52,211,153,0.12)":"rgba(239,68,68,0.08)",border:"1px solid "+(mobile?"rgba(52,211,153,0.3)":"rgba(239,68,68,0.2)"),cursor:onClick?"pointer":"default"}}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 17h14M5 17a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2M5 17l-1 3h2M19 17l1 3h-2" stroke={mobile?"#34d399":"#ef4444"} fill={mobile?"#34d39930":"none"} />
        <circle cx="7.5" cy="17" r="1.5" stroke={mobile?"#34d399":"#ef4444"} fill={mobile?"#34d39930":"none"} />
        <circle cx="16.5" cy="17" r="1.5" stroke={mobile?"#34d399":"#ef4444"} fill={mobile?"#34d39930":"none"} />
        {!mobile && <line x1="3" y1="3" x2="21" y2="21" stroke="#ef4444" strokeWidth="2.5" />}
      </svg>
    </span>
  );
}

function ZoneOptions({ withPin }: { withPin?: boolean }) {
  return <>{ZONE_GROUPS.map(g => <optgroup key={g.label} label={g.label}>{g.ids.map(id => { const z=ZONES.find(x=>x.id===id); return z?<option key={z.id} value={z.id}>{withPin?"📍 ":""}{z.label}</option>:null; })}</optgroup>)}</>;
}

export default function Home() {
  const [movers, setMovers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("roster");
  const [search, setSearch] = useState("");
  const [filterTier, setFilterTier] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterZone, setFilterZone] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [expandedCard, setExpandedCard] = useState<number|null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMover, setEditingMover] = useState<any>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number|null>(null);
  const [confirmClearRoster, setConfirmClearRoster] = useState(false);
  const [selectedForJob, setSelectedForJob] = useState<number[]>([]);
  const [jobDetails, setJobDetails] = useState({type:"2-man",date:"",arrivalWindow:"9-10",duration:"3",address:"",zone:"all",crewPay:"",jobRate:"",notes:""});
  const [showAllMovers, setShowAllMovers] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showBulkOrientationModal, setShowBulkOrientationModal] = useState(false);
  const [docs, setDocs] = useState<any[]>(() => {
    try { const s = localStorage.getItem("ptn_docs"); return s ? JSON.parse(s) : []; } catch { return []; }
  });
  const [showAddDocModal, setShowAddDocModal] = useState(false);
  const [showSendDocModal, setShowSendDocModal] = useState<any>(null);
  const [calendarWeekOffset, setCalendarWeekOffset] = useState(0);
  const [toast, setToast] = useState<string|null>(null);
  const [authed, setAuthed] = useState(false);
  const [pin, setPin] = useState("");
  const [authError, setAuthError] = useState("");

  const loadData = useCallback(async () => {
    try { const [m,j] = await Promise.all([API.getMovers(),API.getJobs()]); setMovers(m); setJobs(j); } catch(e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { if(authed) loadData(); }, [authed, loadData]);
  useEffect(() => { if(toast){const t=setTimeout(()=>setToast(null),3000);return()=>clearTimeout(t);} }, [toast]);
  useEffect(() => { try { localStorage.setItem("ptn_docs", JSON.stringify(docs)); } catch {} }, [docs]);

  const handleLogin = async () => { const r = await API.login(pin); if(r.authenticated){setAuthed(true);setAuthError("");}else{setAuthError("Invalid PIN");} };
  const saveMover = async (d: any) => { if(editingMover){await API.updateMover(editingMover.id,d);}else{await API.createMover(d);} setShowAddModal(false); setEditingMover(null); loadData(); };
  const updateMover = async (id: number, u: any) => { await API.updateMover(id,u); loadData(); };
  const deleteMover = async (id: number) => { await API.deleteMover(id); setConfirmDeleteId(null); setExpandedCard(null); loadData(); };
  const clearRoster = async () => { for(const m of movers){await API.deleteMover(m.id);} setConfirmClearRoster(false); loadData(); };
  const bookJob = async () => { if(!jobDetails.date){alert("Set a date first.");return} await API.createJob({...jobDetails,crewIds:selectedForJob}); setSelectedForJob([]); setJobDetails({type:"2-man",date:"",arrivalWindow:"9-10",duration:"3",address:"",zone:"all",crewPay:"",jobRate:"",notes:""}); setTab("calendar"); loadData(); };
  const deleteJob = async (id: number) => { await API.deleteJob(id); loadData(); };

  function parseCSV(text: string) {
    const rawRows: string[][] = []; let current = ""; let inQuotes = false; let row: string[] = [];
    for (let i = 0; i < text.length; i++) {
      const ch = text[i], next = text[i+1];
      if (inQuotes) { if (ch==='"'&&next==='"'){current+='"';i++} else if(ch==='"'){inQuotes=false} else{current+=ch} }
      else { if(ch==='"'){inQuotes=true} else if(ch===','){row.push(current.trim());current=""} else if(ch==='\n'||(ch==='\r'&&next==='\n')){row.push(current.trim());current="";if(row.some(c=>c!==""))rawRows.push(row);row=[];if(ch==='\r')i++} else{current+=ch} }
    }
    row.push(current.trim()); if(row.some(c=>c!==""))rawRows.push(row);
    if(rawRows.length<2) return [];
    let headerIdx=0;
    for(let r=0;r<Math.min(rawRows.length,10);r++){if(rawRows[r].some(c=>c.toLowerCase()==="name")){headerIdx=r;break}}
    const headers=rawRows[headerIdx];
    return rawRows.slice(headerIdx+1).filter(r=>r.some(c=>c!=="")).map(r=>{const obj:Record<string,string>={};headers.forEach((h,idx)=>{obj[h]=r[idx]||""});return obj});
  }

  function normalizeZone(val: string) {
    if(!val) return "other";
    const v=val.toLowerCase();
    const match=ZONES.find(z=>z.id===v||z.label.toLowerCase().includes(v)||z.short.toLowerCase()===v);
    return match?match.id:"other";
  }

  const handleCSVImport = async (file: File) => {
    const text = await file.text();
    const rows = parseCSV(text);
    if(!rows.length){alert("No data found.");return}
    const headers = Object.keys(rows[0]);
    const FIELD_KEYS = ["name","phone","email","zone","mobile","tier","status","availability","payRate","rating","jobsCompleted","hireDate","specialties","notes"];
    const mapping: Record<string,string> = {};
    FIELD_KEYS.forEach((key,i) => { if(headers[i]) mapping[key]=headers[i]; });

    let count = 0;
    for (const row of rows) {
      const get = (key: string) => { const col=mapping[key]; return col&&row[col]!=null?String(row[col]).trim():""; };
      const name = get("name");
      if(!name) continue;
      const mobileVal = get("mobile").toLowerCase();
      await API.createMover({
        name,
        phone: get("phone"),
        email: get("email"),
        zone: normalizeZone(get("zone")),
        mobile: mobileVal==="yes"||mobileVal==="true"||mobileVal==="1"||mobileVal==="y",
        tier: (()=>{const v=get("tier").toUpperCase();return v==="A"||v==="B"?v:null})(),
        status: (()=>{const v=get("status").toLowerCase();return["active","orientation","inactive","benched"].includes(v)?v:"orientation"})(),
        orientationStep: 1,
        hireDate: get("hireDate")||new Date().toISOString().split("T")[0],
        rating: parseFloat(get("rating"))||null,
        payRate: parseInt(get("payRate"))||25,
        jobsCompleted: parseInt(get("jobsCompleted"))||0,
        specialties: get("specialties")?get("specialties").split(/[,;|]/).map((s:string)=>s.trim().toLowerCase()).filter(Boolean):[],
        availability: (()=>{const v=get("availability").toLowerCase().replace(/[\s-]/g,"");if(v.includes("full"))return"full-time";if(v.includes("part"))return"part-time";if(v.includes("weekend"))return"weekends";if(v.includes("call"))return"on-call";return"full-time"})(),
        notes: get("notes"),
      });
      count++;
    }
    setShowImportModal(false);
    setToast("Imported "+count+" movers");
    loadData();
  };

  const buildExportCSV = () => {
    const header = "Name,Phone,Email,Zone,Mobile,Tier,Status,Availability,Pay Rate,Rating,Jobs Completed,Hire Date,Specialties,Notes";
    const esc = (v: any) => { const s=String(v==null?"":v); return s.includes(",")||s.includes('"')?'"'+s.replace(/"/g,'""')+'"':s; };
    const rows = movers.map(m => [esc(m.name),esc(m.phone),esc(m.email||""),esc(getZoneFull(m.zone)),m.mobile?"yes":"no",esc(m.tier||""),esc(m.status),esc(m.availability),m.payRate||25,m.rating!=null?m.rating:"",m.jobsCompleted||0,esc(m.hireDate),esc((m.specialties||[]).join(", ")),esc(m.notes||"")].join(","));
    return header+"\n"+rows.join("\n");
  };

  const [bulkText, setBulkText] = useState("");
  const handleBulkOrientation = async () => {
    const lines = bulkText.split("\n").map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) { alert("Enter at least one applicant."); return; }
    let count = 0;
    for (const line of lines) {
      const parts = line.split(/[,\t]/).map(s => s.trim());
      const name = parts[0];
      if (!name) continue;
      await API.createMover({
        name,
        phone: parts[1] || "",
        email: parts[2] || "",
        zone: parts[3] ? normalizeZone(parts[3]) : "other",
        status: "orientation",
        orientationStep: 1,
        mobile: false,
        tier: null,
        payRate: 25,
        availability: "full-time",
        hireDate: new Date().toISOString().split("T")[0],
        specialties: [],
        notes: "",
      });
      count++;
    }
    setBulkText("");
    setShowBulkOrientationModal(false);
    setToast("Added " + count + " applicants to orientation");
    loadData();
  };

  const filtered = useMemo(() => {
    return movers.filter(m => {
      const ms=!search||m.name.toLowerCase().includes(search.toLowerCase())||(m.phone||"").includes(search);
      const mt=filterTier==="all"||(filterTier==="unranked"?!m.tier:m.tier===filterTier);
      const mst=filterStatus==="all"||m.status===filterStatus;
      const mz=filterZone==="all"||(REGION_MAP[filterZone]||[filterZone]).includes(m.zone);
      return ms&&mt&&mst&&mz;
    }).sort((a,b) => {
      if(sortBy==="name")return a.name.localeCompare(b.name);
      if(sortBy==="zone")return(a.zone||"").localeCompare(b.zone||"");
      if(sortBy==="rating")return(b.rating||0)-(a.rating||0);
      if(sortBy==="jobs")return(b.jobsCompleted||0)-(a.jobsCompleted||0);
      if(sortBy==="tier"){const o:Record<string,number>={A:0,B:1};return(o[a.tier]??2)-(o[b.tier]??2);}
      return 0;
    });
  }, [movers,search,filterTier,filterStatus,filterZone,sortBy]);

  const activeMovers = useMemo(()=>movers.filter(m=>m.status==="active"),[movers]);
  const orientationMovers = useMemo(()=>movers.filter(m=>m.status==="orientation"),[movers]);
  const aTeam = useMemo(()=>activeMovers.filter(m=>m.tier==="A"),[activeMovers]);
  const bTeam = useMemo(()=>activeMovers.filter(m=>m.tier==="B"),[activeMovers]);
  const assembleMovers = useMemo(() => {
    let list=[...activeMovers];
    if(jobDetails.zone&&jobDetails.zone!=="all"&&!showAllMovers){const jr=getRegionForZone(jobDetails.zone);list=list.filter(m=>getRegionForZone(m.zone)===jr);}
    if(jobDetails.zone&&jobDetails.zone!=="all"){list.sort((a,b)=>{const ae=a.zone===jobDetails.zone?0:1;const be=b.zone===jobDetails.zone?0:1;return ae!==be?ae-be:a.name.localeCompare(b.name);});}
    return list;
  },[activeMovers,jobDetails.zone,showAllMovers]);

  const regionLabels:Record<string,string>={all:"All Zones",itp:"ITP",north:"North","nw-west":"NW / West",east:"East",south:"South",other:"Other"};
  const TABS=["roster","orientation","teams","assemble","calendar","docs"];
  const needed=crewNeeded(jobDetails.type);const selected=selectedForJob.length;const crewReady=selected>=needed;
  const inp="w-full bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm outline-none focus:border-ptn-gold";
  const lbl="text-[11px] font-semibold text-ptn-text2 mb-1 block";

  if(!authed) return (
    <div className="min-h-screen bg-ptn-navy flex items-center justify-center p-4">
      <div className="bg-ptn-surface border border-ptn-border rounded-2xl p-8 w-full max-w-sm text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-ptn-gold to-ptn-gold-dim flex items-center justify-center text-ptn-navy font-extrabold text-2xl mx-auto mb-4">PTN</div>
        <h1 className="text-xl font-extrabold mb-1">Crew Operations</h1>
        <p className="text-ptn-text2 text-sm mb-6">Enter your PIN to continue</p>
        <input type="password" value={pin} onChange={e=>setPin(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleLogin()} placeholder="PIN" className="w-full bg-ptn-navy border border-ptn-border rounded-lg p-3 text-center text-2xl tracking-[0.5em] text-ptn-text mb-4 outline-none focus:border-ptn-gold" maxLength={6} />
        {authError&&<p className="text-red-400 text-sm mb-4">{authError}</p>}
        <button onClick={handleLogin} className="w-full py-3 rounded-lg bg-gradient-to-r from-ptn-gold to-ptn-gold-dim text-ptn-navy font-bold text-sm">Unlock</button>
      </div>
    </div>
  );

  if(loading) return <div className="min-h-screen bg-ptn-navy flex items-center justify-center"><div className="text-ptn-gold font-bold animate-pulse">Loading PTN Crew Ops...</div></div>;

  return (
    <div className="min-h-screen bg-ptn-navy text-ptn-text" style={{fontFamily:"'Plus Jakarta Sans',sans-serif"}}>
      {toast&&<div className="fixed top-4 left-1/2 -translate-x-1/2 z-[2000] bg-emerald-400 text-ptn-navy px-6 py-2.5 rounded-xl font-bold text-sm shadow-lg">{toast}</div>}

      {/* HEADER */}
      <div className="bg-gradient-to-br from-ptn-surface to-[#0a1628] border-b border-ptn-border px-4 py-5 sticky top-0 z-50">
        <div className="flex items-center justify-between mb-4 max-w-4xl mx-auto">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-ptn-gold to-ptn-gold-dim flex items-center justify-center text-ptn-navy font-extrabold shadow-lg">PTN</div>
            <div><h1 className="text-lg font-extrabold tracking-tight">Movers Database</h1><p className="text-[11px] text-ptn-text2">Protect The Nest — Crew Operations</p></div>
          </div>
          <div className="flex gap-3 text-[11px] text-ptn-text2 items-center">
            <span><strong className="text-emerald-400 text-base">{activeMovers.length}</strong> Active</span>
            <span><strong className="text-ptn-gold text-base">{orientationMovers.length}</strong> Pipeline</span>
            <span><strong className="text-ptn-text text-base">{movers.length}</strong> Total</span>
            <button onClick={()=>{setAuthed(false);setPin("");}} className="ml-2 w-8 h-8 rounded-lg border border-ptn-border bg-ptn-surface2 flex items-center justify-center text-ptn-muted hover:text-red-400 hover:border-red-400/30 transition-all" title="Lock">🔒</button>
          </div>
        </div>
        <div className="flex gap-1 bg-ptn-surface rounded-xl p-0.5 max-w-4xl mx-auto">
          {TABS.map(t=><button key={t} onClick={()=>setTab(t)} className="flex-1 py-2 rounded-lg text-[11px] capitalize tracking-wide" style={{background:tab===t?"linear-gradient(135deg,#d4a843,#b8912e)":"transparent",color:tab===t?"#070d18":"#9ba3b8",fontWeight:tab===t?700:500}}>{t==="assemble"?"⚡ Assemble":t==="teams"?"A / B Teams":t==="calendar"?"📅 Calendar":t==="docs"?"📁 Docs":t}</button>)}
        </div>
      </div>

      <div className="px-4 max-w-4xl mx-auto pb-10">
        {/* ROSTER */}
        {tab==="roster"&&<div className="mt-4">
          <div className="flex gap-1.5 flex-wrap">
            <input placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)} className={inp+" flex-1 min-w-[150px]"} />
            <select value={filterZone} onChange={e=>setFilterZone(e.target.value)} className={inp+" w-[140px]"}><option value="all">All Zones</option><option value="itp">ITP</option><option value="north">North</option><option value="nw-west">NW/West</option><option value="east">East</option><option value="south">South</option><option value="other">Other</option></select>
            <select value={filterTier} onChange={e=>setFilterTier(e.target.value)} className={inp+" w-[90px]"}><option value="all">Tiers</option><option value="A">A</option><option value="B">B</option><option value="unranked">—</option></select>
            <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} className={inp+" w-[100px]"}><option value="all">Status</option><option value="active">Active</option><option value="orientation">Orient.</option><option value="inactive">Inactive</option><option value="benched">Benched</option></select>
          </div>
          <div className="flex gap-1.5 mt-2 justify-between flex-wrap">
            <div className="flex gap-1 items-center"><span className="text-[11px] text-ptn-muted font-semibold">Sort:</span>{["name","zone","tier","rating","jobs"].map(s=><button key={s} onClick={()=>setSortBy(s)} className="px-2 py-1 rounded-md border border-ptn-border text-[11px] capitalize" style={{background:sortBy===s?"#d4a843":"transparent",color:sortBy===s?"#070d18":"#9ba3b8",fontWeight:sortBy===s?700:500}}>{s}</button>)}</div>
            <div className="flex gap-1.5 flex-wrap">
              {confirmClearRoster?<div className="flex gap-1.5 items-center"><span className="text-[11px] text-red-400 font-semibold">Delete all?</span><button onClick={clearRoster} className="px-3 py-1.5 rounded-lg bg-red-500 text-white font-bold text-xs">Yes</button><button onClick={()=>setConfirmClearRoster(false)} className="px-3 py-1.5 rounded-lg border border-ptn-border text-ptn-text2 text-xs">No</button></div>:<button onClick={()=>setConfirmClearRoster(true)} className="px-3 py-1.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 font-bold text-xs">🗑 Clear</button>}
              <button onClick={()=>setShowExportModal(true)} className="px-3 py-1.5 rounded-lg border border-ptn-border bg-ptn-surface2 text-ptn-gold font-bold text-xs">📤 Export</button>
              <button onClick={()=>setShowImportModal(true)} className="px-3 py-1.5 rounded-lg border border-ptn-border bg-ptn-surface2 text-[#2dd4bf] font-bold text-xs">📥 Import</button>
              <button onClick={()=>{setEditingMover(null);setShowAddModal(true)}} className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-ptn-gold to-ptn-gold-dim text-ptn-navy font-bold text-xs">+ Add</button>
            </div>
          </div>
          <div className="text-[11px] text-ptn-muted mt-2 mb-1.5">{filtered.length} mover{filtered.length!==1?"s":""}{filterZone!=="all"?" in "+regionLabels[filterZone]:""}</div>
          {filtered.map(m=><div key={m.id} onClick={()=>setExpandedCard(expandedCard===m.id?null:m.id)} className="bg-ptn-surface border border-ptn-border rounded-xl px-4 py-3.5 mb-2 cursor-pointer" style={{borderLeft:m.tier==="A"?"3px solid #d4a843":m.tier==="B"?"3px solid #6b8afd":"3px solid #1e2d4a"}}>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2.5"><StatusDot status={m.status} /><div><div className="font-bold text-sm flex items-center gap-1.5">{m.name} <MobileIcon mobile={m.mobile} size={14}/></div><div className="text-[11px] text-ptn-text2 mt-0.5 flex items-center gap-1.5">{m.phone} <ZoneBadge zone={m.zone}/></div></div></div>
              <div className="flex items-center gap-2"><TierBadge tier={m.tier}/><StarRating rating={m.rating}/></div>
            </div>
            {(m.specialties?.length>0||m.notes)&&<div className="mt-2 pt-2 border-t border-ptn-border">{m.specialties?.length>0&&<div className="flex gap-1 flex-wrap mb-1">{m.specialties.map((s:string)=><Badge key={s} color="#6b8afd">{s}</Badge>)}</div>}{m.notes&&<p className="text-[11px] text-ptn-text2 italic">&ldquo;{m.notes}&rdquo;</p>}</div>}
            {expandedCard===m.id&&<div className="mt-3 pt-3 border-t border-ptn-border">
              <div className="grid grid-cols-2 gap-2 text-xs"><div><span className="text-ptn-muted">Pay: </span><span className="text-emerald-400 font-bold">${m.payRate||25}/hr</span></div><div><span className="text-ptn-muted">Jobs: </span>{m.jobsCompleted}</div><div><span className="text-ptn-muted">Email: </span>{m.email||"—"}</div><div><span className="text-ptn-muted">Hired: </span>{m.hireDate}</div><div><span className="text-ptn-muted">Avail: </span>{m.availability}</div><div><span className="text-ptn-muted">Zone: </span><span className="text-[#2dd4bf]">{getZoneFull(m.zone)}</span></div></div>
              <div className="mt-3 flex gap-1.5 flex-wrap">
                <button onClick={e=>{e.stopPropagation();setEditingMover(m);setShowAddModal(true)}} className="px-3 py-1.5 rounded-md border border-ptn-border bg-ptn-surface2 text-ptn-text2 text-[11px] font-semibold">Edit</button>
                <button onClick={e=>{e.stopPropagation();updateMover(m.id,{mobile:!m.mobile})}} className="px-3 py-1.5 rounded-md border border-ptn-border bg-ptn-surface2 text-[11px] font-semibold" style={{color:m.mobile?"#34d399":"#ef4444"}}>{m.mobile?"🚗 Mobile":"🚗 No Car"}</button>
                <button onClick={e=>{e.stopPropagation();updateMover(m.id,{tier:m.tier==="A"?"B":"A"})}} className="px-3 py-1.5 rounded-md border border-ptn-border bg-ptn-surface2 text-ptn-gold text-[11px] font-semibold">→ {m.tier==="A"?"B":"A"}</button>
                <button onClick={e=>{e.stopPropagation();updateMover(m.id,{status:m.status==="active"?"benched":"active"})}} className="px-3 py-1.5 rounded-md border border-ptn-border bg-ptn-surface2 text-amber-400 text-[11px] font-semibold">{m.status==="active"?"Bench":"Activate"}</button>
                {confirmDeleteId===m.id?<><button onClick={e=>{e.stopPropagation();deleteMover(m.id)}} className="px-3 py-1.5 rounded-md bg-red-500 text-white text-[11px] font-bold">Yes</button><button onClick={e=>{e.stopPropagation();setConfirmDeleteId(null)}} className="px-3 py-1.5 rounded-md border border-ptn-border text-ptn-text2 text-[11px]">No</button></>:<button onClick={e=>{e.stopPropagation();setConfirmDeleteId(m.id)}} className="px-3 py-1.5 rounded-md border border-ptn-border bg-ptn-surface2 text-red-400 text-[11px] font-semibold">Remove</button>}
              </div>
            </div>}
          </div>)}
        </div>}

        {/* ORIENTATION */}
        {tab==="orientation"&&<div className="mt-5">
          <div className="flex justify-between items-center mb-4"><h2 className="text-base font-bold">Orientation Pipeline</h2><div className="flex gap-1.5"><button onClick={()=>setShowBulkOrientationModal(true)} className="px-3 py-1.5 rounded-lg border border-ptn-border bg-ptn-surface2 text-[#2dd4bf] font-bold text-[11px]">📥 Bulk Upload</button><button onClick={()=>{setEditingMover(null);setShowAddModal(true)}} className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-ptn-gold to-ptn-gold-dim text-ptn-navy font-bold text-[11px]">+ New Recruit</button></div></div>
          <div className="grid grid-cols-5 gap-1.5">{ORIENTATION_STEPS.map(step=>{const inStep=movers.filter(m=>m.status==="orientation"&&m.orientationStep===step.step);return <div key={step.step} className="bg-ptn-surface border border-ptn-border rounded-xl p-2.5" style={{borderTop:"3px solid "+(step.step===5?"#34d399":"#d4a843")}}><div className="flex justify-between items-center mb-2"><div><div className="text-[9px] text-ptn-muted font-semibold uppercase tracking-wider">Step {step.step}</div><div className="text-xs font-bold mt-0.5">{step.label}</div></div><span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold" style={{background:inStep.length?"#d4a843":"#131d33",color:inStep.length?"#070d18":"#5a6380"}}>{inStep.length}</span></div><div className="text-[9px] text-ptn-muted mb-2">{step.desc}</div>{inStep.map(m=><div key={m.id} className="bg-ptn-surface2 border border-ptn-border rounded-lg p-2 mb-1.5"><div className="font-semibold text-[11px] flex items-center gap-1">{m.name} <MobileIcon mobile={m.mobile} size={11}/></div><div className="text-[9px] text-ptn-text2 mt-0.5">{m.phone}<span className="text-[#2dd4bf]"> • {getZoneShort(m.zone)}</span></div><div className="flex gap-1 mt-1.5">{step.step>1&&<button onClick={()=>updateMover(m.id,{orientationStep:m.orientationStep-1})} className="px-1.5 py-0.5 rounded border border-ptn-border text-ptn-text2 text-[9px]">Back</button>}{step.step<5?<button onClick={()=>updateMover(m.id,{orientationStep:m.orientationStep+1})} className="px-1.5 py-0.5 rounded bg-ptn-gold text-ptn-navy text-[9px] font-bold">Advance</button>:<button onClick={()=>updateMover(m.id,{status:"active",tier:"B",orientationStep:5})} className="px-1.5 py-0.5 rounded bg-emerald-400 text-ptn-navy text-[9px] font-bold">Deploy</button>}</div></div>)}{inStep.length===0&&<div className="text-[10px] text-ptn-muted text-center py-2.5 opacity-50">Empty</div>}</div>})}</div>
        </div>}

        {/* TEAMS */}
        {tab==="teams"&&<div className="mt-5"><h2 className="text-base font-bold mb-4">Team Tiers</h2><div className="grid grid-cols-2 gap-3">{[{team:aTeam,tier:"A",color:"#d4a843",label:"A-Team",sub:"Top performers",criteria:"4.5+ rating, 50+ jobs, reliable",other:"B"},{team:bTeam,tier:"B",color:"#6b8afd",label:"B-Team",sub:"Developing",criteria:"Path to A: 50 jobs, 4.5+ rating, zero no-shows",other:"A"}].map(c=><div key={c.tier} className="bg-ptn-surface rounded-2xl p-4" style={{border:"1px solid "+c.color+"40"}}><div className="flex items-center gap-2 mb-3"><div className="w-9 h-9 rounded-xl flex items-center justify-center text-base font-extrabold" style={{background:c.color,color:c.tier==="A"?"#070d18":"#fff"}}>{c.tier}</div><div><div className="font-bold text-sm">{c.label}</div><div className="text-[10px]" style={{color:c.color}}>{c.sub}</div></div></div><div className="text-[10px] text-ptn-muted mb-2.5 px-2 py-1.5 bg-ptn-surface2 rounded-md">{c.criteria}</div>{c.team.map(m=><div key={m.id} className="flex justify-between items-center py-2.5 border-b border-ptn-border"><div><div className="font-semibold text-[13px] flex items-center gap-1.5">{m.name} <MobileIcon mobile={m.mobile} size={13}/></div><div className="text-[10px] text-ptn-text2 mt-0.5 flex items-center gap-1">{m.jobsCompleted} jobs • {m.availability} <ZoneBadge zone={m.zone}/></div></div><div className="flex items-center gap-1.5"><StarRating rating={m.rating}/><button onClick={()=>updateMover(m.id,{tier:c.other})} className="px-2 py-0.5 rounded border border-ptn-border text-ptn-muted text-[10px]">{c.tier==="A"?"↓":"↑"} {c.other}</button></div></div>)}{c.team.length===0&&<div className="text-center py-5 text-ptn-muted text-xs">Empty</div>}</div>)}</div></div>}

        {/* ASSEMBLE */}
        {tab==="assemble"&&<div className="mt-5">
          <h2 className="text-base font-bold mb-1">Assemble Crew</h2><p className="text-xs text-ptn-text2 mb-4">Select a job zone to show nearby movers.</p>
          <div className="bg-ptn-surface border border-ptn-border rounded-xl p-4 mb-4"><div className="text-xs font-bold text-ptn-gold mb-2.5">Job Details</div><div className="grid grid-cols-2 gap-2"><select value={jobDetails.type} onChange={e=>setJobDetails(p=>({...p,type:e.target.value}))} className={inp}>{JOB_TYPES.map(j=><option key={j.value} value={j.value}>{j.label}</option>)}</select><select value={jobDetails.zone} onChange={e=>{setJobDetails(p=>({...p,zone:e.target.value}));setShowAllMovers(false)}} className={inp} style={{borderColor:jobDetails.zone!=="all"?"#2dd4bf":"#1e2d4a"}}><option value="all">All Zones</option><ZoneOptions withPin/></select><input type="date" value={jobDetails.date} onChange={e=>setJobDetails(p=>({...p,date:e.target.value}))} className={inp}/><select value={jobDetails.arrivalWindow} onChange={e=>setJobDetails(p=>({...p,arrivalWindow:e.target.value}))} className={inp}>{ARRIVAL_WINDOWS.map(w=><option key={w.value} value={w.value}>{w.label}</option>)}</select></div><div className="grid grid-cols-4 gap-2 mt-2"><select value={jobDetails.duration} onChange={e=>setJobDetails(p=>({...p,duration:e.target.value}))} className={inp}>{DURATIONS.map(d=><option key={d.value} value={d.value}>{d.label}</option>)}</select><input placeholder="Job rate $/hr" value={jobDetails.jobRate} onChange={e=>setJobDetails(p=>({...p,jobRate:e.target.value}))} className={inp} type="number"/><input placeholder="Crew pay $/person" value={jobDetails.crewPay} onChange={e=>setJobDetails(p=>({...p,crewPay:e.target.value}))} className={inp} type="number"/><input placeholder="Job address" value={jobDetails.address} onChange={e=>setJobDetails(p=>({...p,address:e.target.value}))} className={inp}/></div><textarea placeholder="Notes..." value={jobDetails.notes} onChange={e=>setJobDetails(p=>({...p,notes:e.target.value}))} className={inp+" mt-2 min-h-[50px]"}/></div>
          <div className="flex justify-between items-center rounded-xl px-4 py-2.5 mb-3" style={{background:crewReady?"rgba(52,211,153,0.08)":"rgba(212,168,67,0.08)",border:"1px solid "+(crewReady?"rgba(52,211,153,0.25)":"rgba(212,168,67,0.25)")}}><span className="text-xs font-semibold" style={{color:crewReady?"#34d399":"#d4a843"}}>{selected}/{needed} {crewReady?"✓ Ready":"needed"}</span>{crewReady&&<button onClick={bookJob} className="px-3.5 py-1.5 rounded-lg bg-ptn-gold text-ptn-navy font-bold text-[11px]">📅 Book</button>}</div>
          {jobDetails.zone&&jobDetails.zone!=="all"&&<div className="flex justify-between items-center mb-2"><span className="text-[11px] text-ptn-text2">{assembleMovers.length} nearby</span><button onClick={()=>setShowAllMovers(!showAllMovers)} className="px-2.5 py-1 rounded-md border border-ptn-border text-[10px] font-semibold" style={{background:showAllMovers?"#d4a843":"transparent",color:showAllMovers?"#070d18":"#9ba3b8"}}>{showAllMovers?"All":"Show All"}</button></div>}
          <div className="flex flex-col gap-1.5">{assembleMovers.map(m=>{const sel=selectedForJob.includes(m.id);const near=jobDetails.zone!=="all"&&m.zone===jobDetails.zone;return <div key={m.id} onClick={()=>setSelectedForJob(p=>p.includes(m.id)?p.filter(x=>x!==m.id):[...p,m.id])} className="flex justify-between items-center rounded-xl px-3.5 py-3 cursor-pointer" style={{background:sel?"rgba(212,168,67,0.08)":near?"rgba(45,212,191,0.05)":"#0d1526",border:sel?"2px solid #d4a843":near?"1px solid rgba(45,212,191,0.3)":"1px solid #1e2d4a"}}><div className="flex items-center gap-2.5"><div className="w-6 h-6 rounded-md flex items-center justify-center" style={{border:sel?"2px solid #d4a843":"2px solid #1e2d4a",background:sel?"#d4a843":"transparent"}}>{sel&&<span className="text-ptn-navy font-extrabold text-sm">✓</span>}</div><div><div className="font-semibold text-[13px] flex items-center gap-1.5">{m.name} <MobileIcon mobile={m.mobile} size={13}/>{near&&<span className="text-[9px] text-[#2dd4bf] font-bold uppercase">📍</span>}</div><div className="text-[10px] text-ptn-text2 flex items-center gap-1">{m.phone} • {m.availability} <ZoneBadge zone={m.zone}/></div></div></div><TierBadge tier={m.tier}/></div>})}</div>
        </div>}

        {/* CALENDAR */}
        {tab==="calendar"&&<CalendarView jobs={jobs} movers={movers} weekOffset={calendarWeekOffset} setWeekOffset={setCalendarWeekOffset} deleteJob={deleteJob} updateJob={async(id:number,data:any)=>{await API.updateJob(id,data);loadData();}}/>}

        {/* DOCS */}
        {tab==="docs"&&<div className="mt-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-base font-bold">Knowledge Base</h2>
            <button onClick={()=>setShowAddDocModal(true)} className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-ptn-gold to-ptn-gold-dim text-ptn-navy font-bold text-[11px]">+ Add Document</button>
          </div>

          {docs.length===0&&<div className="bg-ptn-surface border border-ptn-border rounded-xl p-8 text-center"><div className="text-3xl mb-2">📁</div><div className="text-sm text-ptn-muted">No documents yet. Add contractor handbook, training guides, policies, and more.</div></div>}

          {["Onboarding","Policies","Training","Other"].map(cat=>{
            const catDocs=docs.filter((d:any)=>d.category===cat);
            if(catDocs.length===0) return null;
            return <div key={cat} className="mb-4">
              <div className="text-[11px] font-bold text-ptn-muted uppercase tracking-wider mb-2">{cat}</div>
              {catDocs.map((doc:any)=><div key={doc.id} className="bg-ptn-surface border border-ptn-border rounded-xl px-4 py-3 mb-2">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="font-bold text-sm">{doc.title}</div>
                    <div className="text-[11px] text-ptn-text2 mt-0.5">{doc.description||"No description"}</div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button onClick={()=>setShowSendDocModal(doc)} className="px-2.5 py-1.5 rounded-md bg-[#6b8afd] text-white text-[10px] font-semibold">📨 Send</button>
                    <button onClick={()=>{if(doc.content){navigator.clipboard.writeText(doc.content).catch(()=>{});setToast("Copied to clipboard")}}} className="px-2.5 py-1.5 rounded-md border border-ptn-border bg-ptn-surface2 text-ptn-text2 text-[10px] font-semibold">📋</button>
                    <button onClick={()=>setDocs(prev=>prev.filter((d:any)=>d.id!==doc.id))} className="px-2 py-1.5 rounded-md border border-ptn-border bg-ptn-surface2 text-red-400 text-[10px]">✕</button>
                  </div>
                </div>
                {doc.content&&<div className="mt-2 pt-2 border-t border-ptn-border text-[11px] text-ptn-text2 whitespace-pre-wrap max-h-[100px] overflow-hidden">{doc.content.slice(0,300)}{doc.content.length>300?"...":""}</div>}
                {doc.link&&<a href={doc.link} target="_blank" rel="noopener" className="text-[11px] text-[#2dd4bf] mt-1 block">🔗 {doc.link.slice(0,50)}{doc.link.length>50?"...":""}</a>}
              </div>)}
            </div>;
          })}
        </div>}
      </div>

      {/* MODALS */}
      {showAddModal&&<div className="fixed inset-0 z-[1000] bg-black/70 flex items-center justify-center p-4" onClick={()=>setShowAddModal(false)}><div onClick={e=>e.stopPropagation()} className="bg-ptn-surface border border-ptn-border rounded-2xl p-6 w-full max-w-md max-h-[85vh] overflow-auto"><h3 className="text-base font-bold mb-4">{editingMover?"Edit Mover":"Add New Mover"}</h3><MoverForm initial={editingMover} onSave={saveMover} onCancel={()=>{setShowAddModal(false);setEditingMover(null)}}/></div></div>}

      {showImportModal&&<div className="fixed inset-0 z-[1000] bg-black/70 flex items-center justify-center p-4" onClick={()=>setShowImportModal(false)}><div onClick={e=>e.stopPropagation()} className="bg-ptn-surface border border-ptn-border rounded-2xl p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4"><h3 className="text-base font-bold">Import Movers from CSV</h3><button onClick={()=>setShowImportModal(false)} className="text-ptn-muted text-lg">✕</button></div>
        <label className="block border-2 border-dashed border-ptn-border rounded-xl p-8 text-center cursor-pointer">
          <div className="text-3xl mb-2">📄</div>
          <div className="text-sm font-semibold">Tap to select your .csv file</div>
          <div className="text-[11px] text-ptn-muted mt-1">Save Excel as CSV first</div>
          <input type="file" accept=".csv,.txt" onChange={e=>{const f=e.target.files?.[0];if(f)handleCSVImport(f)}} className="block mt-3 text-xs text-ptn-text2 w-full" />
        </label>
        <div className="mt-4 p-3 bg-ptn-surface2 rounded-lg text-[11px] text-ptn-text2 leading-relaxed">
          <strong className="text-ptn-gold">Expected columns:</strong><br/>
          Name, Phone, Email, Zone, Mobile (yes/no), Tier (A/B), Status, Availability, Pay Rate, Rating, Jobs Completed, Hire Date, Specialties, Notes
        </div>
      </div></div>}

      {showExportModal&&<div className="fixed inset-0 z-[1000] bg-black/70 flex items-center justify-center p-4" onClick={()=>setShowExportModal(false)}><div onClick={e=>e.stopPropagation()} className="bg-ptn-surface border border-ptn-border rounded-2xl p-6 w-full max-w-lg">
        <h3 className="text-base font-bold mb-3">{"Export Roster ("+movers.length+" movers)"}</h3>
        <textarea readOnly value={buildExportCSV()} onClick={e=>{(e.target as HTMLTextAreaElement).select();navigator.clipboard.writeText(buildExportCSV()).catch(()=>{})}} className="w-full h-60 font-mono text-[11px] bg-ptn-navy border border-ptn-border text-ptn-text p-3 rounded-lg resize-y" />
        <div className="flex gap-2 mt-3">
          <button onClick={()=>{navigator.clipboard.writeText(buildExportCSV()).then(()=>{setShowExportModal(false);setToast("Copied to clipboard")}).catch(()=>{})}} className="flex-1 py-2.5 rounded-lg bg-gradient-to-r from-ptn-gold to-ptn-gold-dim text-ptn-navy font-bold text-sm">📋 Copy to Clipboard</button>
          <button onClick={()=>setShowExportModal(false)} className="px-5 py-2.5 rounded-lg border border-ptn-border text-ptn-text2 text-sm">Close</button>
        </div>
        <p className="text-[10px] text-ptn-muted mt-2 text-center">Click the text area to select all, then paste into Excel or save as .csv</p>
      </div></div>}

      {showBulkOrientationModal&&<div className="fixed inset-0 z-[1000] bg-black/70 flex items-center justify-center p-4" onClick={()=>setShowBulkOrientationModal(false)}><div onClick={e=>e.stopPropagation()} className="bg-ptn-surface border border-ptn-border rounded-2xl p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4"><h3 className="text-base font-bold">Bulk Add Applicants</h3><button onClick={()=>setShowBulkOrientationModal(false)} className="text-ptn-muted text-lg">✕</button></div>
        <p className="text-xs text-ptn-text2 mb-3">Enter one applicant per line. Format: <span className="text-ptn-gold">Name, Phone, Email, Zone</span> (only name is required)</p>
        <textarea value={bulkText} onChange={e=>setBulkText(e.target.value)} placeholder={"Marcus Johnson, 404-555-0101, marcus@email.com, Buckhead\nDarius Williams, 770-555-0202\nTerrence Brown"} className="w-full bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm outline-none focus:border-ptn-gold min-h-[200px] font-mono" />
        <div className="flex justify-between items-center mt-3">
          <span className="text-[11px] text-ptn-muted">{bulkText.split("\n").filter(l=>l.trim()).length} applicants</span>
          <div className="flex gap-2">
            <button onClick={()=>setShowBulkOrientationModal(false)} className="px-4 py-2 rounded-lg border border-ptn-border text-ptn-text2 text-sm">Cancel</button>
            <button onClick={handleBulkOrientation} className="px-5 py-2 rounded-lg bg-gradient-to-r from-ptn-gold to-ptn-gold-dim text-ptn-navy font-bold text-sm">Add All to Step 1</button>
          </div>
        </div>
      </div></div>}

      {showAddDocModal&&<AddDocModal onAdd={(doc:any)=>{setDocs(prev=>[...prev,{...doc,id:Date.now()}]);setShowAddDocModal(false);setToast("Document added")}} onClose={()=>setShowAddDocModal(false)}/>}

      {showSendDocModal&&<SendDocModal doc={showSendDocModal} movers={movers.filter(m=>m.status==="active"||m.status==="orientation")} onClose={()=>setShowSendDocModal(null)} onSend={(moverIds:number[],doc:any)=>{
        const recipients=moverIds.map(id=>movers.find((m:any)=>m.id===id)).filter(Boolean);
        const emails=recipients.map((m:any)=>m.email).filter(Boolean);
        const names=recipients.map((m:any)=>m.name).join(", ");
        const text="TO: "+names+(emails.length?"\nEmails: "+emails.join(", "):"")+"\n\nDOCUMENT: "+doc.title+"\n\n"+doc.content+(doc.link?"\n\nLink: "+doc.link:"");
        navigator.clipboard.writeText(text).catch(()=>{});
        setShowSendDocModal(null);
        setToast("Copied for "+recipients.length+" movers");
      }}/>}
    </div>
  );
}

function MoverForm({initial,onSave,onCancel}:{initial:any;onSave:(d:any)=>void;onCancel:()=>void}) {
  const [f,sF]=useState({name:initial?.name||"",phone:initial?.phone||"",email:initial?.email||"",tier:initial?.tier||"",status:initial?.status||"orientation",orientationStep:initial?.orientationStep||1,hireDate:initial?.hireDate||new Date().toISOString().split("T")[0],rating:initial?.rating||"",jobsCompleted:initial?.jobsCompleted||0,payRate:initial?.payRate||25,specialties:initial?.specialties||[],availability:initial?.availability||"full-time",zone:initial?.zone||"other",mobile:initial?.mobile||false,notes:initial?.notes||""});
  const u=(k:string,v:any)=>sF(p=>({...p,[k]:v}));
  const c="w-full bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm outline-none focus:border-ptn-gold mb-2.5";
  const l="text-[11px] font-semibold text-ptn-text2 mb-1 block";
  return <div>
    <label className={l}>Name *</label><input className={c} value={f.name} onChange={e=>u("name",e.target.value)} placeholder="First Last"/>
    <label className={l}>Phone</label><input className={c} value={f.phone} onChange={e=>u("phone",e.target.value)} placeholder="404-XXX-XXXX"/>
    <label className={l}>Email</label><input className={c} type="email" value={f.email} onChange={e=>u("email",e.target.value)} placeholder="email@example.com"/>
    <label className={l}>Zone</label><select className={c} value={f.zone} onChange={e=>u("zone",e.target.value)}><ZoneOptions/></select>
    <label className={l}>Mobile</label><button type="button" onClick={()=>u("mobile",!f.mobile)} className="w-full mb-2.5 px-3 py-2.5 rounded-lg border flex items-center gap-2 text-sm font-semibold" style={{borderColor:f.mobile?"rgba(52,211,153,0.4)":"#1e2d4a",background:f.mobile?"rgba(52,211,153,0.1)":"#0d1526",color:f.mobile?"#34d399":"#5a6380"}}><MobileIcon mobile={f.mobile} size={16}/>{f.mobile?"Has vehicle":"No vehicle"}</button>
    <div className="grid grid-cols-2 gap-2"><div><label className={l}>Status</label><select className={c} value={f.status} onChange={e=>u("status",e.target.value)}><option value="orientation">Orientation</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="benched">Benched</option></select></div><div><label className={l}>Tier</label><select className={c} value={f.tier} onChange={e=>u("tier",e.target.value)}><option value="">Unranked</option><option value="A">A-Team</option><option value="B">B-Team</option></select></div></div>
    <div className="grid grid-cols-4 gap-2"><div><label className={l}>Hired</label><input type="date" className={c} value={f.hireDate} onChange={e=>u("hireDate",e.target.value)}/></div><div><label className={l}>$/hr</label><input type="number" className={c} value={f.payRate} onChange={e=>u("payRate",e.target.value)}/></div><div><label className={l}>Rating</label><input type="number" step="0.1" min="0" max="5" className={c} value={f.rating} onChange={e=>u("rating",e.target.value)} placeholder="0-5"/></div><div><label className={l}>Jobs</label><input type="number" className={c} value={f.jobsCompleted} onChange={e=>u("jobsCompleted",e.target.value)}/></div></div>
    {f.status==="orientation"&&<div><label className={l}>Step</label><select className={c} value={f.orientationStep} onChange={e=>u("orientationStep",parseInt(e.target.value))}>{ORIENTATION_STEPS.map(s=><option key={s.step} value={s.step}>{s.step}. {s.label}</option>)}</select></div>}
    <label className={l}>Availability</label><select className={c} value={f.availability} onChange={e=>u("availability",e.target.value)}><option value="full-time">Full-Time</option><option value="part-time">Part-Time</option><option value="weekends">Weekends</option><option value="on-call">On-Call</option></select>
    <label className={l}>Specialties</label><div className="flex gap-1 flex-wrap mb-2.5">{SPECIALTIES.map(s=>{const sel=f.specialties.includes(s);return <button key={s} onClick={()=>u("specialties",sel?f.specialties.filter((x:string)=>x!==s):[...f.specialties,s])} className="px-2.5 py-1 rounded-full border border-ptn-border text-[11px]" style={{background:sel?"#6b8afd":"transparent",color:sel?"#fff":"#9ba3b8"}}>{s}</button>})}</div>
    <label className={l}>Notes</label><textarea className={c+" min-h-[50px]"} value={f.notes} onChange={e=>u("notes",e.target.value)}/>
    <div className="flex gap-2 mt-2"><button onClick={()=>{if(!f.name.trim()){alert("Name required");return}onSave({...f,rating:f.rating?parseFloat(String(f.rating)):null,jobsCompleted:parseInt(String(f.jobsCompleted))||0,payRate:parseInt(String(f.payRate))||25,tier:f.tier||null})}} className="flex-1 py-2.5 rounded-lg bg-gradient-to-r from-ptn-gold to-ptn-gold-dim text-ptn-navy font-bold text-sm">{initial?"Save":"Add Mover"}</button><button onClick={onCancel} className="px-5 py-2.5 rounded-lg border border-ptn-border text-ptn-text2 text-sm">Cancel</button></div>
  </div>;
}

function CalendarView({jobs,movers,weekOffset,setWeekOffset,deleteJob,updateJob}:any) {
  const today=new Date();const sw=new Date(today);sw.setDate(today.getDate()-today.getDay()+(weekOffset*7));
  const wd=Array.from({length:7},(_,i)=>{const d=new Date(sw);d.setDate(sw.getDate()+i);return d});
  const fmt=(d:Date)=>d.toISOString().split("T")[0];
  const dn=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],mn=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const wl=mn[wd[0].getMonth()]+" "+wd[0].getDate()+" – "+mn[wd[6].getMonth()]+" "+wd[6].getDate()+", "+wd[6].getFullYear();
  const [eid,sEid]=useState<number|null>(null);const [ef,sEf]=useState<any>({});const [cd,sCd]=useState<number|null>(null);
  const upcoming=jobs.filter((j:any)=>j.date>=fmt(today)).sort((a:any,b:any)=>a.date.localeCompare(b.date));
  const am=movers.filter((m:any)=>m.status==="active");

  return <div className="mt-5">
    <div className="flex justify-between items-center mb-4"><h2 className="text-base font-bold">Job Calendar</h2><div className="flex gap-1.5 items-center"><button onClick={()=>setWeekOffset(weekOffset-1)} className="px-2.5 py-1.5 rounded-md border border-ptn-border bg-ptn-surface2 text-ptn-text2 text-xs">‹</button><span className="text-xs font-semibold min-w-[180px] text-center">{wl}</span><button onClick={()=>setWeekOffset(weekOffset+1)} className="px-2.5 py-1.5 rounded-md border border-ptn-border bg-ptn-surface2 text-ptn-text2 text-xs">›</button>{weekOffset!==0&&<button onClick={()=>setWeekOffset(0)} className="px-2.5 py-1.5 rounded-md bg-ptn-gold text-ptn-navy text-[11px] font-bold">Today</button>}</div></div>
    <div className="grid grid-cols-7 gap-1.5">{wd.map((day,di)=>{const ds=fmt(day);const it=fmt(today)===ds;const dj=jobs.filter((j:any)=>j.date===ds);return <div key={di} className="rounded-xl p-2 min-h-[120px]" style={{background:it?"rgba(212,168,67,0.06)":"#0d1526",border:"1px solid "+(it?"rgba(212,168,67,0.3)":"#1e2d4a")}}><div className="flex justify-between items-center mb-1.5"><span className="text-[10px] font-bold uppercase tracking-wider" style={{color:it?"#d4a843":"#5a6380"}}>{dn[day.getDay()]}</span><span className="text-xs font-bold flex items-center justify-center" style={{color:it?"#070d18":"#9ba3b8",background:it?"#d4a843":"transparent",width:it?22:"auto",height:it?22:"auto",borderRadius:"50%"}}>{day.getDate()}</span></div>{dj.length===0&&<div className="text-[10px] text-ptn-muted text-center py-4 opacity-40">—</div>}{dj.map((j:any)=><div key={j.id} className="bg-ptn-surface2 border border-ptn-border rounded-md p-1.5 mb-1" style={{borderLeft:"3px solid #d4a843"}}><div className="text-[10px] font-bold text-ptn-gold">{(j.crew?.length||0)+"-Man "+(j.duration||"3")+"hr"}{j.jobRate?" • $"+j.jobRate+"/hr":""}</div><div className="text-[9px] text-ptn-text2">{j.arrivalWindow||"9-10"}</div>{j.address&&<div className="text-[9px] text-[#2dd4bf]">📍 {j.address.slice(0,20)}</div>}<div className="text-[9px] text-ptn-text2 mt-0.5">{(j.crew||[]).map((m:any)=>m.name?.split(" ")[0]).join(", ")}</div>{cd===j.id?<div className="flex gap-1 mt-1"><button onClick={()=>{deleteJob(j.id);sCd(null)}} className="px-1.5 py-0.5 rounded bg-red-500 text-white text-[8px] font-bold">Del</button><button onClick={()=>sCd(null)} className="px-1.5 py-0.5 rounded border border-ptn-border text-ptn-text2 text-[8px]">No</button></div>:<button onClick={()=>sCd(j.id)} className="px-1 py-0.5 rounded border border-ptn-border text-red-400 text-[8px] mt-1">✕</button>}</div>)}</div>})}</div>
    <div className="mt-4 bg-ptn-surface border border-ptn-border rounded-xl p-4"><h3 className="text-[13px] font-bold text-ptn-gold mb-2.5">Upcoming Jobs</h3>{upcoming.length===0&&<div className="text-[11px] text-ptn-muted text-center py-3">No upcoming jobs.</div>}{upcoming.map((j:any)=>{
      if(eid===j.id) return <div key={j.id} className="py-3 border-b border-ptn-border"><div className="text-[11px] font-bold text-ptn-gold mb-2">Editing</div><div className="grid grid-cols-2 gap-2 mb-2"><input type="date" value={ef.date||""} onChange={e=>sEf((p:any)=>({...p,date:e.target.value}))} className="bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm"/><select value={ef.arrivalWindow||"9-10"} onChange={e=>sEf((p:any)=>({...p,arrivalWindow:e.target.value}))} className="bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm">{ARRIVAL_WINDOWS.map(w=><option key={w.value} value={w.value}>{w.label}</option>)}</select><select value={ef.duration||"3"} onChange={e=>sEf((p:any)=>({...p,duration:e.target.value}))} className="bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm">{DURATIONS.map(d=><option key={d.value} value={d.value}>{d.label}</option>)}</select><select value={ef.type||"2-man"} onChange={e=>sEf((p:any)=>({...p,type:e.target.value}))} className="bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm">{JOB_TYPES.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}</select></div><div className="grid grid-cols-2 gap-2 mb-2"><input value={ef.address||""} onChange={e=>sEf((p:any)=>({...p,address:e.target.value}))} placeholder="Address" className="bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm"/><input value={ef.jobRate||""} onChange={e=>sEf((p:any)=>({...p,jobRate:e.target.value}))} placeholder="Job rate $/hr" type="number" className="bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm"/></div><div className="grid grid-cols-2 gap-2 mb-2"><input value={ef.crewPay||""} onChange={e=>sEf((p:any)=>({...p,crewPay:e.target.value}))} placeholder="Crew pay $/person" type="number" className="bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm"/><input value={ef.notes||""} onChange={e=>sEf((p:any)=>({...p,notes:e.target.value}))} placeholder="Notes" className="bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm"/></div><div className="text-[11px] font-bold text-ptn-text2 mb-1.5">Crew</div><div className="flex flex-col gap-1 mb-2 max-h-[200px] overflow-auto">{am.map((m:any)=>{const on=(ef.crewIds||[]).includes(m.id);return <div key={m.id} onClick={()=>sEf((p:any)=>({...p,crewIds:on?(p.crewIds||[]).filter((x:number)=>x!==m.id):[...(p.crewIds||[]),m.id]}))} className="flex items-center gap-2 px-2.5 py-1.5 rounded-md cursor-pointer" style={{border:on?"2px solid #d4a843":"1px solid #1e2d4a",background:on?"rgba(212,168,67,0.08)":"#131d33"}}><div className="w-4 h-4 rounded flex items-center justify-center" style={{border:on?"2px solid #d4a843":"2px solid #1e2d4a",background:on?"#d4a843":"transparent"}}>{on&&<span className="text-ptn-navy font-extrabold text-[10px]">✓</span>}</div><span className="text-xs font-semibold">{m.name}</span><MobileIcon mobile={m.mobile} size={11}/></div>})}</div><div className="flex gap-1.5"><button onClick={async()=>{await updateJob(j.id,ef);sEid(null)}} className="flex-1 py-2 rounded-lg bg-gradient-to-r from-ptn-gold to-ptn-gold-dim text-ptn-navy font-bold text-xs">Save</button><button onClick={()=>sEid(null)} className="px-4 py-2 rounded-lg border border-ptn-border text-ptn-text2 text-xs">Cancel</button></div></div>;
      return <div key={j.id} className="flex justify-between items-center py-2.5 border-b border-ptn-border"><div><div className="font-bold text-[13px] text-ptn-gold">{(j.crew?.length||0)+"-Man "+(j.duration||"3")+" Hour Job"}{j.jobRate?" — $"+j.jobRate+"/hr":""}</div><div className="text-[11px] text-ptn-text2 mt-0.5">{new Date(j.date+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})} | {j.arrivalWindow||"9-10"} arrival {j.address?" — "+j.address:""}</div><div className="text-[10px] text-ptn-text2 mt-1 flex gap-1.5 flex-wrap">{(j.crew||[]).map((m:any)=><span key={m.id} className="inline-flex items-center gap-1">{m.name?.split(" ")[0]} <MobileIcon mobile={m.mobile} size={10}/></span>)}</div></div><div className="flex gap-1.5 shrink-0"><button onClick={()=>{const crew=(j.crew||[]);const pay=j.crewPay?("Pay: $"+j.crewPay+"/person\n"):"";const lines=crew.map((m:any)=>"• "+m.name+" ("+(m.phone||"")+")"+(m.mobile?" - Has vehicle":""));const text="PTN JOB ASSIGNMENT\n\n"+(crew.length)+"-Man "+(j.duration||"3")+" Hour Job\nDate: "+j.date+"\nArrival: "+(j.arrivalWindow||"9-10")+"\nAddress: "+(j.address||"TBD")+"\n"+pay+"\nYour Crew:\n"+lines.join("\n")+(j.notes?"\n\nNotes: "+j.notes:"")+"\n\nBe on time. Represent PTN well.\n— Protect The Nest | 404-281-4842";navigator.clipboard.writeText(text).catch(()=>{});}} className="px-2.5 py-1.5 rounded-md bg-[#6b8afd] text-white text-[10px] font-semibold">📨 Send</button><button onClick={()=>{sEid(j.id);sEf({date:j.date,arrivalWindow:j.arrivalWindow||"9-10",duration:j.duration||"3",type:j.type,address:j.address||"",notes:j.notes||"",crewPay:j.crewPay||"",jobRate:j.jobRate||"",crewIds:(j.crew||[]).map((c:any)=>c.id)})}} className="px-2.5 py-1.5 rounded-md border border-ptn-border bg-ptn-surface2 text-ptn-text2 text-[10px] font-semibold">Edit</button></div></div>;
    })}</div>
  </div>;
}

function AddDocModal({ onAdd, onClose }: { onAdd: (doc: any) => void; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Onboarding");
  const [content, setContent] = useState("");
  const [link, setLink] = useState("");
  const c = "w-full bg-ptn-navy border border-ptn-border rounded-lg px-3 py-2 text-sm outline-none focus:border-ptn-gold mb-2.5";
  const l = "text-[11px] font-semibold text-ptn-text2 mb-1 block";
  return (
    <div className="fixed inset-0 z-[1000] bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="bg-ptn-surface border border-ptn-border rounded-2xl p-6 w-full max-w-md max-h-[85vh] overflow-auto">
        <div className="flex justify-between items-center mb-4"><h3 className="text-base font-bold">Add Document</h3><button onClick={onClose} className="text-ptn-muted text-lg">✕</button></div>
        <label className={l}>Title *</label><input className={c} value={title} onChange={e => setTitle(e.target.value)} placeholder="Contractor Handbook" />
        <label className={l}>Category</label><select className={c} value={category} onChange={e => setCategory(e.target.value)}><option>Onboarding</option><option>Policies</option><option>Training</option><option>Other</option></select>
        <label className={l}>Description</label><input className={c} value={description} onChange={e => setDescription(e.target.value)} placeholder="Short description..." />
        <label className={l}>Document Content</label><textarea className={c + " min-h-[150px] font-mono"} value={content} onChange={e => setContent(e.target.value)} placeholder="Paste document text here..." />
        <label className={l}>Link (optional)</label><input className={c} value={link} onChange={e => setLink(e.target.value)} placeholder="https://drive.google.com/..." />
        <div className="flex gap-2 mt-2">
          <button onClick={() => { if (!title.trim()) { alert("Title required"); return; } onAdd({ title, description, category, content, link }); }} className="flex-1 py-2.5 rounded-lg bg-gradient-to-r from-ptn-gold to-ptn-gold-dim text-ptn-navy font-bold text-sm">Add Document</button>
          <button onClick={onClose} className="px-5 py-2.5 rounded-lg border border-ptn-border text-ptn-text2 text-sm">Cancel</button>
        </div>
      </div>
    </div>
  );
}

function SendDocModal({ doc, movers, onClose, onSend }: { doc: any; movers: any[]; onClose: () => void; onSend: (ids: number[], doc: any) => void }) {
  const [selected, setSelected] = useState<number[]>([]);
  const allIds = movers.map((m: any) => m.id);
  const allSelected = selected.length === allIds.length && allIds.length > 0;
  return (
    <div className="fixed inset-0 z-[1000] bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className="bg-ptn-surface border border-ptn-border rounded-2xl p-6 w-full max-w-md max-h-[85vh] overflow-auto">
        <div className="flex justify-between items-center mb-2"><h3 className="text-base font-bold">Send: {doc.title}</h3><button onClick={onClose} className="text-ptn-muted text-lg">✕</button></div>
        <p className="text-xs text-ptn-text2 mb-3">Select movers to send this document to.</p>
        <button onClick={() => setSelected(allSelected ? [] : allIds)} className="w-full mb-2 px-3 py-2 rounded-lg border border-ptn-border text-sm font-semibold" style={{ background: allSelected ? "rgba(212,168,67,0.1)" : "#131d33", color: allSelected ? "#d4a843" : "#9ba3b8", borderColor: allSelected ? "rgba(212,168,67,0.4)" : "#1e2d4a" }}>
          {allSelected ? "All Selected (" + allIds.length + ")" : "Select All (" + allIds.length + ")"}
        </button>
        <div className="flex flex-col gap-1 mb-3 max-h-[250px] overflow-auto">
          {movers.map((m: any) => {
            const on = selected.includes(m.id);
            return (
              <div key={m.id} onClick={() => setSelected(prev => on ? prev.filter(x => x !== m.id) : [...prev, m.id])} className="flex items-center gap-2 px-2.5 py-2 rounded-md cursor-pointer" style={{ border: on ? "2px solid #d4a843" : "1px solid #1e2d4a", background: on ? "rgba(212,168,67,0.08)" : "#131d33" }}>
                <div className="w-4 h-4 rounded flex items-center justify-center" style={{ border: on ? "2px solid #d4a843" : "2px solid #1e2d4a", background: on ? "#d4a843" : "transparent" }}>{on && <span className="text-ptn-navy font-extrabold text-[10px]">✓</span>}</div>
                <span className="text-xs font-semibold">{m.name}</span>
                <span className="text-[10px] text-ptn-text2">{m.phone}</span>
                {m.email && <span className="text-[10px] text-ptn-muted">{m.email}</span>}
              </div>
            );
          })}
        </div>
        <div className="flex gap-2">
          <button onClick={() => { if (selected.length === 0) { alert("Select at least one mover."); return; } onSend(selected, doc); }} className="flex-1 py-2.5 rounded-lg bg-[#6b8afd] text-white font-bold text-sm">{"Send to " + selected.length + " mover" + (selected.length !== 1 ? "s" : "")}</button>
          <button onClick={onClose} className="px-5 py-2.5 rounded-lg border border-ptn-border text-ptn-text2 text-sm">Cancel</button>
        </div>
      </div>
    </div>
  );
}
