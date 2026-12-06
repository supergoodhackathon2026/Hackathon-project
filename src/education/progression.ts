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
export const relevance:Readonly<Record<string,readonly string[]>>={
 "nd-014":["authentication","sessions","credentials","device-recognition","reading-logs","recovery","mfa"],
 "network-021":["ip","segments","vlan","firewall","rules","routing","availability"],
 "personal-033":["authentication","sessions","credentials","recovery","mfa","permissions","least-privilege"],
 "breach-047":["evidence","chronology","containment","isolation","exfiltration","integrity","availability"],
 "patching-052":["vulnerability","patching","versions","compatibility","verification"],
 "university-061":["routing","network-dependencies","isolation","firewall","evidence","containment","availability","incident-recovery"],
 "ai-073":["processes","dependencies","service-identities","permissions","approval","queue","human-oversight"],
 "side-account-recovery":["accounts","authentication","credentials","sessions","recovery","mfa","evidence"],
 "side-basic-connectivity":["ip","routing","segments","availability","verification","troubleshooting","evidence"],
 "side-folder-permissions":["authorization","permissions","least-privilege","service-identities","evidence","verification"],
 "side-service-configuration":["troubleshooting","compatibility","availability","processes","dependencies","evidence","verification"],
 "side-network-outage":["routing","network-dependencies","isolation","availability","recovery-planning"],
 "side-app-dependency":["processes","dependencies","service-identities","availability","verification"]
};
export type KnowledgeView=Readonly<{unlockedLevels:readonly Level[];jobId?:string;legacy?:boolean}>;
export const legacyKnowledge:KnowledgeView={unlockedLevels:[1,2,3],legacy:true};
/** Convert published authoritative knowledge metadata; never calculate promotion locally. */
export function knowledgeFromLevels(unlocked:readonly Career[],jobId?:string):KnowledgeView{
 return {unlockedLevels:([["Intern",1],["Junior",2],["Senior Analyst",3]] as const).filter(([rank])=>unlocked.includes(rank)).map(([,l])=>l),jobId};
}
export function knowledgeFor(puzzle:PuzzleProgress|undefined,jobId?:string):KnowledgeView{
 return puzzle?knowledgeFromLevels(knowledgeLevels(puzzle),jobId):{...legacyKnowledge,jobId};
}
export const canRead=(view:KnowledgeView,id:string)=>{const level=articleLevel(id);return level!==undefined&&view.unlockedLevels.includes(level)};
export const isRelevant=(view:KnowledgeView,id:string)=>!!view.jobId&&(relevance[view.jobId]??[]).includes(id);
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
  const topics=relevance[id];if(!topics?.length)errors.push("Missing relevance: "+id);
  for(const topic of topics??[])if(!articleById(topic)||!articleLevel(topic)||articleLevel(topic)!>rank)errors.push("Unavailable prerequisite: "+id+"/"+topic);
 }
 return errors;
}
