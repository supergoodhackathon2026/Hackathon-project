import {useEffect,useRef,useState} from "react";
import type {GuideTask} from "./developerGuide";
import "./guided-testing.css";
const normalize=(s:string|null)=>s?.replace(/\s+/g," ").trim()??"";
const usable=(el:HTMLElement)=>el.isConnected&&el.getClientRects().length>0&&!el.closest("[hidden],fieldset[disabled]")&&!el.matches(":disabled,[aria-disabled=true]")&&getComputedStyle(el).visibility!=="hidden";
const all=(root:HTMLElement,sel:string)=>Array.from(root.querySelectorAll<HTMLElement>(sel)).filter(usable);
const keyed=(root:HTMLElement,key:string)=>all(root,"[data-guide-key]").find(e=>e.dataset.guideKey===key);
const label=(root:HTMLElement,name:string)=>all(root,"button,select,input,summary").find(e=>normalize(e.getAttribute("aria-label")??e.textContent)===name);
const selected=(el:HTMLElement|undefined)=>el?.getAttribute("aria-pressed")==="true";
function target(root:HTMLElement,task:GuideTask,app:string|null){
 if(app!==task.app)return keyed(root,"app:"+task.app);
 if(task.kind==="identity"){
  const view=keyed(root,"identity-view:"+task.view);
  if(view&&!selected(view))return view;
  if(task.view!=="Authentication logs"){
   const account=keyed(root,"identity-account") as HTMLSelectElement|undefined;
   if(account&&account.value!==task.account)return account;
  }
  return keyed(root,"identity:"+task.key)??(task.view==="Authentication logs"?keyed(root,"identity-clear"):undefined);
 }
 if(task.kind==="evidence"){
  const record=keyed(root,"evidence:"+task.key);
  if(record&&!selected(record))return record;
  if(record&&selected(record))return keyed(root,"evidence-"+task.action+":"+task.key);
  const originals=keyed(root,"evidence-originals");
  return originals&&!selected(originals)?originals:keyed(root,"evidence-clear");
 }
 if(task.kind==="device")return keyed(root,"device:"+task.key)??label(root,"Inspect "+task.label);
 if(task.kind==="link")return keyed(root,"link:"+task.key)??keyed(root,"connection-inventory");
 if(task.kind==="process"){
  const p=keyed(root,"process:"+task.key);
  return p&&!selected(p)?p:keyed(root,"process-"+task.action+":"+task.key);
 }
 if(task.kind==="setting")return keyed(root,"setting:"+task.key+":"+task.value)??all(root,"select").find(e=>e.getAttribute("aria-label")===task.label)??keyed(root,"containment:"+task.key);
 if(task.kind==="patch"){
  const d=keyed(root,"patch-device:"+task.key);
  return d&&!selected(d)?d:keyed(root,"patch-"+task.action+":"+task.key+(task.action==="deploy"?":"+task.value:""));
 }
 return keyed(root,task.key);
}
type Props={enabled:boolean;onEnabled:(value:boolean)=>void;app:string|null;started:boolean;tasks:(visited:ReadonlySet<string>)=>GuideTask[]};
/** Mounted only by authoritative sandbox routes. Observes actual visible controls; never clicks, dispatches or marks objectives. */
export function GuidedTesting({enabled,onEnabled,app,started,tasks}:Props){
 const panel=useRef<HTMLElement>(null),highlight=useRef<HTMLElement|null>(null);
 const [visited,setVisited]=useState<ReadonlySet<string>>(()=>new Set());
 const [reviewed,setReviewed]=useState(false),[hasTarget,setHasTarget]=useState(false);
 const [targetKey,setTargetKey]=useState("");
 const pending=enabled?tasks(visited):[];
 const task=pending.find(t=>t.app===app)??pending[0];
 const reading=!reviewed&&!started&&(app===null||app==="Security patching");
 const detail=task?.text??"Review the current assignment and objective checks.";
 const prefix=targetKey.startsWith("app:")?"Open "+targetKey.slice(4)+". ":targetKey.startsWith("identity-view:")?"Open "+targetKey.slice("identity-view:".length)+". ":targetKey==="identity-account"?"Choose "+(task?.accountLabel??"the relevant account")+". ":targetKey.startsWith("evidence:")?"Select record "+targetKey.slice(9)+". ":targetKey.startsWith("process:")?"Select "+(task?.label??"the relevant process")+". ":targetKey.startsWith("patch-device:")?"Select the endpoint in Device inventory. ":targetKey.startsWith("containment:")?"Select the affected system or policy. ":targetKey==="connection-inventory"?"Expand Connection inventory. ":targetKey.endsWith("-clear")?"Clear filters to find the required record. ":targetKey==="evidence-originals"?"Open Original records. ":"";
 const description=reading?"Read Client Records and the original evidence before using the tools.":prefix+detail;
 useEffect(()=>{
  if(!enabled)return;
  const root=panel.current?.closest<HTMLElement>(".ws-desktop,.ns-patch-console");
  if(!root)return;
  let frame=0;
  const clear=()=>{highlight.current?.removeAttribute("data-rd8-highlight");highlight.current=null;};
  const refresh=()=>{
   const inspected=all(root,'[data-guide-key^="identity:event:"][aria-pressed="true"]')[0]?.dataset.guideKey;
   if(inspected){const id=inspected.slice("identity:".length);setVisited(prev=>prev.has(id)?prev:new Set([...prev,id]));}
   const next=reading?keyed(root,"read-record"):task?target(root,task,app):undefined;
   if(highlight.current!==next){clear();if(next){next.setAttribute("data-rd8-highlight","true");highlight.current=next;}}
   setHasTarget(!!next);setTargetKey(next?.dataset.guideKey??next?.getAttribute("aria-label")??"");
  };
  const queue=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(refresh);};
  const click=(event:Event)=>{
   const el=(event.target as HTMLElement|null)?.closest<HTMLElement>("[data-guide-key]");
   const key=el?.dataset.guideKey;
   if(key==="read-record"||key?.startsWith("app:"))setReviewed(true);
   if(key?.startsWith("identity:event:")){const id=key.slice("identity:".length);setVisited(prev=>prev.has(id)?prev:new Set([...prev,id]));}
   queue();
  };
  refresh();
  const observer=new MutationObserver(queue);
  observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:["aria-pressed","aria-expanded","aria-current","disabled","hidden","open","aria-label"]});
  root.addEventListener("click",click);root.addEventListener("change",queue);
  return()=>{observer.disconnect();root.removeEventListener("click",click);root.removeEventListener("change",queue);cancelAnimationFrame(frame);clear();};
 },[enabled,app,reading,task?.app,task?.kind,task?.key,task?.value,task?.action,task?.account,task?.view,task?.label,task?.accountLabel]);
 return <section ref={panel} className="rd8-guided" aria-label="Guided Testing">
  <label><input type="checkbox" checked={enabled} onChange={e=>onEnabled(e.target.checked)}/> Guided Testing (Developer Mode only)</label>
  {enabled&&<><p role="status" aria-live="polite" data-next-task={reading?"read-record":task?.key??""} data-next-control={targetKey} data-next-value={task?.value??""} data-next-account={task?.account??""}><strong>Next useful action:</strong> {description}{!hasTarget?" Open the relevant tool or clear filters to locate the control.":""}</p>
  <button type="button" disabled={!hasTarget} onClick={()=>{const e=highlight.current;if(e&&usable(e)){e.focus({preventScroll:true});e.scrollIntoView({block:"nearest",inline:"nearest"});}}}>Focus highlighted control</button></>}
 </section>;
}
