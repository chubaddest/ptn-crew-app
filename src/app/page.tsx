"use client";
import { useState, useEffect, useMemo, useCallback } from "react";
import API from "@/lib/api";
import {
  ZONES, REGION_MAP, ORIENTATION_STEPS,
  JOB_TYPES, ARRIVAL_WINDOWS, DURATIONS, SPECIALTIES,
  getRegionForZone, getZoneShort, getZoneFull,
  crewNeeded, jobTypeLabel,
} from "@/lib/constants";

/* ═══════════════════════════════════════════════════ */
/*  MICRO COMPONENTS                                   */
/* ═══════════════════════════════════════════════════ */
const ZONE_GRP = [
  {label:"ITP",ids:["downtown","midtown","buckhead","brookhaven","druid-hills","decatur","east-atlanta","grant-park","west-end","westside","collier-hills"]},
  {label:"North",ids:["sandy-springs","roswell","alpharetta","johns-creek","cumming","suwanee","buford","duluth","norcross","chamblee","tucker"]},
  {label:"NW / West",ids:["marietta","east-cobb","west-cobb","kennesaw","woodstock","smyrna","mableton","powder-springs","dallas"]},
  {label:"East",ids:["stone-mountain","lithonia","snellville","lawrenceville","loganville","conyers","clarkston"]},
  {label:"South",ids:["college-park","hapeville","union-city","fairburn","peachtree-city","jonesboro","stockbridge","douglasville","newnan","canton"]},
  {label:"Other",ids:["other"]},
];

function ZoneOptions({withPin}:{withPin?:boolean}) {
  return <>{ZONE_GRP.map(g=><optgroup key={g.label} label={g.label}>{g.ids.map(id=>{const z=ZONES.find(x=>x.id===id);return z?<option key={z.id} value={z.id}>{withPin?"📍 ":""}{z.label}</option>:null})}</optgroup>)}</>;
}

function Stars({r}:{r:number|null}) {
  if(!r) return <span className="text-[var(--muted)] text-[11px] font-mono">—</span>;
  return <div className="flex items-center gap-[2px]">{[1,2,3,4,5].map(s=><span key={s} className="text-[13px]" style={{color:s<=Math.round(r)?"var(--gold)":"var(--border)"}}>★</span>)}<span className="text-[var(--gold)] text-[11px] ml-1 font-semibold font-mono">{r.toFixed(1)}</span></div>;
}

function Pill({children,color="#d4a843"}:{children:React.ReactNode;color?:string}) {
  return <span className="inline-block px-2 py-[2px] rounded-full text-[10px] font-bold tracking-wider uppercase whitespace-nowrap" style={{background:color+"14",color,border:"1px solid "+color+"28",textShadow:"0 0 8px "+color+"20"}}>{children}</span>;
}

function ZPill({zone}:{zone:string}) { const z=ZONES.find(x=>x.id===zone); return z?<Pill color="#2dd4bf">{z.short}</Pill>:null; }
function TPill({tier}:{tier:string|null}) { return tier?<Pill color={tier==="A"?"#d4a843":"#5b7cfd"}>{tier}-Team</Pill>:<Pill color="#4a5570">—</Pill>; }

function Dot({status}:{status:string}) {
  const c:Record<string,string>={active:"#2dd4a8",orientation:"#d4a843",inactive:"#ef4444",benched:"#f0a030"};
  return <span className="relative inline-block w-[9px] h-[9px] rounded-full" style={{background:c[status]||"#555"}}><span className="absolute inset-0 rounded-full animate-ping" style={{background:c[status]||"#555",opacity:0.3}} /></span>;
}

function CarIcon({mobile,size=16,onClick}:{mobile:boolean;size?:number;onClick?:()=>void}) {
  return (
    <span onClick={onClick} title={mobile?"Has vehicle":"Needs ride"} className="inline-flex items-center justify-center rounded-md shrink-0 transition-all" style={{width:size+6,height:size+6,background:mobile?"rgba(45,212,168,0.1)":"rgba(239,68,68,0.07)",border:"1px solid "+(mobile?"rgba(45,212,168,0.25)":"rgba(239,68,68,0.18)"),cursor:onClick?"pointer":"default"}}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 17h14M5 17a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2M5 17l-1 3h2M19 17l1 3h-2" stroke={mobile?"#2dd4a8":"#ef4444"} fill={mobile?"#2dd4a820":"none"} />
        <circle cx="7.5" cy="17" r="1.5" stroke={mobile?"#2dd4a8":"#ef4444"} fill={mobile?"#2dd4a820":"none"} />
        <circle cx="16.5" cy="17" r="1.5" stroke={mobile?"#2dd4a8":"#ef4444"} fill={mobile?"#2dd4a820":"none"} />
        {!mobile&&<line x1="3" y1="3" x2="21" y2="21" stroke="#ef4444" strokeWidth="2.5"/>}
      </svg>
    </span>
  );
}

/* shared input class */
const inp = "w-full bg-[var(--navy)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm outline-none transition-all";
const lbl = "text-[10px] font-semibold text-[var(--text2)] mb-1 block uppercase tracking-wider";

/* Buttons */
function BtnGold({children,onClick,className="",disabled=false}:{children:React.ReactNode;onClick:()=>void;className?:string;disabled?:boolean}) {
  return <button onClick={onClick} disabled={disabled} className={"btn-gold rounded-lg text-[12px] "+className}>{children}</button>;
}
function BtnBlue({children,onClick,className=""}:{children:React.ReactNode;onClick:()=>void;className?:string}) {
  return <button onClick={onClick} className={"btn-blue rounded-lg text-[11px] "+className}>{children}</button>;
}
function BtnGhost({children,onClick,className="",color="var(--text2)"}:{children:React.ReactNode;onClick:()=>void;className?:string;color?:string}) {
  return <button onClick={onClick} className={"px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface2)] text-[11px] font-semibold transition-all hover:border-[var(--border-glow)] "+className} style={{color}}>{children}</button>;
}

/* ═══════════════════════════════════════════════════ */
/*  MAIN APP                                           */
/* ═══════════════════════════════════════════════════ */
export default function Home() {
  const [movers,setMovers]=useState<any[]>([]);
  const [jobs,setJobs]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [tab,setTab]=useState("roster");
  const [search,setSearch]=useState("");
  const [filterTier,setFilterTier]=useState("all");
  const [filterStatus,setFilterStatus]=useState("all");
  const [filterZone,setFilterZone]=useState("all");
  const [sortBy,setSortBy]=useState("name");
  const [expandedCard,setExpandedCard]=useState<number|null>(null);
  const [showAddModal,setShowAddModal]=useState(false);
  const [editingMover,setEditingMover]=useState<any>(null);
  const [confirmDeleteId,setConfirmDeleteId]=useState<number|null>(null);
  const [confirmClearRoster,setConfirmClearRoster]=useState(false);
  const [selectedForJob,setSelectedForJob]=useState<number[]>([]);
  const [jobDetails,setJobDetails]=useState({type:"2-man",date:"",arrivalWindow:"9-10",duration:"3",address:"",zone:"all",crewPay:"",jobRate:"",notes:""});
  const [showAllMovers,setShowAllMovers]=useState(false);
  const [showImportModal,setShowImportModal]=useState(false);
  const [showExportModal,setShowExportModal]=useState(false);
  const [showBulkOrientationModal,setShowBulkOrientationModal]=useState(false);
  const [docs,setDocs]=useState<any[]>(()=>{try{const s=localStorage.getItem("ptn_docs");return s?JSON.parse(s):[];}catch{return[]}});
  const [showAddDocModal,setShowAddDocModal]=useState(false);
  const [showSendDocModal,setShowSendDocModal]=useState<any>(null);
  const [calendarWeekOffset,setCalendarWeekOffset]=useState(0);
  const [toast,setToast]=useState<string|null>(null);
  const [authed,setAuthed]=useState(false);
  const [pin,setPin]=useState("");
  const [authError,setAuthError]=useState("");
  const [bulkText,setBulkText]=useState("");

  const loadData=useCallback(async()=>{try{const[m,j]=await Promise.all([API.getMovers(),API.getJobs()]);setMovers(m);setJobs(j)}catch(e){console.error(e)}setLoading(false)},[]);
  useEffect(()=>{if(authed)loadData()},[authed,loadData]);
  useEffect(()=>{if(toast){const t=setTimeout(()=>setToast(null),3000);return()=>clearTimeout(t)}},[toast]);
  useEffect(()=>{try{localStorage.setItem("ptn_docs",JSON.stringify(docs))}catch{}},[docs]);

  const handleLogin=async()=>{const r=await API.login(pin);if(r.authenticated){setAuthed(true);setAuthError("")}else{setAuthError("Invalid PIN")}};
  const saveMover=async(d:any)=>{if(editingMover){await API.updateMover(editingMover.id,d)}else{await API.createMover(d)}setShowAddModal(false);setEditingMover(null);loadData()};
  const updateMover=async(id:number,u:any)=>{await API.updateMover(id,u);loadData()};
  const deleteMover=async(id:number)=>{await API.deleteMover(id);setConfirmDeleteId(null);setExpandedCard(null);loadData()};
  const clearRoster=async()=>{for(const m of movers){await API.deleteMover(m.id)}setConfirmClearRoster(false);loadData()};
  const bookJob=async()=>{if(!jobDetails.date){alert("Set a date first.");return}await API.createJob({...jobDetails,crewIds:selectedForJob});setSelectedForJob([]);setJobDetails({type:"2-man",date:"",arrivalWindow:"9-10",duration:"3",address:"",zone:"all",crewPay:"",jobRate:"",notes:""});setTab("calendar");loadData()};
  const deleteJob=async(id:number)=>{await API.deleteJob(id);loadData()};

  /* CSV */
  function parseCSV(text:string){const rr:string[][]=[];let cur="",inQ=false,row:string[]=[];for(let i=0;i<text.length;i++){const ch=text[i],nx=text[i+1];if(inQ){if(ch==='"'&&nx==='"'){cur+='"';i++}else if(ch==='"'){inQ=false}else{cur+=ch}}else{if(ch==='"'){inQ=true}else if(ch===','){row.push(cur.trim());cur=""}else if(ch==='\n'||(ch==='\r'&&nx==='\n')){row.push(cur.trim());cur="";if(row.some(c=>c!==""))rr.push(row);row=[];if(ch==='\r')i++}else{cur+=ch}}}row.push(cur.trim());if(row.some(c=>c!==""))rr.push(row);if(rr.length<2)return[];let hi=0;for(let r=0;r<Math.min(rr.length,10);r++){if(rr[r].some(c=>c.toLowerCase()==="name")){hi=r;break}}const hd=rr[hi];return rr.slice(hi+1).filter(r=>r.some(c=>c!=="")).map(r=>{const o:Record<string,string>={};hd.forEach((h,i)=>{o[h]=r[i]||""});return o})}
  function normalizeZone(v:string){if(!v)return"other";const lv=v.toLowerCase();const m=ZONES.find(z=>z.id===lv||z.label.toLowerCase().includes(lv)||z.short.toLowerCase()===lv);return m?m.id:"other"}
  const handleCSVImport=async(file:File)=>{const text=await file.text();const rows=parseCSV(text);if(!rows.length){alert("No data found.");return}const hd=Object.keys(rows[0]);const FK=["name","phone","email","zone","mobile","tier","status","availability","payRate","rating","jobsCompleted","hireDate","specialties","notes"];const mp:Record<string,string>={};FK.forEach((k,i)=>{if(hd[i])mp[k]=hd[i]});let cnt=0;for(const row of rows){const g=(k:string)=>{const col=mp[k];return col&&row[col]!=null?String(row[col]).trim():""};const name=g("name");if(!name)continue;const mv=g("mobile").toLowerCase();await API.createMover({name,phone:g("phone"),email:g("email"),zone:normalizeZone(g("zone")),mobile:mv==="yes"||mv==="true"||mv==="1"||mv==="y",tier:(()=>{const v=g("tier").toUpperCase();return v==="A"||v==="B"?v:null})(),status:(()=>{const v=g("status").toLowerCase();return["active","orientation","inactive","benched"].includes(v)?v:"orientation"})(),orientationStep:1,hireDate:g("hireDate")||new Date().toISOString().split("T")[0],rating:parseFloat(g("rating"))||null,payRate:parseInt(g("payRate"))||25,jobsCompleted:parseInt(g("jobsCompleted"))||0,specialties:g("specialties")?g("specialties").split(/[,;|]/).map((s:string)=>s.trim().toLowerCase()).filter(Boolean):[],availability:(()=>{const v=g("availability").toLowerCase().replace(/[\s-]/g,"");if(v.includes("full"))return"full-time";if(v.includes("part"))return"part-time";if(v.includes("weekend"))return"weekends";if(v.includes("call"))return"on-call";return"full-time"})(),notes:g("notes")});cnt++}setShowImportModal(false);setToast("Imported "+cnt+" movers");loadData()};
  const buildExportCSV=()=>{const h="Name,Phone,Email,Zone,Mobile,Tier,Status,Availability,Pay Rate,Rating,Jobs Completed,Hire Date,Specialties,Notes";const esc=(v:any)=>{const s=String(v==null?"":v);return s.includes(",")||s.includes('"')?'"'+s.replace(/"/g,'""')+'"':s};const rows=movers.map(m=>[esc(m.name),esc(m.phone),esc(m.email||""),esc(getZoneFull(m.zone)),m.mobile?"yes":"no",esc(m.tier||""),esc(m.status),esc(m.availability),m.payRate||25,m.rating!=null?m.rating:"",m.jobsCompleted||0,esc(m.hireDate),esc((m.specialties||[]).join(", ")),esc(m.notes||"")].join(","));return h+"\n"+rows.join("\n")};
  const handleBulkOrientation=async()=>{const lines=bulkText.split("\n").map(l=>l.trim()).filter(Boolean);if(!lines.length){alert("Enter at least one applicant.");return}let cnt=0;for(const line of lines){const p=line.split(/[,\t]/).map(s=>s.trim());if(!p[0])continue;await API.createMover({name:p[0],phone:p[1]||"",email:p[2]||"",zone:p[3]?normalizeZone(p[3]):"other",status:"orientation",orientationStep:1,mobile:false,tier:null,payRate:25,availability:"full-time",hireDate:new Date().toISOString().split("T")[0],specialties:[],notes:""});cnt++}setBulkText("");setShowBulkOrientationModal(false);setToast("Added "+cnt+" applicants");loadData()};

  /* Computed */
  const filtered=useMemo(()=>movers.filter(m=>{const ms=!search||m.name.toLowerCase().includes(search.toLowerCase())||(m.phone||"").includes(search);const mt=filterTier==="all"||(filterTier==="unranked"?!m.tier:m.tier===filterTier);const mst=filterStatus==="all"||m.status===filterStatus;const mz=filterZone==="all"||(REGION_MAP[filterZone]||[filterZone]).includes(m.zone);return ms&&mt&&mst&&mz}).sort((a,b)=>{if(sortBy==="name")return a.name.localeCompare(b.name);if(sortBy==="zone")return(a.zone||"").localeCompare(b.zone||"");if(sortBy==="rating")return(b.rating||0)-(a.rating||0);if(sortBy==="jobs")return(b.jobsCompleted||0)-(a.jobsCompleted||0);if(sortBy==="tier"){const o:Record<string,number>={A:0,B:1};return(o[a.tier]??2)-(o[b.tier]??2)}return 0}),[movers,search,filterTier,filterStatus,filterZone,sortBy]);
  const activeMovers=useMemo(()=>movers.filter(m=>m.status==="active"),[movers]);
  const orientationMovers=useMemo(()=>movers.filter(m=>m.status==="orientation"),[movers]);
  const aTeam=useMemo(()=>activeMovers.filter(m=>m.tier==="A"),[activeMovers]);
  const bTeam=useMemo(()=>activeMovers.filter(m=>m.tier==="B"),[activeMovers]);
  const assembleMovers=useMemo(()=>{let list=[...activeMovers];if(jobDetails.zone&&jobDetails.zone!=="all"&&!showAllMovers){const jr=getRegionForZone(jobDetails.zone);list=list.filter(m=>getRegionForZone(m.zone)===jr)}if(jobDetails.zone&&jobDetails.zone!=="all"){list.sort((a,b)=>{const ae=a.zone===jobDetails.zone?0:1;const be=b.zone===jobDetails.zone?0:1;return ae!==be?ae-be:a.name.localeCompare(b.name)})}return list},[activeMovers,jobDetails.zone,showAllMovers]);
  const regionLabels:Record<string,string>={all:"All",itp:"ITP",north:"North","nw-west":"NW/West",east:"East",south:"South",other:"Other"};
  const TABS=["roster","orientation","teams","assemble","calendar","docs"];
  const needed=crewNeeded(jobDetails.type);const selected=selectedForJob.length;const crewReady=selected>=needed;

  /* ── AUTH ── */
  if(!authed) return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{background:"radial-gradient(ellipse at 50% 30%, #0f1a2e 0%, #050a14 70%)"}}>
      <div className="glass-card rounded-2xl p-8 w-full max-w-[340px] text-center animate-slide-in">
        <div className="w-[72px] h-[72px] rounded-2xl mx-auto mb-5 flex items-center justify-center text-2xl font-extrabold shadow-glow" style={{background:"linear-gradient(135deg, #d4a843, #a07c2e)",color:"#050a14"}}>PTN</div>
        <h1 className="text-xl font-bold gold-text mb-1">Crew Operations</h1>
        <p className="text-[var(--text2)] text-sm mb-6">Enter PIN to unlock</p>
        <input type="password" value={pin} onChange={e=>setPin(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleLogin()} placeholder="• • • •" className={"font-mono text-center text-2xl tracking-[0.6em] mb-4 "+inp} maxLength={6} />
        {authError&&<p className="text-[var(--red)] text-sm mb-3 animate-fade-up">{authError}</p>}
        <BtnGold onClick={handleLogin} className="w-full py-3">Unlock</BtnGold>
      </div>
    </div>
  );

  if(loading) return <div className="min-h-screen flex items-center justify-center" style={{background:"radial-gradient(ellipse at 50% 30%, #0f1a2e 0%, #050a14 70%)"}}><div className="gold-text font-bold text-lg animate-pulse">Loading PTN Crew Ops…</div></div>;

  /* ── MAIN RENDER ── */
  return (
    <div className="min-h-screen pb-12">
      {toast&&<div className="toast fixed top-4 left-1/2 -translate-x-1/2 z-[2000] bg-[var(--green)] text-[var(--navy)] px-6 py-2.5 rounded-xl font-bold text-sm">{toast}</div>}

      {/* ▸ HEADER */}
      <header className="sticky top-0 z-50 border-b border-[var(--border)]" style={{background:"linear-gradient(180deg, rgba(10,18,32,0.95), rgba(5,10,20,0.9))",backdropFilter:"blur(20px)"}}>
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-sm shadow-glow" style={{background:"linear-gradient(135deg,#d4a843,#a07c2e)",color:"#050a14"}}>PTN</div>
              <div>
                <h1 className="text-[15px] font-bold gold-text tracking-tight">Movers Database</h1>
                <p className="text-[10px] text-[var(--muted)] tracking-wide uppercase">Protect The Nest • Crew Ops</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[var(--text2)]">
              <span><strong className="text-[var(--green)] text-[15px] stat-glow-green font-mono">{activeMovers.length}</strong> active</span>
              <span><strong className="text-[var(--gold)] text-[15px] stat-glow-gold font-mono">{orientationMovers.length}</strong> pipeline</span>
              <button onClick={()=>{setAuthed(false);setPin("")}} className="ml-1 w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--surface2)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--red)] hover:border-[var(--red)]/30 transition-all text-sm" title="Lock">🔒</button>
            </div>
          </div>
          <div className="flex gap-[3px] rounded-xl p-[3px]" style={{background:"var(--surface)"}}>
            {TABS.map(t=><button key={t} onClick={()=>setTab(t)} className={"flex-1 py-[7px] rounded-[10px] text-[10px] font-semibold uppercase tracking-wider transition-all "+(tab===t?"btn-gold":"text-[var(--muted)] hover:text-[var(--text2)]")}>{t==="assemble"?"⚡ Assemble":t==="teams"?"A/B Teams":t==="calendar"?"📅 Calendar":t==="docs"?"📁 Docs":t}</button>)}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-5">

        {/* ═══════════ ROSTER ═══════════ */}
        {tab==="roster"&&<div className="animate-fade-up">
          {/* Filters */}
          <div className="flex gap-1.5 flex-wrap mb-2">
            <input placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)} className={inp+" flex-1 min-w-[140px]"} />
            <select value={filterZone} onChange={e=>setFilterZone(e.target.value)} className={inp+" w-[120px]"}><option value="all">All Zones</option><option value="itp">ITP</option><option value="north">North</option><option value="nw-west">NW/West</option><option value="east">East</option><option value="south">South</option><option value="other">Other</option></select>
            <select value={filterTier} onChange={e=>setFilterTier(e.target.value)} className={inp+" w-[80px]"}><option value="all">Tier</option><option value="A">A</option><option value="B">B</option><option value="unranked">—</option></select>
            <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} className={inp+" w-[100px]"}><option value="all">Status</option><option value="active">Active</option><option value="orientation">Orient.</option><option value="inactive">Off</option><option value="benched">Bench</option></select>
          </div>
          {/* Sort + actions */}
          <div className="flex justify-between items-center flex-wrap gap-2 mb-3">
            <div className="flex gap-1 items-center">{["name","zone","tier","rating","jobs"].map(s=><button key={s} onClick={()=>setSortBy(s)} className={"px-2 py-[5px] rounded-md text-[10px] uppercase tracking-wider font-semibold transition-all "+(sortBy===s?"btn-gold":"border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text2)]")}>{s}</button>)}</div>
            <div className="flex gap-1.5 flex-wrap">
              {confirmClearRoster?<div className="flex gap-1.5 items-center"><span className="text-[11px] text-[var(--red)] font-semibold">Delete all?</span><button onClick={clearRoster} className="px-3 py-1.5 rounded-lg bg-[var(--red)] text-white font-bold text-[11px]">Yes</button><BtnGhost onClick={()=>setConfirmClearRoster(false)}>No</BtnGhost></div>:<BtnGhost onClick={()=>setConfirmClearRoster(true)} color="var(--red)">🗑</BtnGhost>}
              <BtnGhost onClick={()=>setShowExportModal(true)} color="var(--gold)">📤 Export</BtnGhost>
              <BtnGhost onClick={()=>setShowImportModal(true)} color="var(--teal)">📥 Import</BtnGhost>
              <BtnGold onClick={()=>{setEditingMover(null);setShowAddModal(true)}} className="px-3 py-1.5">+ Add</BtnGold>
            </div>
          </div>
          <p className="text-[10px] text-[var(--muted)] mb-2 uppercase tracking-wider">{filtered.length} mover{filtered.length!==1?"s":""}{filterZone!=="all"?" • "+regionLabels[filterZone]:""}</p>
          {/* Cards */}
          {filtered.length===0&&<div className="glass-card rounded-xl p-12 text-center text-[var(--muted)]">No movers match</div>}
          {filtered.map((m,i)=>(
            <div key={m.id} onClick={()=>setExpandedCard(expandedCard===m.id?null:m.id)} className={"glass-card rounded-xl px-4 py-3 mb-[6px] cursor-pointer animate-fade-up "+(m.tier==="A"?"tier-a":m.tier==="B"?"tier-b":"tier-none")} style={{animationDelay:i*20+"ms"}}>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <Dot status={m.status}/>
                  <div>
                    <div className="font-bold text-[13px] flex items-center gap-1.5">{m.name} <CarIcon mobile={m.mobile} size={13}/></div>
                    <div className="text-[10px] text-[var(--text2)] mt-[2px] flex items-center gap-1.5 font-mono">{m.phone} <ZPill zone={m.zone}/></div>
                  </div>
                </div>
                <div className="flex items-center gap-2"><TPill tier={m.tier}/><Stars r={m.rating}/></div>
              </div>
              {(m.specialties?.length>0||m.notes)&&<div className="mt-2 pt-2 border-t border-[var(--border)]">{m.specialties?.length>0&&<div className="flex gap-1 flex-wrap mb-1">{m.specialties.map((s:string)=><Pill key={s} color="#5b7cfd">{s}</Pill>)}</div>}{m.notes&&<p className="text-[10px] text-[var(--text2)] italic opacity-80">{m.notes}</p>}</div>}
              {expandedCard===m.id&&<div className="mt-3 pt-3 border-t border-[var(--border)] animate-fade-up">
                <div className="grid grid-cols-3 gap-x-4 gap-y-2 text-[11px] mb-3">
                  <div><span className="text-[var(--muted)]">Pay </span><span className="text-[var(--green)] font-bold font-mono">${m.payRate||25}/hr</span></div>
                  <div><span className="text-[var(--muted)]">Jobs </span><span className="font-mono">{m.jobsCompleted}</span></div>
                  <div><span className="text-[var(--muted)]">Hired </span><span className="font-mono">{m.hireDate}</span></div>
                  <div><span className="text-[var(--muted)]">Email </span><span className="text-[var(--text2)]">{m.email||"—"}</span></div>
                  <div><span className="text-[var(--muted)]">Avail </span><span className="capitalize">{m.availability}</span></div>
                  <div><span className="text-[var(--muted)]">Zone </span><span className="text-[var(--teal)]">{getZoneFull(m.zone)}</span></div>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  <BtnGhost onClick={e=>{(e as any).stopPropagation();setEditingMover(m);setShowAddModal(true)}}>Edit</BtnGhost>
                  <BtnGhost onClick={e=>{(e as any).stopPropagation();updateMover(m.id,{mobile:!m.mobile})}} color={m.mobile?"var(--green)":"var(--red)"}>{m.mobile?"🚗 Mobile":"🚗 No Car"}</BtnGhost>
                  <BtnGhost onClick={e=>{(e as any).stopPropagation();updateMover(m.id,{tier:m.tier==="A"?"B":"A"})}} color="var(--gold)">→ {m.tier==="A"?"B":"A"}</BtnGhost>
                  <BtnGhost onClick={e=>{(e as any).stopPropagation();updateMover(m.id,{status:m.status==="active"?"benched":"active"})}} color="var(--orange)">{m.status==="active"?"Bench":"Activate"}</BtnGhost>
                  {confirmDeleteId===m.id?<><button onClick={e=>{e.stopPropagation();deleteMover(m.id)}} className="px-3 py-1.5 rounded-lg bg-[var(--red)] text-white text-[11px] font-bold">Yes</button><BtnGhost onClick={e=>{(e as any).stopPropagation();setConfirmDeleteId(null)}}>No</BtnGhost></>:<BtnGhost onClick={e=>{(e as any).stopPropagation();setConfirmDeleteId(m.id)}} color="var(--red)">Remove</BtnGhost>}
                </div>
              </div>}
            </div>
          ))}
        </div>}

        {/* ═══════════ ORIENTATION ═══════════ */}
        {tab==="orientation"&&<div className="animate-fade-up">
          <div className="flex justify-between items-center mb-4"><h2 className="text-[15px] font-bold gold-text">Orientation Pipeline</h2><div className="flex gap-1.5"><BtnGhost onClick={()=>setShowBulkOrientationModal(true)} color="var(--teal)">📥 Bulk</BtnGhost><BtnGold onClick={()=>{setEditingMover(null);setShowAddModal(true)}} className="px-3 py-1.5">+ Recruit</BtnGold></div></div>
          <div className="grid grid-cols-5 gap-1.5 sm-grid-3">{ORIENTATION_STEPS.map(step=>{const inS=movers.filter(m=>m.status==="orientation"&&m.orientationStep===step.step);return(
            <div key={step.step} className={"glass-card rounded-xl p-2.5 "+(step.step===5?"step-cleared":"step-pending")}>
              <div className="flex justify-between items-center mb-2"><div><div className="text-[9px] text-[var(--muted)] font-bold uppercase tracking-widest">Step {step.step}</div><div className="text-[11px] font-bold mt-[2px]">{step.label}</div></div><span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold font-mono" style={{background:inS.length?"var(--gold)":"var(--surface3)",color:inS.length?"var(--navy)":"var(--muted)"}}>{inS.length}</span></div>
              <div className="text-[8px] text-[var(--muted)] mb-2 leading-relaxed">{step.desc}</div>
              {inS.map(m=><div key={m.id} className="bg-[var(--surface2)] border border-[var(--border)] rounded-lg p-2 mb-1.5">
                <div className="font-semibold text-[11px] flex items-center gap-1">{m.name} <CarIcon mobile={m.mobile} size={10}/></div>
                <div className="text-[9px] text-[var(--text2)] mt-[2px] font-mono">{m.phone}<span className="text-[var(--teal)]"> • {getZoneShort(m.zone)}</span></div>
                <div className="flex gap-1 mt-1.5">{step.step>1&&<BtnGhost onClick={()=>updateMover(m.id,{orientationStep:m.orientationStep-1})} className="!px-1.5 !py-[2px] !text-[9px] !rounded-md">←</BtnGhost>}{step.step<5?<button onClick={()=>updateMover(m.id,{orientationStep:m.orientationStep+1})} className="btn-gold px-1.5 py-[2px] rounded-md text-[9px]">Next →</button>:<button onClick={()=>updateMover(m.id,{status:"active",tier:"B",orientationStep:5})} className="px-1.5 py-[2px] rounded-md bg-[var(--green)] text-[var(--navy)] text-[9px] font-bold">✓ Deploy</button>}</div>
              </div>)}
              {inS.length===0&&<div className="text-[10px] text-[var(--muted)] text-center py-3 opacity-40">—</div>}
            </div>)})}</div>
        </div>}

        {/* ═══════════ TEAMS ═══════════ */}
        {tab==="teams"&&<div className="animate-fade-up">
          <h2 className="text-[15px] font-bold gold-text mb-4">Team Tiers</h2>
          <div className="grid grid-cols-2 gap-3">{[{team:aTeam,t:"A",c:"#d4a843",label:"A-Team",sub:"Premium • top performers",crit:"4.5+ rating, 50+ jobs, reliable",other:"B"},{team:bTeam,t:"B",c:"#5b7cfd",label:"B-Team",sub:"Standard • developing",crit:"Path to A: 50 jobs, 4.5+, no no-shows",other:"A"}].map(cfg=><div key={cfg.t} className="glass-card rounded-2xl p-4" style={{borderColor:cfg.c+"30"}}>
            <div className="flex items-center gap-2.5 mb-3"><div className="w-10 h-10 rounded-xl flex items-center justify-center text-base font-extrabold" style={{background:cfg.c,color:cfg.t==="A"?"#050a14":"#fff",boxShadow:"0 0 20px "+cfg.c+"30"}}>{cfg.t}</div><div><div className="font-bold text-sm">{cfg.label}</div><div className="text-[10px] uppercase tracking-wider" style={{color:cfg.c}}>{cfg.sub}</div></div></div>
            <div className="text-[9px] text-[var(--muted)] mb-3 px-2 py-1.5 bg-[var(--surface2)] rounded-md">{cfg.crit}</div>
            {cfg.team.map(m=><div key={m.id} className="flex justify-between items-center py-2.5 border-b border-[var(--border)]"><div><div className="font-semibold text-[13px] flex items-center gap-1.5">{m.name} <CarIcon mobile={m.mobile} size={12}/></div><div className="text-[10px] text-[var(--text2)] mt-[2px] flex items-center gap-1 font-mono">{m.jobsCompleted} jobs <ZPill zone={m.zone}/></div></div><div className="flex items-center gap-1.5"><Stars r={m.rating}/><BtnGhost onClick={()=>updateMover(m.id,{tier:cfg.other})} className="!px-2 !py-[3px] !text-[9px]">{cfg.t==="A"?"↓":"↑"} {cfg.other}</BtnGhost></div></div>)}
            {cfg.team.length===0&&<div className="text-center py-6 text-[var(--muted)] text-[11px]">No members</div>}
          </div>)}</div>
        </div>}

        {/* ═══════════ ASSEMBLE ═══════════ */}
        {tab==="assemble"&&<div className="animate-fade-up">
          <h2 className="text-[15px] font-bold gold-text mb-1">Assemble Crew</h2>
          <p className="text-[11px] text-[var(--muted)] mb-4">Select zone → pick movers → book job</p>
          <div className="glass-card rounded-xl p-4 mb-4">
            <div className="text-[10px] font-bold text-[var(--gold)] mb-2 uppercase tracking-widest">Job Details</div>
            <div className="grid grid-cols-2 gap-2">
              <select value={jobDetails.type} onChange={e=>setJobDetails(p=>({...p,type:e.target.value}))} className={inp}>{JOB_TYPES.map(j=><option key={j.value} value={j.value}>{j.label}</option>)}</select>
              <select value={jobDetails.zone} onChange={e=>{setJobDetails(p=>({...p,zone:e.target.value}));setShowAllMovers(false)}} className={inp} style={{borderColor:jobDetails.zone!=="all"?"var(--teal)":"var(--border)"}}><option value="all">All Zones</option><ZoneOptions withPin/></select>
              <input type="date" value={jobDetails.date} onChange={e=>setJobDetails(p=>({...p,date:e.target.value}))} className={inp}/>
              <select value={jobDetails.arrivalWindow} onChange={e=>setJobDetails(p=>({...p,arrivalWindow:e.target.value}))} className={inp}>{ARRIVAL_WINDOWS.map(w=><option key={w.value} value={w.value}>{w.label}</option>)}</select>
            </div>
            <div className="grid grid-cols-4 gap-2 mt-2">
              <select value={jobDetails.duration} onChange={e=>setJobDetails(p=>({...p,duration:e.target.value}))} className={inp}>{DURATIONS.map(d=><option key={d.value} value={d.value}>{d.label}</option>)}</select>
              <input placeholder="Rate $/hr" value={jobDetails.jobRate} onChange={e=>setJobDetails(p=>({...p,jobRate:e.target.value}))} className={inp+" font-mono"} type="number"/>
              <input placeholder="Crew $/ea" value={jobDetails.crewPay} onChange={e=>setJobDetails(p=>({...p,crewPay:e.target.value}))} className={inp+" font-mono"} type="number"/>
              <input placeholder="Address" value={jobDetails.address} onChange={e=>setJobDetails(p=>({...p,address:e.target.value}))} className={inp}/>
            </div>
            <textarea placeholder="Notes..." value={jobDetails.notes} onChange={e=>setJobDetails(p=>({...p,notes:e.target.value}))} className={inp+" mt-2 min-h-[44px]"}/>
          </div>
          {/* Crew indicator */}
          <div className="glass-card rounded-xl px-4 py-2.5 mb-3 flex justify-between items-center" style={{borderColor:crewReady?"rgba(45,212,168,0.25)":"rgba(212,168,67,0.2)",boxShadow:crewReady?"0 0 20px rgba(45,212,168,0.08)":"0 0 20px rgba(212,168,67,0.05)"}}>
            <span className="text-[12px] font-bold font-mono" style={{color:crewReady?"var(--green)":"var(--gold)"}}>{selected}/{needed} {crewReady?"✓ Ready":"needed"}</span>
            {crewReady&&<BtnGold onClick={bookJob} className="px-4 py-1.5">📅 Book Job</BtnGold>}
          </div>
          {jobDetails.zone&&jobDetails.zone!=="all"&&<div className="flex justify-between items-center mb-2"><span className="text-[10px] text-[var(--muted)] font-mono">{assembleMovers.length} nearby</span><BtnGhost onClick={()=>setShowAllMovers(!showAllMovers)}>{showAllMovers?"Nearby Only":"Show All"}</BtnGhost></div>}
          {/* Mover list */}
          <div className="flex flex-col gap-[5px]">{assembleMovers.map(m=>{const sel=selectedForJob.includes(m.id);const near=jobDetails.zone!=="all"&&m.zone===jobDetails.zone;return(
            <div key={m.id} onClick={()=>setSelectedForJob(p=>p.includes(m.id)?p.filter(x=>x!==m.id):[...p,m.id])} className="glass-card rounded-xl px-3.5 py-3 cursor-pointer" style={{borderColor:sel?"var(--gold)":near?"rgba(45,212,191,0.25)":"var(--border)",borderWidth:sel?2:1,boxShadow:sel?"0 0 16px var(--gold-glow)":"none"}}>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-md flex items-center justify-center transition-all" style={{border:sel?"2px solid var(--gold)":"2px solid var(--border)",background:sel?"var(--gold)":"transparent"}}>{sel&&<span className="text-[var(--navy)] font-extrabold text-[11px]">✓</span>}</div>
                  <div>
                    <div className="font-semibold text-[12px] flex items-center gap-1.5">{m.name} <CarIcon mobile={m.mobile} size={12}/>{near&&<span className="text-[8px] text-[var(--teal)] font-bold uppercase tracking-wider">📍</span>}</div>
                    <div className="text-[10px] text-[var(--text2)] flex items-center gap-1 font-mono">{m.phone} <ZPill zone={m.zone}/></div>
                  </div>
                </div>
                <TPill tier={m.tier}/>
              </div>
            </div>)})}</div>
        </div>}

        {/* ═══════════ CALENDAR ═══════════ */}
        {tab==="calendar"&&<CalendarView jobs={jobs} movers={movers} weekOffset={calendarWeekOffset} setWeekOffset={setCalendarWeekOffset} deleteJob={deleteJob} updateJob={async(id:number,data:any)=>{await API.updateJob(id,data);loadData()}}/>}

        {/* ═══════════ DOCS ═══════════ */}
        {tab==="docs"&&<div className="animate-fade-up">
          <div className="flex justify-between items-center mb-4"><h2 className="text-[15px] font-bold gold-text">Knowledge Base</h2><BtnGold onClick={()=>setShowAddDocModal(true)} className="px-3 py-1.5">+ Add Doc</BtnGold></div>
          {docs.length===0&&<div className="glass-card rounded-xl p-10 text-center"><div className="text-3xl mb-2">📁</div><div className="text-sm text-[var(--muted)]">No documents yet</div></div>}
          {["Onboarding","Policies","Training","Other"].map(cat=>{const cd=docs.filter((d:any)=>d.category===cat);if(!cd.length)return null;return<div key={cat} className="mb-4"><div className="text-[10px] font-bold text-[var(--muted)] uppercase tracking-widest mb-2">{cat}</div>{cd.map((doc:any)=><div key={doc.id} className="glass-card rounded-xl px-4 py-3 mb-[6px]">
            <div className="flex justify-between items-center"><div><div className="font-bold text-[13px]">{doc.title}</div>{doc.description&&<div className="text-[10px] text-[var(--text2)] mt-[2px]">{doc.description}</div>}</div><div className="flex gap-1.5 shrink-0"><BtnBlue onClick={()=>setShowSendDocModal(doc)} className="px-2.5 py-1.5">📨 Send</BtnBlue><BtnGhost onClick={()=>{if(doc.content){navigator.clipboard.writeText(doc.content).catch(()=>{});setToast("Copied")}}}>📋</BtnGhost><BtnGhost onClick={()=>setDocs(p=>p.filter((d:any)=>d.id!==doc.id))} color="var(--red)">✕</BtnGhost></div></div>
            {doc.content&&<div className="mt-2 pt-2 border-t border-[var(--border)] text-[10px] text-[var(--text2)] whitespace-pre-wrap max-h-[80px] overflow-hidden opacity-70 font-mono">{doc.content.slice(0,250)}{doc.content.length>250?"…":""}</div>}
            {doc.link&&<a href={doc.link} target="_blank" rel="noopener" className="text-[10px] text-[var(--teal)] mt-1 block font-mono">🔗 {doc.link.slice(0,50)}</a>}
          </div>)}</div>})}
        </div>}
      </main>

      {/* ═══════════ MODALS ═══════════ */}
      {showAddModal&&<Modal onClose={()=>setShowAddModal(false)}><h3 className="text-[15px] font-bold gold-text mb-4">{editingMover?"Edit Mover":"Add New Mover"}</h3><MoverForm initial={editingMover} onSave={saveMover} onCancel={()=>{setShowAddModal(false);setEditingMover(null)}}/></Modal>}

      {showImportModal&&<Modal onClose={()=>setShowImportModal(false)}>
        <h3 className="text-[15px] font-bold gold-text mb-4">Import CSV</h3>
        <label className="block glass-card rounded-xl p-8 text-center cursor-pointer"><div className="text-3xl mb-2">📄</div><div className="text-sm font-semibold">Select .csv file</div><div className="text-[10px] text-[var(--muted)] mt-1">Save Excel as CSV first</div><input type="file" accept=".csv,.txt" onChange={e=>{const f=e.target.files?.[0];if(f)handleCSVImport(f)}} className="block mt-3 text-[11px] text-[var(--text2)] w-full font-mono"/></label>
        <div className="mt-3 p-3 bg-[var(--surface2)] rounded-lg text-[10px] text-[var(--text2)] leading-relaxed"><strong className="text-[var(--gold)]">Columns:</strong> Name, Phone, Email, Zone, Mobile, Tier, Status, Availability, Pay Rate, Rating, Jobs, Hire Date, Specialties, Notes</div>
      </Modal>}

      {showExportModal&&<Modal onClose={()=>setShowExportModal(false)}>
        <h3 className="text-[15px] font-bold gold-text mb-3">Export Roster ({movers.length})</h3>
        <textarea readOnly value={buildExportCSV()} onClick={e=>{(e.target as HTMLTextAreaElement).select();navigator.clipboard.writeText(buildExportCSV()).catch(()=>{})}} className="w-full h-56 font-mono text-[10px] bg-[var(--navy)] border border-[var(--border)] text-[var(--text)] p-3 rounded-lg resize-y"/>
        <div className="flex gap-2 mt-3"><BtnGold onClick={()=>{navigator.clipboard.writeText(buildExportCSV()).then(()=>{setShowExportModal(false);setToast("Copied")}).catch(()=>{})}} className="flex-1 py-2.5">📋 Copy</BtnGold><BtnGhost onClick={()=>setShowExportModal(false)}>Close</BtnGhost></div>
      </Modal>}

      {showBulkOrientationModal&&<Modal onClose={()=>setShowBulkOrientationModal(false)}>
        <h3 className="text-[15px] font-bold gold-text mb-2">Bulk Add Applicants</h3>
        <p className="text-[11px] text-[var(--text2)] mb-3">One per line: <span className="text-[var(--gold)] font-mono">Name, Phone, Email, Zone</span></p>
        <textarea value={bulkText} onChange={e=>setBulkText(e.target.value)} placeholder={"Marcus Johnson, 404-555-0101, m@email.com, Buckhead\nJane Doe, 770-555-0202"} className={"font-mono min-h-[180px] "+inp}/>
        <div className="flex justify-between items-center mt-3"><span className="text-[10px] text-[var(--muted)] font-mono">{bulkText.split("\n").filter(l=>l.trim()).length} applicants</span><div className="flex gap-2"><BtnGhost onClick={()=>setShowBulkOrientationModal(false)}>Cancel</BtnGhost><BtnGold onClick={handleBulkOrientation} className="px-4 py-2">Add All → Step 1</BtnGold></div></div>
      </Modal>}

      {showAddDocModal&&<Modal onClose={()=>setShowAddDocModal(false)}><AddDocForm onAdd={(doc:any)=>{setDocs(p=>[...p,{...doc,id:Date.now()}]);setShowAddDocModal(false);setToast("Document added")}} onCancel={()=>setShowAddDocModal(false)}/></Modal>}

      {showSendDocModal&&<Modal onClose={()=>setShowSendDocModal(null)}><SendDocForm doc={showSendDocModal} movers={movers.filter(m=>m.status==="active"||m.status==="orientation")} onClose={()=>setShowSendDocModal(null)} onSend={(ids:number[],doc:any)=>{const recipients=ids.map(id=>movers.find((m:any)=>m.id===id)).filter(Boolean);const emails=recipients.map((m:any)=>m.email).filter(Boolean);const names=recipients.map((m:any)=>m.name).join(", ");const text="TO: "+names+(emails.length?"\nEmails: "+emails.join(", "):"")+"\n\nDOCUMENT: "+doc.title+"\n\n"+doc.content+(doc.link?"\n\nLink: "+doc.link:"");navigator.clipboard.writeText(text).catch(()=>{});setShowSendDocModal(null);setToast("Copied for "+recipients.length+" movers")}}/></Modal>}
    </div>
  );
}

/* ═══════════════════════════════════════════════════ */
/*  SHARED MODAL WRAPPER                               */
/* ═══════════════════════════════════════════════════ */
function Modal({children,onClose}:{children:React.ReactNode;onClose:()=>void}) {
  return <div className="fixed inset-0 z-[1000] modal-backdrop flex items-center justify-center p-4" onClick={onClose}><div onClick={e=>e.stopPropagation()} className="glass-card rounded-2xl p-6 w-full max-w-md max-h-[85vh] overflow-auto animate-slide-in" style={{boxShadow:"0 0 60px rgba(0,0,0,0.5), 0 0 0 1px var(--border)"}}>{children}</div></div>;
}

/* ═══════════════════════════════════════════════════ */
/*  MOVER FORM                                         */
/* ═══════════════════════════════════════════════════ */
function MoverForm({initial,onSave,onCancel}:{initial:any;onSave:(d:any)=>void;onCancel:()=>void}) {
  const [f,sF]=useState({name:initial?.name||"",phone:initial?.phone||"",email:initial?.email||"",tier:initial?.tier||"",status:initial?.status||"orientation",orientationStep:initial?.orientationStep||1,hireDate:initial?.hireDate||new Date().toISOString().split("T")[0],rating:initial?.rating||"",jobsCompleted:initial?.jobsCompleted||0,payRate:initial?.payRate||25,specialties:initial?.specialties||[],availability:initial?.availability||"full-time",zone:initial?.zone||"other",mobile:initial?.mobile||false,notes:initial?.notes||""});
  const u=(k:string,v:any)=>sF(p=>({...p,[k]:v}));
  return <div>
    <label className={lbl}>Name *</label><input className={inp+" mb-2"} value={f.name} onChange={e=>u("name",e.target.value)} placeholder="First Last"/>
    <div className="grid grid-cols-2 gap-2"><div><label className={lbl}>Phone</label><input className={inp+" mb-2"} value={f.phone} onChange={e=>u("phone",e.target.value)} placeholder="404-XXX-XXXX"/></div><div><label className={lbl}>Email</label><input className={inp+" mb-2"} type="email" value={f.email} onChange={e=>u("email",e.target.value)} placeholder="email@example.com"/></div></div>
    <label className={lbl}>Zone</label><select className={inp+" mb-2"} value={f.zone} onChange={e=>u("zone",e.target.value)}><ZoneOptions/></select>
    <label className={lbl}>Vehicle</label><button type="button" onClick={()=>u("mobile",!f.mobile)} className={"w-full mb-2 px-3 py-2.5 rounded-lg border flex items-center gap-2 text-sm font-semibold transition-all"} style={{borderColor:f.mobile?"rgba(45,212,168,0.3)":"var(--border)",background:f.mobile?"rgba(45,212,168,0.08)":"var(--surface)",color:f.mobile?"var(--green)":"var(--muted)"}}><CarIcon mobile={f.mobile} size={15}/>{f.mobile?"Has vehicle":"No vehicle"}</button>
    <div className="grid grid-cols-2 gap-2"><div><label className={lbl}>Status</label><select className={inp+" mb-2"} value={f.status} onChange={e=>u("status",e.target.value)}><option value="orientation">Orientation</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="benched">Benched</option></select></div><div><label className={lbl}>Tier</label><select className={inp+" mb-2"} value={f.tier} onChange={e=>u("tier",e.target.value)}><option value="">Unranked</option><option value="A">A-Team</option><option value="B">B-Team</option></select></div></div>
    <div className="grid grid-cols-4 gap-2"><div><label className={lbl}>Hired</label><input type="date" className={inp+" mb-2"} value={f.hireDate} onChange={e=>u("hireDate",e.target.value)}/></div><div><label className={lbl}>$/hr</label><input type="number" className={inp+" mb-2 font-mono"} value={f.payRate} onChange={e=>u("payRate",e.target.value)}/></div><div><label className={lbl}>Rating</label><input type="number" step="0.1" min="0" max="5" className={inp+" mb-2 font-mono"} value={f.rating} onChange={e=>u("rating",e.target.value)} placeholder="0-5"/></div><div><label className={lbl}>Jobs</label><input type="number" className={inp+" mb-2 font-mono"} value={f.jobsCompleted} onChange={e=>u("jobsCompleted",e.target.value)}/></div></div>
    {f.status==="orientation"&&<div><label className={lbl}>Step</label><select className={inp+" mb-2"} value={f.orientationStep} onChange={e=>u("orientationStep",parseInt(e.target.value))}>{ORIENTATION_STEPS.map(s=><option key={s.step} value={s.step}>{s.step}. {s.label}</option>)}</select></div>}
    <label className={lbl}>Availability</label><select className={inp+" mb-2"} value={f.availability} onChange={e=>u("availability",e.target.value)}><option value="full-time">Full-Time</option><option value="part-time">Part-Time</option><option value="weekends">Weekends</option><option value="on-call">On-Call</option></select>
    <label className={lbl}>Specialties</label><div className="flex gap-1 flex-wrap mb-2">{SPECIALTIES.map(s=>{const sel=f.specialties.includes(s);return<button key={s} onClick={()=>u("specialties",sel?f.specialties.filter((x:string)=>x!==s):[...f.specialties,s])} className={"px-2 py-[3px] rounded-full text-[10px] font-semibold transition-all "+(sel?"bg-[var(--blue)] text-white":"border border-[var(--border)] text-[var(--muted)]")}>{s}</button>})}</div>
    <label className={lbl}>Notes</label><textarea className={inp+" mb-2 min-h-[44px]"} value={f.notes} onChange={e=>u("notes",e.target.value)}/>
    <div className="flex gap-2 mt-1"><BtnGold onClick={()=>{if(!f.name.trim()){alert("Name required");return}onSave({...f,rating:f.rating?parseFloat(String(f.rating)):null,jobsCompleted:parseInt(String(f.jobsCompleted))||0,payRate:parseInt(String(f.payRate))||25,tier:f.tier||null})}} className="flex-1 py-2.5">{initial?"Save":"Add Mover"}</BtnGold><BtnGhost onClick={onCancel} className="px-5">Cancel</BtnGhost></div>
  </div>;
}

/* ═══════════════════════════════════════════════════ */
/*  CALENDAR VIEW                                      */
/* ═══════════════════════════════════════════════════ */
function CalendarView({jobs,movers,weekOffset,setWeekOffset,deleteJob,updateJob}:any) {
  const today=new Date();const sw=new Date(today);sw.setDate(today.getDate()-today.getDay()+(weekOffset*7));
  const wd=Array.from({length:7},(_,i)=>{const d=new Date(sw);d.setDate(sw.getDate()+i);return d});
  const fmt=(d:Date)=>d.toISOString().split("T")[0];
  const dn=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],mn=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const wl=mn[wd[0].getMonth()]+" "+wd[0].getDate()+" – "+mn[wd[6].getMonth()]+" "+wd[6].getDate()+", "+wd[6].getFullYear();
  const [eid,sEid]=useState<number|null>(null);const [ef,sEf]=useState<any>({});const [cd,sCd]=useState<number|null>(null);
  const upcoming=jobs.filter((j:any)=>j.date>=fmt(today)).sort((a:any,b:any)=>a.date.localeCompare(b.date));
  const am=movers.filter((m:any)=>m.status==="active");

  return <div className="animate-fade-up">
    <div className="flex justify-between items-center mb-4"><h2 className="text-[15px] font-bold gold-text">Job Calendar</h2><div className="flex gap-1.5 items-center"><BtnGhost onClick={()=>setWeekOffset(weekOffset-1)} className="!px-2.5">‹</BtnGhost><span className="text-[11px] font-semibold min-w-[170px] text-center font-mono">{wl}</span><BtnGhost onClick={()=>setWeekOffset(weekOffset+1)} className="!px-2.5">›</BtnGhost>{weekOffset!==0&&<BtnGold onClick={()=>setWeekOffset(0)} className="px-2.5 py-1">Today</BtnGold>}</div></div>

    <div className="grid grid-cols-7 gap-1.5 sm-grid-4">{wd.map((day,di)=>{const ds=fmt(day);const it=fmt(today)===ds;const dj=jobs.filter((j:any)=>j.date===ds);return(
      <div key={di} className="glass-card rounded-xl p-2 min-h-[110px]" style={{borderColor:it?"rgba(212,168,67,0.3)":"var(--border)",boxShadow:it?"0 0 16px var(--gold-glow)":"none"}}>
        <div className="flex justify-between items-center mb-1.5"><span className="text-[9px] font-bold uppercase tracking-widest" style={{color:it?"var(--gold)":"var(--muted)"}}>{dn[day.getDay()]}</span><span className="text-[11px] font-bold font-mono flex items-center justify-center" style={{color:it?"var(--navy)":"var(--text2)",background:it?"var(--gold)":"transparent",width:it?20:"auto",height:it?20:"auto",borderRadius:"50%"}}>{day.getDate()}</span></div>
        {dj.length===0&&<div className="text-[10px] text-[var(--muted)] text-center py-3 opacity-30">—</div>}
        {dj.map((j:any)=><div key={j.id} className="bg-[var(--surface2)] border border-[var(--border)] rounded-md p-1.5 mb-1 tier-a">
          <div className="text-[9px] font-bold text-[var(--gold)] font-mono">{(j.crew?.length||0)+"M "+(j.duration||"3")+"hr"}{j.jobRate?" $"+j.jobRate:""}</div>
          <div className="text-[8px] text-[var(--text2)] font-mono">{j.arrivalWindow||"9-10"}</div>
          {j.address&&<div className="text-[8px] text-[var(--teal)]">📍 {j.address.slice(0,18)}</div>}
          <div className="text-[8px] text-[var(--text2)] mt-[2px]">{(j.crew||[]).map((m:any)=>m.name?.split(" ")[0]).join(", ")}</div>
          {cd===j.id?<div className="flex gap-1 mt-1"><button onClick={()=>{deleteJob(j.id);sCd(null)}} className="px-1.5 py-[2px] rounded bg-[var(--red)] text-white text-[7px] font-bold">Del</button><button onClick={()=>sCd(null)} className="px-1.5 py-[2px] rounded border border-[var(--border)] text-[var(--text2)] text-[7px]">No</button></div>:<button onClick={()=>sCd(j.id)} className="px-1 py-[2px] rounded border border-[var(--border)] text-[var(--red)] text-[7px] mt-1 opacity-50 hover:opacity-100 transition-opacity">✕</button>}
        </div>)}
      </div>)})}</div>

    {/* Upcoming */}
    <div className="glass-card rounded-xl p-4 mt-4">
      <h3 className="text-[12px] font-bold text-[var(--gold)] mb-3 uppercase tracking-widest">Upcoming</h3>
      {upcoming.length===0&&<div className="text-[11px] text-[var(--muted)] text-center py-3">No upcoming jobs</div>}
      {upcoming.map((j:any)=>{
        if(eid===j.id) return <div key={j.id} className="py-3 border-b border-[var(--border)] animate-fade-up"><div className="text-[10px] font-bold text-[var(--gold)] mb-2 uppercase tracking-wider">Editing</div><div className="grid grid-cols-2 gap-2 mb-2"><input type="date" value={ef.date||""} onChange={e=>sEf((p:any)=>({...p,date:e.target.value}))} className={inp}/><select value={ef.arrivalWindow||"9-10"} onChange={e=>sEf((p:any)=>({...p,arrivalWindow:e.target.value}))} className={inp}>{ARRIVAL_WINDOWS.map(w=><option key={w.value} value={w.value}>{w.label}</option>)}</select><select value={ef.duration||"3"} onChange={e=>sEf((p:any)=>({...p,duration:e.target.value}))} className={inp}>{DURATIONS.map(d=><option key={d.value} value={d.value}>{d.label}</option>)}</select><select value={ef.type||"2-man"} onChange={e=>sEf((p:any)=>({...p,type:e.target.value}))} className={inp}>{JOB_TYPES.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}</select></div><div className="grid grid-cols-2 gap-2 mb-2"><input value={ef.address||""} onChange={e=>sEf((p:any)=>({...p,address:e.target.value}))} placeholder="Address" className={inp}/><input value={ef.jobRate||""} onChange={e=>sEf((p:any)=>({...p,jobRate:e.target.value}))} placeholder="Rate $/hr" type="number" className={inp+" font-mono"}/></div><div className="grid grid-cols-2 gap-2 mb-2"><input value={ef.crewPay||""} onChange={e=>sEf((p:any)=>({...p,crewPay:e.target.value}))} placeholder="Crew $/ea" type="number" className={inp+" font-mono"}/><input value={ef.notes||""} onChange={e=>sEf((p:any)=>({...p,notes:e.target.value}))} placeholder="Notes" className={inp}/></div><div className="text-[10px] font-bold text-[var(--text2)] mb-1.5 uppercase tracking-wider">Crew</div><div className="flex flex-col gap-1 mb-2 max-h-[200px] overflow-auto">{am.map((m:any)=>{const on=(ef.crewIds||[]).includes(m.id);return<div key={m.id} onClick={()=>sEf((p:any)=>({...p,crewIds:on?(p.crewIds||[]).filter((x:number)=>x!==m.id):[...(p.crewIds||[]),m.id]}))} className="flex items-center gap-2 px-2.5 py-1.5 rounded-md cursor-pointer transition-all" style={{border:on?"2px solid var(--gold)":"1px solid var(--border)",background:on?"rgba(212,168,67,0.06)":"var(--surface2)"}}><div className="w-4 h-4 rounded flex items-center justify-center" style={{border:on?"2px solid var(--gold)":"2px solid var(--border)",background:on?"var(--gold)":"transparent"}}>{on&&<span className="text-[var(--navy)] font-extrabold text-[9px]">✓</span>}</div><span className="text-[11px] font-semibold">{m.name}</span><CarIcon mobile={m.mobile} size={10}/></div>})}</div><div className="flex gap-1.5"><BtnGold onClick={async()=>{await updateJob(j.id,ef);sEid(null)}} className="flex-1 py-2">Save</BtnGold><BtnGhost onClick={()=>sEid(null)}>Cancel</BtnGhost></div></div>;
        return <div key={j.id} className="flex justify-between items-center py-2.5 border-b border-[var(--border)]"><div><div className="font-bold text-[13px] text-[var(--gold)]">{(j.crew?.length||0)+"-Man "+(j.duration||"3")+"hr"}{j.jobRate?" — $"+j.jobRate+"/hr":""}</div><div className="text-[10px] text-[var(--text2)] mt-[2px] font-mono">{new Date(j.date+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})} | {j.arrivalWindow||"9-10"} {j.address?" • "+j.address:""}</div><div className="text-[10px] text-[var(--text2)] mt-1 flex gap-1.5 flex-wrap">{(j.crew||[]).map((m:any)=><span key={m.id} className="inline-flex items-center gap-1">{m.name?.split(" ")[0]} <CarIcon mobile={m.mobile} size={9}/></span>)}</div></div><div className="flex gap-1.5 shrink-0"><BtnBlue onClick={()=>{const crew=(j.crew||[]);const pay=j.crewPay?("Pay: $"+j.crewPay+"/person\n"):"";const lines=crew.map((m:any)=>"• "+m.name+" ("+(m.phone||"")+")"+(m.mobile?" - Has vehicle":""));const text="PTN JOB ASSIGNMENT\n\n"+(crew.length)+"-Man "+(j.duration||"3")+" Hour Job\nDate: "+j.date+"\nArrival: "+(j.arrivalWindow||"9-10")+"\nAddress: "+(j.address||"TBD")+"\n"+pay+"\nYour Crew:\n"+lines.join("\n")+(j.notes?"\n\nNotes: "+j.notes:"")+"\n\nBe on time. Represent PTN well.\n— Protect The Nest | 404-281-4842";navigator.clipboard.writeText(text).catch(()=>{})}} className="px-2.5 py-1.5">📨</BtnBlue><BtnGhost onClick={()=>{sEid(j.id);sEf({date:j.date,arrivalWindow:j.arrivalWindow||"9-10",duration:j.duration||"3",type:j.type,address:j.address||"",notes:j.notes||"",crewPay:j.crewPay||"",jobRate:j.jobRate||"",crewIds:(j.crew||[]).map((c:any)=>c.id)})}}>Edit</BtnGhost></div></div>;
      })}
    </div>
  </div>;
}

/* ═══════════════════════════════════════════════════ */
/*  DOC FORMS                                          */
/* ═══════════════════════════════════════════════════ */
function AddDocForm({onAdd,onCancel}:{onAdd:(d:any)=>void;onCancel:()=>void}) {
  const [title,setTitle]=useState("");const [desc,setDesc]=useState("");const [cat,setCat]=useState("Onboarding");const [content,setContent]=useState("");const [link,setLink]=useState("");
  return <div>
    <h3 className="text-[15px] font-bold gold-text mb-4">Add Document</h3>
    <label className={lbl}>Title *</label><input className={inp+" mb-2"} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Contractor Handbook"/>
    <label className={lbl}>Category</label><select className={inp+" mb-2"} value={cat} onChange={e=>setCat(e.target.value)}><option>Onboarding</option><option>Policies</option><option>Training</option><option>Other</option></select>
    <label className={lbl}>Description</label><input className={inp+" mb-2"} value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Short description..."/>
    <label className={lbl}>Content</label><textarea className={inp+" mb-2 min-h-[120px] font-mono"} value={content} onChange={e=>setContent(e.target.value)} placeholder="Paste document text..."/>
    <label className={lbl}>Link (optional)</label><input className={inp+" mb-2 font-mono"} value={link} onChange={e=>setLink(e.target.value)} placeholder="https://drive.google.com/..."/>
    <div className="flex gap-2 mt-1"><BtnGold onClick={()=>{if(!title.trim()){alert("Title required");return}onAdd({title,description:desc,category:cat,content,link})}} className="flex-1 py-2.5">Add Document</BtnGold><BtnGhost onClick={onCancel}>Cancel</BtnGhost></div>
  </div>;
}

function SendDocForm({doc,movers,onClose,onSend}:{doc:any;movers:any[];onClose:()=>void;onSend:(ids:number[],doc:any)=>void}) {
  const [sel,setSel]=useState<number[]>([]);const allIds=movers.map((m:any)=>m.id);const allSel=sel.length===allIds.length&&allIds.length>0;
  return <div>
    <h3 className="text-[15px] font-bold gold-text mb-2">Send: {doc.title}</h3>
    <p className="text-[11px] text-[var(--text2)] mb-3">Select recipients</p>
    <button onClick={()=>setSel(allSel?[]:allIds)} className={"w-full mb-2 px-3 py-2 rounded-lg border text-sm font-semibold transition-all "+(allSel?"border-[var(--gold)]/40 bg-[var(--gold)]/10 text-[var(--gold)]":"border-[var(--border)] bg-[var(--surface2)] text-[var(--muted)]")}>{allSel?"✓ All Selected ("+allIds.length+")":"Select All ("+allIds.length+")"}</button>
    <div className="flex flex-col gap-1 mb-3 max-h-[250px] overflow-auto">{movers.map((m:any)=>{const on=sel.includes(m.id);return<div key={m.id} onClick={()=>setSel(p=>on?p.filter(x=>x!==m.id):[...p,m.id])} className="flex items-center gap-2 px-2.5 py-2 rounded-md cursor-pointer transition-all" style={{border:on?"2px solid var(--gold)":"1px solid var(--border)",background:on?"rgba(212,168,67,0.06)":"var(--surface2)"}}><div className="w-4 h-4 rounded flex items-center justify-center" style={{border:on?"2px solid var(--gold)":"2px solid var(--border)",background:on?"var(--gold)":"transparent"}}>{on&&<span className="text-[var(--navy)] font-extrabold text-[9px]">✓</span>}</div><span className="text-[11px] font-semibold">{m.name}</span><span className="text-[10px] text-[var(--text2)] font-mono">{m.phone}</span></div>})}</div>
    <div className="flex gap-2"><BtnBlue onClick={()=>{if(!sel.length){alert("Select at least one.");return}onSend(sel,doc)}} className="flex-1 py-2.5">Send to {sel.length}</BtnBlue><BtnGhost onClick={onClose}>Cancel</BtnGhost></div>
  </div>;
}
