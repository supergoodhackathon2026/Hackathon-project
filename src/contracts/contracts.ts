import {canStartPaid,type PuzzleProgress} from "../puzzle/rules";
import { careerRank, jobs, type Career, type JobDefinition } from "../jobs";

// Use only shared campaign fields; never hold another wallet or job completion list.
export type ContractJob = Pick<JobDefinition, "id" | "title" | "company" | "briefing" | "career" | "prerequisites" | "maxReward" | "partialRate" | "failureRate" | "tiers">;
export type ContractContext = {
  mode?:"campaign"|"developer";
  career: Career; reputation: number; balance: number; completed: readonly string[];
  status: "available" | "active" | "result"; result: { tier: string } | null;
  activeJobId: string | null; attempt: number; puzzle?:PuzzleProgress;
};
export type Company = {
  id: string; name: string; description: string; minimumCareer: Career;
  minimumReputation: number; baseBps: number; bonusBpsPerReputation: number;
};
export const companies: readonly Company[] = [
  { id: "fieldstone", name: "Fieldstone Cyber Services", description: "Practical incident support for local organizations.", minimumCareer: "Intern", minimumReputation: 0, baseBps: 10500, bonusBpsPerReputation: 20 },
  { id: "silverline", name: "Silverline Risk Partners", description: "Specialist investigations for clients that value reliable reports.", minimumCareer: "Intern", minimumReputation: 5, baseBps: 11500, bonusBpsPerReputation: 30 },
  { id: "summit", name: "Summit Assurance Group", description: "Premium privacy and incident-response engagements.", minimumCareer: "Junior", minimumReputation: 12, baseBps: 12500, bonusBpsPerReputation: 40 },
];
export const termsVersion = 1 as const;
const directId = "direct";
export type Offer = {
  id: string; jobId: string; jobTitle: string; companyId: string; companyName: string;
  description: string; minimumCareer: Career; minimumReputation: number;
  maxReward: number; baseReward: number; direct: boolean;
  eligible: boolean; reason: string | null;
};
export type AcceptedContract = {
  termsVersion: typeof termsVersion; offerId: string; jobId: string; companyId: string;
  companyName: string; maxReward: number; reputationAtAcceptance: number; initialAttempt: number;
};
export type ContractState = { accepted: AcceptedContract | null; declined: string[] };
export type ContractAction =
  | { type: "acceptContract"; jobId: string; offerId: string; quotedMaxReward: number }
  | { type: "declineContract"; jobId: string; offerId: string };

export function initialContracts(): ContractState { return { accepted: null, declined: [] }; }
const rank = careerRank;
const validRep = (rep: number) => Number.isInteger(rep) && rep >= 0 && rep <= 100;
const validAmount = (n: number) => Number.isSafeInteger(n) && n > 0;
const offerId = (jobId: string, companyId: string) => encodeURIComponent(jobId) + "/" + companyId;

export function validateCompanies(config: readonly Company[]): readonly Company[] {
  const seen = new Set<string>();
  for (const c of config) {
    if (!/^[a-z0-9-]+$/.test(c.id) || c.id === directId || seen.has(c.id) ||
      typeof c.name !== "string" || !c.name.trim() || typeof c.description !== "string" || !c.description.trim() ||
      rank(c.minimumCareer) < 0 || !validRep(c.minimumReputation) ||
      !Number.isSafeInteger(c.baseBps) || c.baseBps < 10000 ||
      !Number.isSafeInteger(c.bonusBpsPerReputation) || c.bonusBpsPerReputation < 0 ||
      c.baseBps + 100 * c.bonusBpsPerReputation > 20000)
      throw Error("Invalid company configuration: " + c.id);
    seen.add(c.id);
  }
  return config;
}
validateCompanies(companies);

export function canSelectJob(context: ContractContext, jobId: string, catalog: readonly ContractJob[] = jobs): boolean {
  if(context.puzzle){const job=catalog.find(j=>j.id===jobId);return !!job&&validRep(context.reputation)&&validAmount(job.maxReward)&&Number.isSafeInteger(context.attempt)&&context.attempt>=0&&canStartPaid({...context,puzzle:context.puzzle},jobId);}
  if (!validRep(context.reputation) || !Number.isSafeInteger(context.balance) || context.balance <= 0 ||
    !Number.isSafeInteger(context.attempt) || context.attempt < 0 || rank(context.career) < 0 ||
    context.status === "active" || (context.status === "result" && (!context.result || context.result.tier === "Failed")) ||
    (context.status !== "available" && context.status !== "result")) return false;
  const job = catalog.find(j => j.id === jobId);
  return !!job && rank(job.career) >= 0 && rank(job.career) <= rank(context.career) &&
    !context.completed.includes(job.id) && job.prerequisites.every(id => context.completed.includes(id)) &&
    validAmount(job.maxReward);
}

// Integer basis points make quote rounding explicit and deterministic. The direct
// campaign route never changes the authored maximum or depends on reputation.
function quote(job: ContractJob, company: Company | null, reputation: number): number {
  if (!validRep(reputation) || !validAmount(job.maxReward)) throw Error("Invalid reward input");
  if (!company) return job.maxReward;
  const bps = company.baseBps + company.bonusBpsPerReputation * reputation;
  const product = job.maxReward * bps;
  if (!Number.isSafeInteger(product)) throw Error("Contract reward overflow");
  return Math.round(product / 10000);
}
function makeOffer(job: ContractJob, company: Company | null, context: ContractContext): Offer {
  const minimumCareer = company && rank(company.minimumCareer) > rank(job.career) ? company.minimumCareer : job.career;
  const minimumReputation = company?.minimumReputation ?? 0;
  const reason = rank(context.career) < rank(minimumCareer) ? "Requires " + minimumCareer :
    context.reputation < minimumReputation ? "Requires reputation " + minimumReputation : null;
  return {
    id: offerId(job.id, company?.id ?? directId), jobId: job.id, jobTitle: job.title,
    companyId: company?.id ?? directId, companyName: company?.name ?? job.company,
    description: company?.description ?? "Original campaign assignment. Always available when the job is unlocked.",
    minimumCareer, minimumReputation, maxReward: quote(job, company, context.reputation),
    baseReward: job.maxReward, direct: !company, eligible: reason === null, reason,
  };
}

// Include locked optional bids for transparent requirements. Only campaign-eligible
// jobs appear, and declining optional offers never removes the direct route.
export function listOffers(context: ContractContext, state: ContractState,
    catalog: readonly ContractJob[] = jobs, config: readonly Company[] = companies): Offer[] {
  validateCompanies(config);
  if (state.accepted) return [];
  return catalog.filter(j => canSelectJob(context, j.id, catalog))
    .flatMap(j => [makeOffer(j, null, context), ...config.map(c => makeOffer(j, c, context))])
    .filter(o => o.direct || !state.declined.includes(o.id));
}
export function generateOffers(context: ContractContext, state: ContractState,
    catalog: readonly ContractJob[] = jobs, config: readonly Company[] = companies): Offer[] {
  return listOffers(context, state, catalog, config).filter(o => o.eligible);
}

export function transitionContracts(state: ContractState, context: ContractContext, action: ContractAction,
    catalog: readonly ContractJob[] = jobs, config: readonly Company[] = companies): ContractState {
  if (!action || (action.type !== "acceptContract" && action.type !== "declineContract")) return state;
  const offer = generateOffers(context, state, catalog, config)
    .find(o => o.id === action.offerId && o.jobId === action.jobId);
  if (!offer) return state;
  if (action.type === "declineContract") {
    if (offer.direct) return state;
    return { ...state, declined: [...state.declined, offer.id] };
  }
  // Recheck the exact displayed quote; stale UI cannot silently accept a changed price.
  if (action.quotedMaxReward !== offer.maxReward || !Number.isSafeInteger(context.attempt + 1)) return state;
  return { ...state, accepted: {
    termsVersion, offerId: offer.id, jobId: offer.jobId, companyId: offer.companyId,
    companyName: offer.companyName, maxReward: offer.maxReward,
    reputationAtAcceptance: context.reputation, initialAttempt: context.attempt + 1,
  } };
}

// The caller MUST atomically start the selected job using the existing reducer.
// The accepted snapshot is bound to that job across failed attempts and retries.
export function isBound(accepted: AcceptedContract, context: ContractContext): boolean {
  return accepted.jobId === context.activeJobId && (context.mode==="developer"||!context.completed.includes(accepted.jobId)) &&
    Number.isSafeInteger(context.attempt) && context.attempt >= accepted.initialAttempt &&
    (context.status === "active" || (context.status === "result" && context.result?.tier === "Failed"));
}

// Calculate a replacement settlement, not an additional bonus transaction.
// Failed-report penalties intentionally retain the original authored maximum.
// Successful/partial payouts use the accepted maximum and existing scoring rules.
export type SettlementPolicy = { kind: "patching"; mistakes: number; penalty: number };
export function calculateReward(job: ContractJob, accepted: AcceptedContract | null, score: number, tier: string, policy?: SettlementPolicy): number {
  if (!Number.isInteger(score) || score < 0 || score > 100 ||
      job.tiers.find(t => score >= t.minimum)?.name !== tier ||
      !validAmount(job.maxReward) || (accepted && (accepted.jobId !== job.id || !validAmount(accepted.maxReward))))
    throw Error("Invalid contract settlement");
  if (tier === "Failed") return Math.round(-job.maxReward * job.failureRate);
  const maximum = accepted?.maxReward ?? job.maxReward;
  if (policy?.kind === "patching") {
    if (!Number.isSafeInteger(policy.mistakes) || policy.mistakes < 0 ||
        !Number.isSafeInteger(policy.penalty) || policy.penalty < 0 ||
        !Number.isSafeInteger(policy.penalty * policy.mistakes)) throw Error("Invalid patching settlement");
    return Math.max(0, maximum - policy.penalty * policy.mistakes);
  }
  return Math.round(maximum * (tier === "Partial" ? job.partialRate : score / 100));
}
export function settlementForReport(state: ContractState, context: ContractContext, job: ContractJob,
    attempt: number, score: number, tier: string, policy?: SettlementPolicy): number | null {
  if (context.balance <= 0 || context.status !== "active" || context.activeJobId !== job.id ||
      context.attempt !== attempt || (context.mode!=="developer"&&context.completed.includes(job.id)) ||
      (state.accepted && !isBound(state.accepted, context))) return null;
  return calculateReward(job, state.accepted, score, tier, policy);
}

// Call only after the authoritative reducer has settled the existing report
// transaction and updated completion. Failed reports keep the accepted terms.
export function afterReport(state: ContractState, before: ContractContext, after: ContractContext,
    jobId: string, attempt: number): ContractState {
  if (before.status !== "active" || before.activeJobId !== jobId || before.attempt !== attempt ||
    before.completed.includes(jobId) || after.status !== "result" || after.result?.tier === "Failed" ||
    !after.result || after.activeJobId !== jobId || after.attempt !== attempt || !after.completed.includes(jobId) ||
    (state.accepted && !isBound(state.accepted, before))) return state;
  const declined = state.declined.filter(id => !id.startsWith(encodeURIComponent(jobId) + "/"));
  return state.accepted || declined.length !== state.declined.length ? { accepted: null, declined } : state;
}

export type SerializedContracts = { version: 1; state: ContractState };
export function serializeContracts(state: ContractState): SerializedContracts {
  return { version: 1, state: { accepted: state.accepted ? { ...state.accepted } : null, declined: [...state.declined] } };
}
// For a snapshot-based adapter only. The live game should replay validated
// contract actions in its existing journal rather than store a second save.
export function restoreContracts(value: unknown, context: ContractContext,
    catalog: readonly ContractJob[] = jobs, config: readonly Company[] = companies): ContractState {
  validateCompanies(config);
  const saved = value as SerializedContracts;
  if (!saved || saved.version !== 1 || !saved.state || !Array.isArray(saved.state.declined))
    throw Error("Unsupported contract save");
  const { accepted, declined } = saved.state;
  const known = new Set(catalog.flatMap(j => config.map(c => offerId(j.id, c.id))));
  if (new Set(declined).size !== declined.length || declined.some(id => !known.has(id)))
    throw Error("Invalid declined offer IDs");
  if (accepted !== null) {
    if (!accepted || accepted.termsVersion !== termsVersion || !validRep(accepted.reputationAtAcceptance) ||
        !Number.isSafeInteger(accepted.initialAttempt) || accepted.initialAttempt < 1 || !isBound(accepted, context))
      throw Error("Invalid accepted contract");
    const job = catalog.find(j => j.id === accepted.jobId);
    const company = config.find(c => c.id === accepted.companyId);
    if (!job || (accepted.companyId !== directId && !company) || declined.includes(accepted.offerId) ||
      rank(job.career) < 0 || rank(context.career) < rank(job.career) ||
      !job.prerequisites.every(id => context.completed.includes(id)))
      throw Error("Unknown or ineligible accepted contract");
    const historic = makeOffer(job, company ?? null, { ...context, reputation: accepted.reputationAtAcceptance });
    if (!historic.eligible || historic.id !== accepted.offerId || historic.companyName !== accepted.companyName ||
        historic.maxReward !== accepted.maxReward)
      throw Error("Contract terms do not match the accepted quote");
  }
  return { accepted: accepted ? { ...accepted } : null, declined: [...declined] };
}
