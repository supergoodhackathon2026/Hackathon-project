import {useEffect,useRef,useState,useId,type ReactNode} from "react";
import {achievementPreview,recognitionDelta,type Achievement,type RecognitionCursor} from "./achievements";
import "./recognition.css";

const paths:Record<Achievement["art"],ReactNode>={
 report:<><path d="M19 12h19l8 8v31H19zM38 12v10h8M25 30h15M25 37h15"/><path d="m26 45 4 4 10-10"/></>,
 independent:<><circle cx="32" cy="24" r="8"/><path d="M17 49c0-12 6-17 15-17s15 5 15 17M32 40v9"/></>,
 precision:<><circle cx="32" cy="32" r="18"/><circle cx="32" cy="32" r="10"/><circle cx="32" cy="32" r="3"/><path d="M32 8v8M32 48v8M8 32h8M48 32h8"/></>,
 rank:<><path d="m16 38 16-13 16 13M16 29l16-13 16 13M21 47h22"/></>,
 network:<><rect x="25" y="12" width="14" height="12" rx="2"/><rect x="11" y="40" width="14" height="12" rx="2"/><rect x="39" y="40" width="14" height="12" rx="2"/><path d="M32 24v9M18 40v-7h28v7"/></>,
 incident:<><path d="M32 13 48 20v13c0 10-7 16-16 21-9-5-16-11-16-21V20z"/><path d="m24 33 6 6 11-13"/></>,
 patch:<><rect x="14" y="14" width="36" height="36" rx="4"/><path d="M32 22v20M22 32h20"/></>,
 campus:<><path d="m12 23 20-12 20 12H12zM17 27h30M20 27v20M32 27v20M44 27v20M13 47h38M10 52h44"/></>,
 admin:<><path d="M14 21h36v28H14zM14 29h36M20 25h2M26 25h2M22 37l6 4-6 4M34 45h10"/></>,
 hire:<><circle cx="24" cy="24" r="7"/><path d="M11 48c0-10 5-16 13-16s13 6 13 16M44 23v16M36 31h16"/></>,
 office:<><path d="M13 39h38v5H13zM18 44v9M46 44v9M21 13h22v18H21zM32 31v8M27 39h10"/></>,
 complete:<><path d="M22 14h20v15c0 11-5 16-10 16s-10-5-10-16zM22 19H13v5c0 9 6 13 10 13M42 19h9v5c0 9-6 13-10 13M32 45v7M23 52h18"/><path d="m27 27 4 4 7-8"/></>,
};
export function AchievementArtwork({achievement}:{achievement:Achievement}){
 return <svg className="nsr-medal" data-medal-group={achievement.group.toLowerCase()} data-medal-id={achievement.id} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
 <path className="nsr-medal-rim" d="M32 2 58 17v30L32 62 6 47V17z"/>
 <path className="nsr-medal-inset" d="M32 7 53 19v26L32 57 11 45V19z"/>
 <path className="nsr-medal-highlight" d="M12 22 32 9 51 20M12 42 32 55 51 44" fill="none" strokeWidth="1.1"/><circle className="nsr-medal-pin" cx="32" cy="7" r="2"/><g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">{paths[achievement.art]}</g>
 </svg>;
}
export function AchievementCollection({achievements,dedicated=false,sandbox=false}:{achievements:readonly Achievement[];dedicated?:boolean;sandbox?:boolean}){
 const [filter,setFilter]=useState<"all"|"unlocked"|"locked">("all");
 const id=useId(),count=achievements.filter(a=>a.unlocked).length;
 const displayed=achievements.filter(a=>filter==="all"||((filter==="unlocked")===a.unlocked));
 const content=<>
  <div className="nsr-collection-body" aria-labelledby={id}>
   <h2 id={id}>Career recognition</h2>
   <p>{sandbox?"Sandbox preview: all recognition artwork and progress are complete for inspection. These are not earned campaign awards.":"Recognition only · no additional money, reputation or abilities."}</p>
   <progress value={count} max={achievements.length} aria-label="Achievements earned"/>
   <div className="nsr-filters" role="group" aria-label="Filter achievements">{(["all","unlocked","locked"] as const).map(f=><button type="button" key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f==="all"?"All":f==="unlocked"?"Earned":"Locked"}</button>)}</div>
   <ul className="nsr-grid">{displayed.map(a=><li key={a.id} data-achievement={a.id} data-unlocked={String(a.unlocked)}>
     <AchievementArtwork achievement={a}/><div className="nsr-entry"><span className="nsr-group">{a.group}</span><h3>{a.name}</h3><p>{a.description}</p>
     <div className="nsr-entry-progress"><span className="nsr-state">{a.unlocked?(sandbox?"✓ Sandbox complete":"✓ Earned"):"Locked"}</span><span>{a.target===1?(a.unlocked?"Complete":"Not yet"):`${a.current} / ${a.target}`}</span></div>
     {a.target>1&&<progress aria-label={a.name+" progress"} value={a.current} max={a.target}/>}</div>
   </li>)}</ul>
   {displayed.length===0&&<p>No {filter==="unlocked"?"earned":"locked"} achievements to display.</p>}
  </div>
 </>;
 return dedicated?<section className="nsr-collection" aria-label="Achievement collection">{content}</section>:<details className="panel nsr-collection"><summary><span>Achievement collection</span><span className="nsr-count">{count} / {achievements.length} earned</span></summary>{content}</details>;
}
export function AchievementPage({achievements,onClose,developer=false}:{achievements:readonly Achievement[];onClose:()=>void;developer?:boolean}){
 const heading=useRef<HTMLHeadingElement>(null);
 const displayed=achievementPreview(achievements,developer);
 useEffect(()=>{const prior=document.activeElement as HTMLElement|null;heading.current?.focus();return()=>{if(prior?.isConnected)prior.focus();};},[]);
 return <section className="nsdc-page" aria-label="Achievements"><header className="nsdc-page-header"><div><p className="nsdc-kicker">Career workstation / recognition</p><h1 ref={heading} tabIndex={-1}>Achievements</h1><p>{displayed.filter(a=>a.unlocked).length} / {displayed.length} {developer?"sandbox complete":"earned"}</p></div><button type="button" onClick={onClose}>Return to previous screen</button></header><AchievementCollection achievements={displayed} dedicated sandbox={developer}/></section>;
}
export function useRecognition(campaignId:string|null,achievements:readonly Achievement[],visible:boolean){
 const earned=achievements.filter(a=>a.unlocked).map(a=>a.id).join(",");
 const previous=useRef<RecognitionCursor>({campaignId,seen:earned?earned.split(","):[]});
 const [notice,setNotice]=useState<{campaignId:string|null;ids:string[];latestIds:string[]}|null>(null);
 const [paused,setPaused]=useState(false);
 useEffect(()=>{
  const changed=previous.current.campaignId!==campaignId;
  const {cursor,fresh}=recognitionDelta(previous.current,campaignId,earned?earned.split(","):[]);
  previous.current=cursor;
  if(changed||!visible){setNotice(null);setPaused(false);return;}
  if(fresh.length){setNotice(old=>({campaignId,ids:[...new Set([...(old?.campaignId===campaignId?old.ids:[]),...fresh])],latestIds:fresh}));}
 },[campaignId,earned,visible]);
 useEffect(()=>{
  if(!notice||paused)return;
  const timer=window.setTimeout(()=>setNotice(null),8500);
  return ()=>window.clearTimeout(timer);
 },[notice,paused]);
 const items=visible&&notice?.campaignId===campaignId?achievements.filter(a=>notice.ids.includes(a.id)&&a.unlocked):[];
 const announcement=items.filter(a=>notice?.latestIds.includes(a.id));
 return {items,announcement,dismiss:()=>{setNotice(null);setPaused(false);},setPaused};
}
export function RecognitionNotice({items,dismiss,setPaused}:{items:readonly Achievement[];dismiss:()=>void;setPaused:(paused:boolean)=>void}){
 useEffect(()=>()=>setPaused(false),[setPaused]);
 if(!items.length)return null;
 return <aside className="nsr-notice" aria-label="New career recognition" onFocus={()=>setPaused(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false);}}>
  <AchievementArtwork achievement={items[0]}/><div><strong>{items.length===1?"Achievement earned":items.length+" achievements earned"}</strong><p>{items.map(a=>a.name).join(" · ")}</p></div>
  <button type="button" onClick={e=>{const focused=document.activeElement===e.currentTarget;dismiss();if(focused){const toolbar=document.querySelector<HTMLButtonElement>('.wsv-toolbar button[aria-pressed="true"]');const summary=[...document.querySelectorAll<HTMLElement>(".nsr-collection summary")].find(el=>el.getClientRects().length>0);(summary??toolbar)?.focus({preventScroll:true});}}} aria-label="Dismiss achievement notification">Dismiss</button>
 </aside>;
}
export function RecognitionAnnouncement({items}:{items:readonly Achievement[]}){
 return <div className="nsr-sr-only" role="status" aria-live="polite" aria-atomic="true">{items.length?"Achievement recognition: "+items.map(a=>a.name).join(", "):""}</div>;
}
export function RecognitionSummary({achievements}:{achievements:readonly Achievement[]}){
 const earned=achievements.filter(a=>a.unlocked);
 return <section className="nsr-victory" aria-label="Achievement summary"><h2>Career recognition</h2><p><strong>{earned.length} / {achievements.length}</strong> achievements earned in this campaign.</p><div className="nsr-victory-icons">{earned.map(a=><span key={a.id} title={a.name}><AchievementArtwork achievement={a}/><span className="nsr-sr-only">{a.name}</span></span>)}</div><p>Open Achievements from career navigation to review your collection.</p></section>;
}
