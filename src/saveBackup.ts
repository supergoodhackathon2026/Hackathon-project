import type {CampaignMode} from "./economy/policy";
import {campaignMode,migrate,restore,validActiveTime,type Campaign} from "./save";
import {type Action,type State} from "./game";
export const MAX_SAVE_BYTES=2*1024*1024;
export const MAX_SAVE_EVENTS=10000;
export const SAVE_FORMAT="night-shift.save";
type Obj=Record<string,unknown>;
const object=(v:unknown):v is Obj=>!!v&&typeof v==="object"&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const str=(v:unknown)=>typeof v==="string"&&v.length>0&&v.length<=256;
const int=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const num=(v:unknown)=>typeof v==="number"&&Number.isFinite(v);
const bool=(v:unknown)=>typeof v==="boolean";
type Check=(v:unknown)=>boolean;
const eq=(value:unknown):Check=>v=>v===value;
function fields(v:unknown,required:Record<string,Check>,optional:Record<string,Check>={}):v is Obj{
 return object(v)&&Object.keys(v).every(k=>Object.hasOwn(required,k)||Object.hasOwn(optional,k))&&
 Object.entries(required).every(([k,check])=>Object.hasOwn(v,k)&&check(v[k]))&&
 Object.entries(optional).every(([k,check])=>!Object.hasOwn(v,k)||check(v[k]));
}
function tagged(v:unknown,schemas:Record<string,Record<string,Check>>,optional:Record<string,Check>={}):boolean{
 if(!object(v)||typeof v.type!=="string"||!Object.hasOwn(schemas,v.type))return false;
 return fields(v,{type:eq(v.type),...schemas[v.type]},optional);
}
const identity=(v:unknown)=>tagged(v,{setAccountEnabled:{accountId:str,enabled:bool},resetCredentials:{accountId:str},revokeSession:{sessionId:str},restoreSession:{sessionId:str},setRecovery:{accountId:str,recoveryId:str}});
const network=(v:unknown)=>tagged(v,{"inspect-device":{id:str},"inspect-link":{id:str},"clear-selection":{}});
const evidence=(v:unknown)=>tagged(v,{collect:{id:str},remove:{id:str},preserve:{id:str}});
const process=(v:unknown)=>tagged(v,{suspend:{processId:str},restore:{processId:str}});
const patch=(v:unknown)=>tagged(v,{inspect:{device:str},verify:{device:str},patch:{device:str,patch:str},submit:{}});
function operation(v:unknown):boolean{
 if(!object(v))return false;
 switch(v.tool){
 case "Identity desk":return fields(v,{tool:eq(v.tool),action:identity});
 case "Network map":return fields(v,{tool:eq(v.tool),action:network});
 case "Evidence vault":return fields(v,{tool:eq(v.tool),action:evidence});
 case "Process manager":return fields(v,{tool:eq(v.tool),action:process});
 case "settings":return fields(v,{tool:eq(v.tool),key:str,value:str});
 case "timeline":return fields(v,{tool:eq(v.tool),record:str,add:bool});
 case "verify":return fields(v,{tool:eq(v.tool)});
 default:return false;
 }
}
function validAction(v:unknown):v is Action{
 // Historical OperationsDesk included full operation scope on hints and submissions.
 // Accept only that exact historical shape; semantic replay still validates the journal.
 if(object(v)&&(v.type==="submit"||v.type==="hint")&&(Object.hasOwn(v,"moduleId")||Object.hasOwn(v,"schemaVersion")))return fields(v,{type:eq(v.type),jobId:str,revision:int,attempt:int,moduleId:eq("operations"),schemaVersion:eq(1),...(v.type==="hint"?{index:int}:{})});
 if(object(v)&&(v.type==="assignAssistantTask"||v.type==="completeAssistantTask"))return fields(v,{type:eq(v.type),jobId:str,attempt:int,employeeId:str,taskId:str},{revision:int,step:int})&&(Object.hasOwn(v,"revision")!==Object.hasOwn(v,"step"));
 return tagged(v,{
 operate:{attempt:int,revision:int,moduleId:eq("operations"),schemaVersion:eq(1),payload:operation},
 work:{from:int,to:int},acceptContract:{jobId:str,offerId:str,quotedMaxReward:int},declineContract:{jobId:str,offerId:str},
 buyCosmetic:{cosmeticId:str},equipCosmetic:{cosmeticId:str},placePlaque:{plaqueId:str,x:num,y:num},removePlaque:{plaqueId:str},
 hire:{employeeId:str},start:{},retry:{},startRecovery:{},restartAssignment:{attempt:int},answer:{id:str,value:str},pin:{id:str,pinned:bool},hint:{index:int},submit:{attempt:int},
 simulation:{attempt:int,step:int,action:patch}
 },{jobId:str,experience:eq("operations-v1"),revision:int});
}
export type ValidatedSave={campaign:Campaign;state:State;sourceVersion:1|2|3|4|5};
function validate(value:unknown):ValidatedSave{
 if(!object(value)||![1,2,3,4,5].includes(value.version as number))throw Error("Unsupported campaign save version.");
 const version=value.version as 1|2|3|4|5;
 const required={version:eq(version),id:str,events:(v:unknown)=>Array.isArray(v)&&v.length<=MAX_SAVE_EVENTS};
 const optional:Record<string,Check>=version===1?{}:version===5?{experience:eq("operations-v1"),legacyWorkThrough:eq(0),economyVersion:eq(4),rulesVersion:eq(2),scenarioVersion:v=>v===1||v===2,mode:v=>v==="campaign"||v==="developer"}:version===4?{experience:eq("operations-v1"),legacyWorkThrough:eq(0),economyVersion:eq(3),rulesVersion:eq(2)}:{experience:eq("operations-v1"),legacyWorkThrough:int,economyVersion:eq(version===3?2:1)};
 if(version!==1&&value.mode!=="developer")optional.activeTimeMs=validActiveTime;
 if(!fields(value,required,optional))throw Error("Invalid campaign fields or too many events (limit "+MAX_SAVE_EVENTS+").");
 const events=value.events as unknown[];
 for(let i=0;i<events.length;i++){
  if(!validAction(events[i])||(version===1&&Object.hasOwn(events[i] as object,"jobId")))throw Error("Malformed campaign event "+(i+1)+".");
 }
 if(version===4&&(value.economyVersion!==3||value.rulesVersion!==2||value.experience!=="operations-v1"||value.legacyWorkThrough!==0))throw Error("Puzzle campaign requires rules version 2 and economy version 3.");
 if(version===3&&value.economyVersion!==2)throw Error("Revised campaign requires economy version 2.");
 try{const campaign=migrate(value);const state=restore(campaign);return {campaign,state,sourceVersion:version};}
 catch{throw Error("Campaign history contains an invalid or unsupported action. No progress was replaced.");}
}
export function parseBackup(raw:string,destination?:CampaignMode):ValidatedSave{
 if(new TextEncoder().encode(raw).byteLength>MAX_SAVE_BYTES)throw Error("Save exceeds the 2 MiB limit.");
 let data:unknown;
 try{data=JSON.parse(raw);}catch{throw Error("Invalid JSON save file.");}
 if(object(data)&&Object.hasOwn(data,"format")){
  if(!fields(data,{format:eq(SAVE_FORMAT),version:eq(1),campaign:object}))throw Error("Unsupported save file format or version.");
  data=data.campaign;
 }
 const parsed=validate(data);
 if(destination!==undefined&&campaignMode(parsed.campaign)!==destination)throw Error("Save belongs to a different mode. No progress was replaced.");
 return parsed;
}
export function serializeBackup(campaign:Campaign):string{
 const text=JSON.stringify({format:SAVE_FORMAT,version:1,campaign});
 // Revalidate the serialized journal before offering a file, never include other storage.
 parseBackup(text);
 return text;
}
