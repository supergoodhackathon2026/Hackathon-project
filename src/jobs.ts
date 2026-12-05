import northline from "./access-case.json";
import network from "./network-case.json";
import personal from "./personal-case.json";
import breach from "./breach-case.json";

export const careers = [
  { name: "Intern", completedRequired: 2 },
  { name: "Junior", completedRequired: null },
] as const;
export type Career = (typeof careers)[number]["name"];
export type Tier = { name: string; minimum: number; reputation: number };
export type JobDefinition = {
  id: string; title: string; company: string; career: Career;
  difficulty: string; briefing: string; instructions: string; date: string;
  kind: "investigation"; concepts: string[]; prerequisites: string[];
  reportInstructions: string;
  records: { id: string; source: string; time: string; title: string; detail: string }[];
  questions: { id: string; label: string; options: string[]; answer: string; points: number; reason: string }[];
  citations: string[]; citationPoints: number;
  hints: { price: number; text: string }[];
  maxReward: number; partialRate: number; failureRate: number; tiers: Tier[];
};

// The original content is unchanged. Metadata supplies the catalog contract.
export const job: JobDefinition = {
  ...northline, career: "Intern", kind: "investigation",
  concepts: ["authentication", "session correlation"], prerequisites: [],
  reportInstructions: "Identify the session and its impact. Pin two supporting records at the evidence desk.",
};
const second: JobDefinition = {
  ...network, career: "Intern", kind: "investigation",
  concepts: ["network segmentation", "access policy"], prerequisites: [job.id],
};

const third: JobDefinition = {
  ...personal, career: "Junior", kind: "investigation",
  concepts: ["multi-factor authentication", "passkeys", "least privilege", "third-party app permissions"],
  prerequisites: [second.id],
};
const fourth: JobDefinition = {
  ...breach, career: "Junior", kind: "investigation",
  concepts: ["identity audit correlation", "data exposure", "incident containment", "evidence preservation"],
  prerequisites: [third.id],
};

const unique = (ids: string[]) => new Set(ids).size === ids.length;
const integer = (n: number) => Number.isSafeInteger(n) && n >= 0;
const nonempty = (s: string) => typeof s === "string" && s.trim().length > 0;
export function validateJobs(definitions: readonly JobDefinition[]): readonly JobDefinition[] {
  if (!Array.isArray(definitions as unknown) || !definitions.length ||
      !unique(definitions.map(j => j.id))) throw Error("Invalid or duplicate job IDs");
  const seen = new Set<string>();
  for (const j of definitions) {
    if (!nonempty(j.id) || !nonempty(j.title) || !nonempty(j.company) ||
        !nonempty(j.briefing) || !nonempty(j.instructions) ||
        !nonempty(j.reportInstructions) || !nonempty(j.date) ||
        !nonempty(j.difficulty) || !j.concepts.length || !j.concepts.every(nonempty) ||
        j.kind !== "investigation" || !careers.some(c => c.name === j.career) ||
        !unique(j.prerequisites) || !j.prerequisites.every(id => seen.has(id)) ||
        j.prerequisites.some(id => careerRank(definitions.find(d => d.id === id)!.career) > careerRank(j.career)))
      throw Error("Invalid job metadata or prerequisite order: " + j.id);
    if (!j.records.length || !unique(j.records.map(r => r.id)) ||
        !j.records.every(r => [r.id,r.source,r.time,r.title,r.detail].every(nonempty)) ||
        !j.questions.length || !unique(j.questions.map(q => q.id)) ||
        !j.questions.every(q => nonempty(q.id) && nonempty(q.label) && nonempty(q.reason) &&
          q.options.length >= 2 && q.options.every(nonempty) && unique(q.options) &&
          q.options.includes(q.answer) && integer(q.points)) ||
        !j.citations.length || !unique(j.citations) ||
        !j.citations.every(id => j.records.some(r => r.id === id)) ||
        !integer(j.citationPoints) ||
        j.questions.reduce((sum,q) => sum + q.points, 0) + j.citations.length * j.citationPoints !== 100)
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
    if (![...j.questions.map(q => q.answer), ...j.citations].every(value => finalHint.includes(value.toLowerCase())))
      throw Error("Final hint does not contain the authored solution: " + j.id);
    seen.add(j.id);
  }
  return definitions;
}
export const careerRank = (career: Career) => careers.findIndex(c => c.name === career);
export const jobs = validateJobs([job, second, third, fourth]);
export const findJob = (id: string | null) => jobs.find(j => j.id === id);

export function careerFor(completed: readonly string[], catalog: readonly JobDefinition[] = jobs): Career {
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
  catalog: readonly JobDefinition[] = jobs,
) {
  return state.balance <= 0 ? [] : catalog.filter(j =>
    !state.completed.includes(j.id) && careerRank(j.career) <= careerRank(state.career) &&
    j.prerequisites.every(id => state.completed.includes(id)));
}
