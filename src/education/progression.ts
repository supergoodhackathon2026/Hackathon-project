import {knowledgeLevels,requirements,members,type PuzzleProgress} from "../puzzle/rules";
import type {Career} from "../jobs";
import {articles,searchArticles,articleById,type Category} from "./content";
export const levels=["Fundamentals","Intermediate IT and cybersecurity","Advanced operations"] as const;
export type Level=1|2|3;
const catalogue={
 1:["working-ticket","client-records","accounts","authentication","authorization","sessions","credentials","recovery","mfa","device-recognition","reading-logs","least-privilege","ip","segments","vlan","firewall","rules","routing","availability","risk","confidentiality","verification","evidence","integrity","troubleshooting"],
 2:["permissions","chronology","exfiltration","containment","isolation","vulnerability","patching","versions","compatibility","incident-recovery","defense-in-depth","processes","dependencies","service-identities"],
 3:["approval","queue","human-oversight","network-dependencies","recovery-planning"]
} as const;
export function articleLevel(id:string):Level|undefined{
 for(const l of [1,2,3] as const)if((catalogue[l] as readonly string[]).includes(id))return l;
 return undefined;
}
/** Required reading is deliberately broader than the short, prioritized star list.
 * General ticket workflow and verification are required for every assignment.
 * Tool names describe existing UI, never objective keys or expected settings. */
export type AssignmentReading=Readonly<{required:readonly string[];starred:readonly string[];tools:readonly string[]}>;
const reading=(required:readonly string[],starred:readonly string[],tools:readonly string[]):AssignmentReading=>({required:["working-ticket","client-records","verification",...required],starred,tools});
export const assignmentReading:Readonly<Record<string,AssignmentReading>>={
 "nd-014":reading(["accounts","authentication","authorization","sessions","credentials","device-recognition","reading-logs","recovery","mfa","availability"],["authentication","sessions","credentials","device-recognition","recovery"],["Identity desk"]),
 "network-021":reading(["ip","segments","vlan","firewall","rules","routing","availability","troubleshooting"],["segments","firewall","routing","availability"],["Network map","Firewall console"]),
 "personal-033":reading(["accounts","authentication","authorization","sessions","credentials","device-recognition","reading-logs","recovery","mfa","permissions","least-privilege","availability"],["sessions","recovery","mfa","permissions"],["Identity desk","Application grants"]),
 "breach-047":reading(["authentication","sessions","reading-logs","evidence","chronology","containment","isolation","exfiltration","integrity","availability"],["evidence","chronology","containment","exfiltration"],["Evidence vault","Response console"]),
 "patching-052":reading(["vulnerability","patching","versions","compatibility","availability"],["vulnerability","patching","versions","compatibility"],["Security patching"]),
 "university-061":reading(["sessions","reading-logs","segments","rules","routing","network-dependencies","isolation","firewall","evidence","chronology","containment","exfiltration","availability","incident-recovery","recovery-planning"],["network-dependencies","evidence","containment","availability"],["Network map","Evidence vault","Response console"]),
 "ai-073":reading(["processes","dependencies","service-identities","permissions","least-privilege","approval","queue","human-oversight","evidence","availability"],["dependencies","permissions","approval","queue"],["Process manager","Policy console"]),
 "side-account-recovery":reading(["accounts","authentication","credentials","sessions","recovery","mfa","device-recognition","reading-logs","evidence","integrity","availability"],["accounts","sessions","recovery","evidence"],["Identity desk","Evidence vault"]),
 "side-basic-connectivity":reading(["ip","routing","segments","vlan","rules","firewall","availability","troubleshooting","evidence","integrity"],["routing","segments","troubleshooting","evidence"],["Network map","Evidence vault","Configuration console"]),
 "side-folder-permissions":reading(["authorization","permissions","least-privilege","service-identities","evidence","integrity","availability"],["authorization","permissions","least-privilege","evidence"],["Evidence vault","Configuration console"]),
 "side-service-configuration":reading(["troubleshooting","compatibility","availability","processes","dependencies","service-identities","evidence","integrity","least-privilege","rules"],["troubleshooting","dependencies","processes","availability"],["Process manager","Evidence vault","Configuration console"]),
 "side-network-outage":reading(["routing","segments","rules","firewall","network-dependencies","isolation","availability","recovery-planning","troubleshooting","evidence","integrity"],["routing","network-dependencies","availability","troubleshooting"],["Network map","Evidence vault","Configuration console"]),
 "side-app-dependency":reading(["processes","dependencies","service-identities","authorization","permissions","least-privilege","availability","evidence","integrity","recovery-planning"],["dependencies","service-identities","permissions","availability"],["Process manager","Evidence vault","Configuration console"])
};
export const relevance:Readonly<Record<string,readonly string[]>>=Object.fromEntries(Object.entries(assignmentReading).map(([id,entry])=>[id,entry.starred]));
const revisedReading:Readonly<Record<string,readonly string[]>>={"side-basic-connectivity":["ip","routing","troubleshooting","availability","evidence"],"side-network-outage":["routing","network-dependencies","availability","recovery-planning","verification"],"side-app-dependency":["processes","dependencies","service-identities","permissions","least-privilege"]};
export const relevantArticleIds=(jobId:string|undefined,version:1|2=1)=>jobId?(version===2?revisedReading[jobId]:undefined)??relevance[jobId]??[]:[];
export type KnowledgeView=Readonly<{unlockedLevels:readonly Level[];jobId?:string;legacy?:boolean;developer?:boolean;scenarioVersion?:1|2}>;
export const legacyKnowledge:KnowledgeView={unlockedLevels:[1,2,3],legacy:true};
/** Convert published authoritative knowledge metadata; never calculate promotion locally. */
export function knowledgeFromLevels(unlocked:readonly Career[],jobId?:string):KnowledgeView{
 return {unlockedLevels:([["Intern",1],["Junior",2],["Senior Analyst",3]] as const).filter(([rank])=>unlocked.includes(rank)).map(([,l])=>l),jobId};
}
/** The mode is supplied by RD7's validated active controller (v5 contract).
 * No preference, cache, campaign writes or unlock state. Omitted mode is normal/historical. */
export function knowledgeFor(puzzle:PuzzleProgress|undefined,jobId?:string,mode:"campaign"|"developer"="campaign",scenarioVersion:1|2=1):KnowledgeView{
 const version=scenarioVersion===2?{scenarioVersion}:{};
 if(mode==="developer")return {...knowledgeFromLevels(["Intern","Junior","Senior Analyst"],jobId),developer:true,...version};
 return puzzle?{...knowledgeFromLevels(knowledgeLevels(puzzle),jobId),...version}:{...legacyKnowledge,jobId,...version};
}
export const canRead=(view:KnowledgeView,id:string)=>{const level=articleLevel(id);return level!==undefined&&view.unlockedLevels.includes(level)};
export const isRelevant=(view:KnowledgeView,id:string)=>!!view.jobId&&relevantArticleIds(view.jobId,view.scenarioVersion).includes(id);
export type LibraryFilters={query:string;category:Category|"All categories";level:Level|"all";relevantOnly:boolean};
export function libraryResults(view:KnowledgeView,f:LibraryFilters){
 return searchArticles(f.query,f.category).filter(a=>canRead(view,a.id)&&(f.level==="all"||articleLevel(a.id)===f.level)&&(!f.relevantOnly||isRelevant(view,a.id))).sort((a,b)=>articleLevel(a.id)!-articleLevel(b.id)!);
}
/** Locked titles can be listed separately, never indexed by content search. */
export function lockedArticles(view:KnowledgeView){return articles.filter(a=>!canRead(view,a.id))}
export function validateKnowledgeCoverage(){
 const errors:string[]=[];
 for(const a of articles){if(!articleLevel(a.id))errors.push("Missing level: "+a.id);for(const id of a.related)if(!articleById(id))errors.push("Unknown related concept: "+id)}
 for(const g of requirements)for(const id of members(g)){
  const rank=g.career==="Intern"?1:g.career==="Junior"?2:3;
  const audit=assignmentReading[id],topics=audit?.required;
  if(!audit||!topics?.length||audit.starred.length<3||audit.starred.length>5||!audit.tools.length)errors.push("Missing or excessive reading: "+id);
  if(audit&&audit.starred.some(t=>!topics?.includes(t)))errors.push("Star not in prerequisite audit: "+id);
  if(topics&&new Set(topics).size!==topics.length)errors.push("Duplicate prerequisite: "+id);
  for(const topic of topics??[])if(!articleById(topic)||!articleLevel(topic)||articleLevel(topic)!>rank)errors.push("Unavailable prerequisite: "+id+"/"+topic);
 }
 return errors;
}
