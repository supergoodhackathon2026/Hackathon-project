import {toolIds,type ToolId} from "./content";
export type EducationPreferences=Readonly<{version:1;enabled:boolean;seen:readonly ToolId[]}>;
export const defaultEducation:EducationPreferences=Object.freeze({version:1,enabled:true,seen:Object.freeze([])});
// Independent browser preference, never a campaign save or transaction.
export const educationKey="night-shift.education.v1";
export type EducationAction={type:"seen";id:ToolId}|{type:"enabled";value:boolean}|{type:"reset-seen"};
export function parseEducation(raw:string|null):EducationPreferences{
 try{
  if(!raw)return defaultEducation;
  const v=JSON.parse(raw);
  if(v?.version!==1||typeof v.enabled!=="boolean"||!Array.isArray(v.seen))return defaultEducation;
  return {version:1,enabled:v.enabled,seen:toolIds.filter(id=>v.seen.includes(id))};
 }catch{return defaultEducation}
}
export function changeEducation(p:EducationPreferences,a:EducationAction):EducationPreferences{
 if(a.type==="enabled")return typeof a.value!=="boolean"||a.value===p.enabled?p:{...p,enabled:a.value};
 if(a.type==="reset-seen")return p.seen.length?{...p,seen:[]}:p;
 if(a.type==="seen"&&toolIds.includes(a.id)&&!p.seen.includes(a.id))return {...p,seen:[...p.seen,a.id]};
 return p;
}
let current=defaultEducation,loaded=false;
const listeners=new Set<()=>void>();
function initialize(){
 if(loaded||typeof window==="undefined")return;
 loaded=true;try{current=parseEducation(window.localStorage.getItem(educationKey))}catch{/* in-memory preference */}
}
export function getEducation(){initialize();return current}
export const getServerEducation=()=>defaultEducation;
export function subscribeEducation(listener:()=>void){
 initialize();listeners.add(listener);
 return ()=>{listeners.delete(listener)};
}
function notify(){for(const listener of listeners)listener()}
export function dispatchEducation(action:EducationAction){
 initialize();
 const next=changeEducation(current,action);
 if(next===current)return;
 current=next;
 try{window.localStorage.setItem(educationKey,JSON.stringify(next))}catch{/* retain session memory */}
 notify();
}
if(typeof window!=="undefined")window.addEventListener("storage",event=>{
 if(event.key!==educationKey&&event.key!==null)return;
 current=parseEducation(event.key===null?null:event.newValue);loaded=true;notify();
});
