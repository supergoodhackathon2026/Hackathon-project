import type {DebriefHistory} from "./model";
import {reportObjectives,servicesFromReport} from "./model";
import {sideJobFor} from "../operations/side-jobs";
import type {Result} from "../game";

type Guide={problem:string;next:string};
const guides:Readonly<Record<string,Guide>>={
 "nd-014":{problem:"An unfamiliar overnight session and an exposed credential put route-planning data and legitimate user access at risk.",next:"Compare issued sessions with owner-approved devices before changing credentials; check trusted access and recovery separately after containment."},
 "network-021":{problem:"Guest wireless access shared a trust boundary with business inventory, allowing traffic that should have been separated.",next:"Inspect the network boundary, then test both restricted paths and required business paths before filing."},
 "personal-033":{problem:"A lost device, outdated recovery channel and excessive application access exposed a personal mailbox.",next:"Review trusted devices and application permissions individually; use the smallest approved grant and confirm recovery access."},
 "breach-047":{problem:"An unexpected customer-data export was linked to disputed account activity. The assignment required evidence-based containment without disrupting dispatch.",next:"Preserve records before remediation, compare session and request identifiers, and verify containment and dispatch continuity separately."},
 "patching-052":{problem:"The business fleet contained software with known vulnerabilities alongside software that did not require a security update.",next:"Compare installed versions with advisories before deploying, then verify every device; avoid unneeded or unapproved releases."},
 "university-061":{problem:"Disputed support activity and an external research transfer threatened academic systems; essential backups and exams also needed attention.",next:"Correlate independent records, isolate only affected access, and check service dependencies and recovery before filing."},
 "ai-073":{problem:"An automation worker could send unapproved external deliveries while legitimate drafting and indexing shared its runtime.",next:"Inspect dependencies and permissions before containment; verify legitimate processes and approval controls independently."}
};
const why:Readonly<Record<string,string>>={
 "Unrecognized device has no access":"Revoking a session blocks its existing access independently of a password change.",
 "Verified devices retain access":"Trusted devices need to remain usable; an indiscriminate revocation can cause unnecessary disruption.",
 "Owner controls account recovery":"An owner-approved recovery channel helps prevent repeated account takeover.",
 "Exposed credential rotated":"A rotated credential prevents continued use of the exposed credential; existing sessions still need separate review.",
 "Mailbox requires strong authentication":"Strong authentication limits the risk of a stolen password alone.",
 "Retired app has no grant":"Removing obsolete grants reduces the permissions an unused application can exercise.",
 "Approved calendar sync works":"A legitimate application should retain only the access it needs.",
 "Wireless access point inspected":"Understanding the connected boundary prevents applying a policy to the wrong path.",
 "Guests use a separate segment":"Segmentation establishes a boundary at which access policy can be enforced.",
 "Guest inventory probe blocked":"A denied probe confirms the restricted path is blocked in the simulation.",
 "Staff inventory probe delivered":"Preserving staff inventory access avoids interrupting the business.",
 "Visitor web probe delivered":"Guest restrictions need not remove unrelated internet access.",
 "Incident evidence preserved":"Preserved snapshots make findings reviewable after containment.",
 "Chronology matches the linked incident":"Ordering correlated records helps distinguish the sequence of observed events from assumptions.",
 "Compromised endpoint isolated":"Targeted isolation reduces ongoing exposure without shutting down unrelated systems.",
 "Unauthorized session revoked":"Session revocation removes existing access associated with the disputed session.",
 "Dispatch routing remains available":"Dispatch depends on its routing service to schedule deliveries.",
 "Lab console inspected":"Endpoint inspection establishes which management system needs attention.",
 "External transfer blocked":"A targeted transfer policy limits further unauthorized external delivery.",
 "Institutional backup available":"Approved backups support continuity and recovery.",
 "Exams available":"Restoring required teaching services reduces the impact of incident response.",
 "Unsafe outbound process suspended":"Stopping the unsafe worker limits new unapproved delivery attempts.",
 "Approved drafting and indexing available":"Checking dependencies protects legitimate work during containment.",
 "External delivery permission removed":"Least privilege reduces the ability to perform sensitive actions without authorization.",
 "Human approval required":"A human review gate limits autonomous sensitive delivery.",
 "Unapproved queue contained":"Holding unapproved items prevents their release while retaining audit context."
};
export const objectiveLesson=(label:string)=>why[label];
export type ReviewOverview={problem:string;outcome:string;security:string;continuity:string;recovery:string;next:string;};
export function reviewOverview(jobId:string,result:Result,history?:DebriefHistory):ReviewOverview{
 const side=result.scenarioVersion===2?sideJobFor(jobId,2):undefined;
 const guide=side?{problem:side.ticket.briefing,next:side.lessons.join(" ")}:guides[jobId], objectives=reportObjectives(result), services=servicesFromReport(jobId,result);
 const passed=objectives?.filter(o=>o.achieved).length??0, total=objectives?.length??0;
 const disruptions=services.filter(s=>s.status==="unresolved").length;
 const recovered=history?.mistakes.filter(m=>m.status==="recovered").length??0;
 const unresolved=history?.mistakes.filter(m=>m.status==="unresolved").length??0;
 const prevented=history?.mistakes.filter(m=>m.status==="prevented").length??0;
 return {
  problem:guide?.problem??"Assignment-specific context unavailable.",
  outcome:result.tier==="Exceptional"?"Excellent filed outcome":result.tier==="Failed"?"Unresolved assignment":result.tier==="Partial"?"Partial remediation":result.tier==="Successful"?"Successful filed outcome":"Filed outcome",
  security:total?passed+" of "+total+" filed checks passed"+(passed<total?"; "+(total-passed)+" remain unresolved.":"."):history?.patch?history.patch.verified+" devices recorded as verified; "+history.patch.rejected+" rejected deployments.":"Detailed objective results unavailable; use the filed outcome.",
  continuity:services.length?disruptions?disruptions+" required service checks unresolved; business continuity is not fully confirmed.":"All "+services.length+" recorded service checks passed at filing.":"Separate service checks unavailable.",
  recovery:history?recovered||unresolved||prevented?recovered+" recovered, "+unresolved+" unresolved, "+prevented+" rejected observations in the available history.":"No supported mistake observations identified.":"Action history unavailable; recovery cannot be established.",
  next:(total&&passed<total?"Address unresolved filed checks before the next submission. ":recovered||prevented?"Use the recorded corrections to avoid repeating these mistakes. ":"")+(guide?.next??"Review the assignment requirements and verify the resulting state.")
 };
}
