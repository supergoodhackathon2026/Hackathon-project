import type {TicketGuidanceProps} from "./TicketGuidance";

/** Investigation cues only. No solution values, progress, registrations or action dispatch. */
const cues:Readonly<Record<string,string>>={
 "nd-014":"Compare the reported sign-in with authentication records, recognized devices and active sessions. Consider the account owner's continuing access.",
 "network-021":"Compare the network map, device inventory and connectivity checks with the staff and visitor service requirements.",
 "personal-033":"Compare device and session activity with the owner's account requirements. Review recovery settings and connected application privileges.",
 "breach-047":"Compare original evidence, timestamps and access records. Consider the affected services before applying containment.",
 "patching-052":"Compare installed software versions, security advisories and release notes. Consider whether a change is needed before deploying anything.",
 "university-061":"Compare audit evidence and network service paths with research, archive and teaching requirements.",
 "ai-073":"Compare process status, dependencies, permissions and audit records with the approved automation workflow.",
 "side-account-recovery":"Compare sign-in and account records with the client's authorization evidence. Consider how legitimate access and authentication should work.",
 "side-basic-connectivity":"Compare device and port information, network paths and service status. Distinguish an access-path problem from a service problem.",
 "side-folder-permissions":"Compare current grants with the documented duties and access requests. Consider the minimum access each role needs.",
 "side-service-configuration":"Compare maintenance records, process status and application dependencies with the client's service requirements.",
 "side-network-outage":"Compare maintenance evidence, connectivity checks and service paths with authorized clinical access requirements.",
 "side-app-dependency":"Compare migration evidence, process dependencies and service identities with authorized workloads and their access requirements.",
};

/** A cue never overrides verification/submission guidance or invents progress. */
export function assignmentCue(jobId:string|undefined,context:TicketGuidanceProps["context"],scenarioVersion:1|2=1):string|undefined{
 if(!jobId||(context!=="investigate"&&context!=="interpret"))return undefined;
 const revised:Record<string,string>={"side-basic-connectivity":"Compare the affected wired client with a working client and the maintenance closeout.","side-network-outage":"Compare the request and return paths and provider status with the working central reception.","side-app-dependency":"Compare all prerequisite statuses and the approved input and output permissions."};
 return scenarioVersion===2&&Object.hasOwn(revised,jobId)?revised[jobId]:Object.prototype.hasOwnProperty.call(cues,jobId)?cues[jobId]:undefined;
}
