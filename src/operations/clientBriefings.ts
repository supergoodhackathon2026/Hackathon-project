import {sideJobs,sideJobFor} from "./side-jobs";
// Presentation-only ticket copy. Keep distinct from evaluator predicates and hint answers.
export type ClientBriefing = { briefing: string; requirements: readonly string[]; constraints: readonly string[]; objectives: readonly string[] };
export const clientBriefings: Record<string, ClientBriefing> = {
  ...Object.fromEntries(sideJobs.map(job=>[job.id,job.ticket])),
  "nd-014": {
    briefing: "Northline Dispatch reports an unrecognized after-hours sign-in to a route planning account.",
    requirements: ["Contain the unauthorized access and return the account to secure operation."],
    constraints: ["Keep verified employee and help desk access available."],
    objectives: ["Correlate authentication events with devices and active sessions.", "Review credential and recovery security."]
  },
  "network-021": {
    briefing: "Cedar Grove Books found that a visitor device could reach its inventory service.",
    requirements: ["Isolate customer wireless traffic from internal business resources."],
    constraints: ["Staff need inventory access; guests need public web access."],
    objectives: ["Inspect the topology and network boundaries.", "Review firewall rules and effective connectivity."]
  },
  "personal-033": {
    briefing: "Avery Marlowe reports a lost device and an outdated recovery address following a personal security review.",
    requirements: ["Protect the mailbox against unauthorized access and unnecessary application privileges."],
    constraints: ["The owner must retain account access and the approved calendar scheduler must continue working."],
    objectives: ["Review authentication, active sessions and recovery options.", "Assess which application grants remain appropriate."]
  },
  "breach-047": {
    briefing: "Harbor Vale Logistics is investigating an unexpected customer-data transfer associated with remote access.",
    requirements: ["Establish a defensible incident record and contain the compromised access."],
    constraints: ["Preserve evidence and keep dispatch routing available."],
    objectives: ["Correlate identity and transfer records.", "Reconstruct the timeline and assess endpoint and session containment."]
  },
  "university-061": {
    briefing: "Campus IT reports suspicious research-share activity. The exam service is stopped following emergency maintenance.",
    requirements: ["Contain unapproved transfers and restore the exam platform."],
    constraints: ["Preserve institutional backups and incident evidence."],
    objectives: ["Inspect the campus network and correlate incident records.", "Review endpoint access, transfer policy and service availability."]
  },
  "ai-073": {
    briefing: "An automation company reports external deliveries that bypassed its approval process.",
    requirements: ["Contain unapproved outbound activity and restore the intended review process."],
    constraints: ["Preserve internal indexing, draft creation and audit receipts."],
    objectives: ["Inspect process dependencies and permissions.", "Review the delivery policy and pending queue."]
  }
};
export const clientBriefingFor=(id:string,version:1|2=1):ClientBriefing|undefined=>sideJobFor(id,version)?.ticket??clientBriefings[id];
export const applicationDescriptions: Record<string,string> = {
  "Identity desk": "Inspect account records, authentication events, sessions and recovery controls.",
  "Network map": "Inspect devices, links and network segments.",
  "Firewall console": "Adjust network boundaries and access policies.",
  "Application grants": "Review authentication requirements and application access.",
  "Evidence vault": "Collect and preserve incident records.",
  "Response console": "Manage containment, service controls and incident chronology.",
  "Process manager": "Inspect running processes and service dependencies.",
  "Policy console": "Review permissions, approval policy and queued activity.",
  "Configuration console": "Inspect and adjust the simulated service configuration.",
  "Documentation": "Review general concepts and troubleshooting procedures.",
  "Client records": "Read the original client evidence and event records.",
  "Verify & file": "Run free checks. Filing incomplete work may incur a penalty.",
  "Supervisor hints": "Review purchased guidance or buy the next hint."
};
