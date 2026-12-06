import {sideJobs} from "./operations/side-jobs";
import { job as patchConfig, type JobConfig } from "./simulations/patching/model";
import northline from "./access-case.json";
import network from "./network-case.json";
import personal from "./personal-case.json";
import breach from "./breach-case.json";
import university from "./university-case.json";
import ai from "./ai-case.json";

export const careers = [
  { name: "Intern", completedRequired: 2 },
  { name: "Junior", completedRequired: 3 },
  { name: "Senior Analyst", completedRequired: null },
] as const;
export type Career = (typeof careers)[number]["name"];
export type Tier = { name: string; minimum: number; reputation: number };
type CommonJob = {
  id: string; title: string; company: string; career: Career;
  difficulty: string; briefing: string; instructions: string; date: string;
  concepts: string[]; prerequisites: string[];
  hints: { price: number; text: string }[];
  maxReward: number; partialRate: number; failureRate: number; tiers: Tier[];
};
export type InvestigationJob = CommonJob & {
  kind: "investigation";
  reportInstructions: string;
  records: { id: string; source: string; time: string; title: string; detail: string }[];
  questions: { id: string; label: string; options: string[]; answer: string; points: number; reason: string }[];
  citations: string[]; citationPoints: number;
};
export type SimulationJob = CommonJob & {kind:"simulation"; simulation:"patching"; config:JobConfig};
export type JobDefinition = InvestigationJob | SimulationJob;
export type OperationsJob=CommonJob & {kind:"operations"};
export type CampaignJobDefinition=JobDefinition|OperationsJob;

// The original content is unchanged. Metadata supplies the catalog contract.
export const job: InvestigationJob = {
  ...northline, career: "Intern", kind: "investigation",
  concepts: ["authentication", "session correlation"], prerequisites: [],
  reportInstructions: "Identify the session and its impact. Pin two supporting records at the evidence desk.",
};
const second: InvestigationJob = {
  ...network, career: "Intern", kind: "investigation",
  concepts: ["network segmentation", "access policy"], prerequisites: [job.id],
};

const third: InvestigationJob = {
  ...personal, career: "Junior", kind: "investigation",
  concepts: ["multi-factor authentication", "passkeys", "least privilege", "third-party app permissions"],
  prerequisites: [second.id],
};
const fourth: InvestigationJob = {
  ...breach, career: "Junior", kind: "investigation",
  concepts: ["identity audit correlation", "data exposure", "incident containment", "evidence preservation"],
  prerequisites: [third.id],
};

export const patching: SimulationJob = {
 id:"patching-052", title:"Security update rollout", company:"Local business", career:"Junior",
 difficulty:"Advanced", briefing:"Secure the business fleet by installing only required approved updates.",
 instructions:"Inspect, patch and verify each device.", date:"2026-12-05", kind:"simulation", simulation:"patching",
 concepts:["patch management","vulnerability remediation","verification"], prerequisites:[fourth.id],
 config:{...patchConfig,reward:1200,penalty:120,hints:patchConfig.hints.map((h,i)=>({...h,cost:[80,120,160,200][i]}))},
 hints:patchConfig.hints.map((h,i)=>({text:h.text,price:[80,120,160,200][i]})),
 maxReward:1200,partialRate:0.35,failureRate:0.3,tiers:fourth.tiers,
};
export const sixth: InvestigationJob = {
  ...university, career:"Senior Analyst", kind:"investigation",
  concepts:["session correlation","network segmentation","incident scope","targeted containment","recovery validation"],
  prerequisites:[patching.id],
};
export const seventh: InvestigationJob = {
  ...ai, career:"Senior Analyst", kind:"investigation",
  concepts:["configuration drift","workload identity","least privilege","policy enforcement","human approval","controlled recovery"],
  prerequisites:[sixth.id],
};
const unique = (ids: string[]) => new Set(ids).size === ids.length;
const integer = (n: number) => Number.isSafeInteger(n) && n >= 0;
const nonempty = (s: string) => typeof s === "string" && s.trim().length > 0;
export function validateJobs<T extends CampaignJobDefinition>(definitions: readonly T[]): readonly T[] {
  if (!Array.isArray(definitions as unknown) || !definitions.length ||
      !unique(definitions.map(j => j.id))) throw Error("Invalid or duplicate job IDs");
  const seen = new Set<string>();
  for (const j of definitions) {
    if (!nonempty(j.id) || !nonempty(j.title) || !nonempty(j.company) ||
        !nonempty(j.briefing) || !nonempty(j.instructions) ||
        !nonempty(j.date) ||
        !nonempty(j.difficulty) || !j.concepts.length || !j.concepts.every(nonempty) ||
        (j.kind !== "investigation" && j.kind !== "simulation" && j.kind !== "operations") || !careers.some(c => c.name === j.career) ||
        !unique(j.prerequisites) || !j.prerequisites.every(id => seen.has(id)) ||
        j.prerequisites.some(id => careerRank(definitions.find(d => d.id === id)!.career) > careerRank(j.career)))
      throw Error("Invalid job metadata or prerequisite order: " + j.id);
    if (j.kind === "investigation" && (!nonempty(j.reportInstructions) || !j.records.length || !unique(j.records.map(r => r.id)) ||
        !j.records.every(r => [r.id,r.source,r.time,r.title,r.detail].every(nonempty)) ||
        !j.questions.length || !unique(j.questions.map(q => q.id)) ||
        !j.questions.every(q => nonempty(q.id) && nonempty(q.label) && nonempty(q.reason) &&
          q.options.length >= 2 && q.options.every(nonempty) && unique(q.options) &&
          q.options.includes(q.answer) && integer(q.points)) ||
        !j.citations.length || !unique(j.citations) ||
        !j.citations.every(id => j.records.some(r => r.id === id)) ||
        !integer(j.citationPoints) ||
        j.questions.reduce((sum,q) => sum + q.points, 0) + j.citations.length * j.citationPoints !== 100))
      throw Error("Invalid objectives or evidence: " + j.id);
    if (!integer(j.maxReward) || j.maxReward === 0 ||
        ![j.partialRate,j.failureRate].every(n => Number.isFinite(n) && n >= 0 && n <= 1) ||
        j.tiers.length !== 4 || !j.tiers.every((t,i) =>
          t.name === ["Exceptional","Successful","Partial","Failed"][i] &&
          t.minimum === [95,80,60,0][i] && Number.isSafeInteger(t.reputation)) ||
        j.hints.length < 3 || j.hints.length > 5 ||
        !j.hints.every((h,i) => integer(h.price) && nonempty(h.text) &&
          (i === 0 || h.price >= j.hints[i-1].price)))
      throw Error("Invalid reward, tier or hint configuration: " + j.id);
    const finalHint = j.hints.at(-1)!.text.toLowerCase();
    if (j.kind === "investigation" && ![...j.questions.map(q => q.answer), ...j.citations].every(value => finalHint.includes(value.toLowerCase())))
      throw Error("Final hint does not contain the authored solution: " + j.id);
    if(j.kind==="simulation" && (j.simulation!=="patching" || !j.config.devices.length || !unique(j.config.devices.map(d=>d.id)) || j.config.devices.some(d=>!unique(d.patches.map(p=>p.id)) || (d.required!==null && !d.patches.some(p=>p.id===d.required && p.approved))) || j.config.reward!==j.maxReward || j.config.hints.length!==j.hints.length || j.config.hints.some((h,i)=>h.cost!==j.hints[i].price||h.text!==j.hints[i].text))) throw Error("Invalid simulation configuration");
    seen.add(j.id);
  }
  return definitions;
}
export const careerRank = (career: Career) => careers.findIndex(c => c.name === career);
export const jobs = validateJobs([job, second, third, fourth, patching, sixth, seventh]);
export const findJob = (id: string | null) => jobs.find(j => j.id === id);
export const puzzleJobs:readonly CampaignJobDefinition[]=validateJobs([...jobs,...sideJobs.map(s=>({
 id:s.id,title:s.title,company:s.company,career:s.career,difficulty:s.difficulty,briefing:s.brief,
 instructions:"Inspect the client records and tools, correct the configuration, verify, and file.",date:"2026-12-05",concepts:s.concepts,prerequisites:[],
 hints:s.hints.map((text,i)=>({text,price:s.proposedHintPrices[i]})),maxReward:s.proposedReward,partialRate:.35,failureRate:.15,tiers:job.tiers,kind:"operations" as const
}))]);
export const findCampaignJob=(id:string|null,rules?:2)=>rules===2?puzzleJobs.find(j=>j.id===id):findJob(id);

export function careerFor(completed: readonly string[], catalog: readonly CampaignJobDefinition[] = jobs): Career {
  let rank = 0;
  for (let i = 0; i < careers.length - 1; i++) {
    const required = careers[i].completedRequired;
    const count = catalog.filter(j => j.career === careers[i].name && completed.includes(j.id)).length;
    if (required === null || count < required) break;
    rank = i + 1;
  }
  return careers[rank].name;
}
export function eligibleJobs(
  state: { career: Career; completed: readonly string[]; balance: number },
  catalog: readonly CampaignJobDefinition[] = jobs,
) {
  return state.balance <= 0 ? [] : catalog.filter(j =>
    !state.completed.includes(j.id) && careerRank(j.career) <= careerRank(state.career) &&
    j.prerequisites.every(id => state.completed.includes(id)));
}
