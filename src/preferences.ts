import {useState,useEffect,useRef} from "react";
import {DEFAULT_AUDIO,type AudioSettings} from "./workstation/audio/workstationAudio";
import {toolIds,type ToolId} from "./education/content";
export const preferencesKey="night-shift.preferences.v1";
export type Preferences={version:1;audio:AudioSettings;reducedMotion:boolean;defaultView:"seated"|"expanded";interactiveTutorial:boolean;contextualGuidance:boolean;educationSeen:ToolId[]};
export const defaults:Preferences={version:1,audio:{...DEFAULT_AUDIO},reducedMotion:false,defaultView:"seated",interactiveTutorial:true,contextualGuidance:true,educationSeen:[]};
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const boolean=(v:unknown,d:boolean)=>typeof v==="boolean"?v:d;
const volume=(v:unknown,d:number)=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1?v:d;
export function normalizePreferences(value:unknown):Preferences{
 const v=obj(value);if(v.version!==undefined&&v.version!==1)return {...defaults,audio:{...defaults.audio}};
 const a=obj(v.audio);
 return {version:1,audio:{muted:boolean(a.muted,defaults.audio.muted),masterVolume:volume(a.masterVolume,defaults.audio.masterVolume),effectVolume:volume(a.effectVolume,defaults.audio.effectVolume),ambientEnabled:boolean(a.ambientEnabled,defaults.audio.ambientEnabled)},reducedMotion:boolean(v.reducedMotion,false),defaultView:v.defaultView==="expanded"?"expanded":"seated",interactiveTutorial:boolean(v.interactiveTutorial,true),contextualGuidance:boolean(v.contextualGuidance,true),educationSeen:Array.isArray(v.educationSeen)?toolIds.filter(id=>(v.educationSeen as unknown[]).includes(id)):[]};
}
export function parsePreferences(raw:string|null):Preferences{try{return normalizePreferences(raw===null?null:JSON.parse(raw));}catch{return normalizePreferences(null);}}
export function usePreferences(mode:"campaign"|"developer"="campaign"){
 const storage=mode==="developer"?"night-shift.developer.preferences.v1":preferencesKey;
 const [preferences,setPreferences]=useState(()=>{try{return parsePreferences(localStorage.getItem(storage));}catch{return normalizePreferences(null);}});
 const [warning,setWarning]=useState("");
 const latest=useRef(preferences);
 function change(value:Preferences|((previous:Preferences)=>Preferences)){const next=normalizePreferences(typeof value==="function"?value(latest.current):value);latest.current=next;setPreferences(next);try{localStorage.setItem(storage,JSON.stringify(next));setWarning("");}catch{setWarning("Preferences cannot be saved in this browser. Changes apply to this tab only.");}}
 useEffect(()=>{function sync(event:StorageEvent){if(event.key===storage||event.key===null){latest.current=parsePreferences(event.newValue);setPreferences(latest.current);}}window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync);},[]);
 return {preferences,change,warning};
}
