import { hire, advance, assignIdle, type WorkTime, type Assistant } from "./assistants";
import { awardCompletedPlaques, initialOffice, transitionOffice, type OfficeAction, type OfficeState } from "./office-state";
import { job, findJob, jobs, eligibleJobs, careerFor, type JobDefinition, type Career } from "./jobs";
export { job, jobs, eligibleJobs, careers, careerFor, findJob } from "./jobs";
export const money = (value: number) =>
  value.toLocaleString("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 0,
  });
// Unscoped actions are accepted only for the original Northline job for v1 compatibility.
// All new UI actions carry a job ID, preventing stale cross-job submissions and charges.
export type Action = (
  | WorkTime
  | OfficeAction
  | { type: "hire"; employeeId: string }
  | { type: "start" | "retry" }
  | { type: "answer"; id: string; value: string }
  | { type: "pin"; id: string; pinned: boolean }
  | { type: "hint"; index: number }
  | { type: "submit"; attempt: number }
) & { jobId?: string };
export type Transaction = { id: string; label: string; amount: number };
export type Result = { score: number; tier: string; delta: number; reputation: number };
export type State = {
  office: OfficeState;
  assistants: Assistant[];
  workTime: number;
  career: Career;
  balance: number;
  reputation: number;
  completed: string[];
  activeJobId: string | null;
  status: "available" | "active" | "result";
  // Globally increasing attempt ID; never reused when switching jobs.
  attempt: number;
  hints: number;
  answers: Record<string, string>;
  pins: string[];
  ledger: Transaction[];
  result: Result | null;
  reports: Record<string, Result>;
};
export function initial(): State {
  return {
    office: initialOffice(), assistants: [], workTime: 0, career: "Intern", balance: 1000, reputation: 0, completed: [],
    activeJobId: null, status: "available", attempt: 0, hints: 0,
    answers: {}, pins: [], ledger: [{ id: "opening", label: "Starting balance", amount: 1000 }],
    result: null, reports: {},
  };
}

// Only validated subsystem transitions should call this helper, with stable IDs.
// Future cosmetic, assistant and contract transactions share this same ledger.
export function applyTransaction(s: State, entry: Transaction): State {
  if (s.balance <= 0 || !entry.id || !Number.isSafeInteger(entry.amount) ||
      s.ledger.some(t => t.id === entry.id) ||
      !Number.isSafeInteger(s.balance + entry.amount) || s.balance + entry.amount < 0)
    return s;
  return { ...s, balance: s.balance + entry.amount, ledger: [...s.ledger, entry] };
}
export function evaluate(answers: State["answers"], pins: string[], definition: JobDefinition = job): Result {
  const points = definition.questions.reduce(
    (sum, q) => sum + (answers[q.id] === q.answer ? q.points : 0), 0,
  );
  const score = points + definition.citations.filter(id => pins.includes(id)).length * definition.citationPoints;
  const tier = definition.tiers.find(t => score >= t.minimum)!;
  const rate = tier.name === "Failed" ? -definition.failureRate :
    tier.name === "Partial" ? definition.partialRate : score / 100;
  return { score, tier: tier.name, delta: Math.round(definition.maxReward * rate), reputation: tier.reputation };
}
export function campaignComplete(s: State) {
  return jobs.every(j => s.completed.includes(j.id));
}
export function transition(s: State, a: Action): State {
  if (!a || typeof a !== "object" || s.balance <= 0) return s;
  if (a.type === "work") return advance(s, a);
  if (a.type === "hire") return hire(s, a.employeeId);
  if (a.type === "buyCosmetic" || a.type === "equipCosmetic" || a.type === "placePlaque" || a.type === "removePlaque")
    return transitionOffice(s, a, applyTransaction);
  const id = a.jobId === undefined ? job.id : a.jobId;
  const definition = findJob(id);
  if (!definition) return s;
  if (a.type === "start") {
    if (s.status === "active" || (s.status === "result" && s.result?.tier === "Failed") ||
        !eligibleJobs(s).some(j => j.id === id)) return s;
    return { ...s, activeJobId: id, status: "active", attempt: s.attempt + 1,
      answers: {}, pins: [], hints: 0, result: null };
  }
  if (s.activeJobId !== id || s.completed.includes(id)) return s;
  if (a.type === "retry" && s.status === "result" && s.result?.tier === "Failed")
    return { ...s, status: "active", attempt: s.attempt + 1, result: null };
  if (s.status !== "active") return s;
  switch (a.type) {
    case "answer": {
      const q = definition.questions.find(q => q.id === a.id);
      if (!q?.options.includes(a.value) || s.answers[q.id] === a.value) return s;
      return { ...s, answers: { ...s.answers, [q.id]: a.value } };
    }
    case "pin": {
      if (typeof a.pinned !== "boolean" || !definition.records.some(r => r.id === a.id) ||
          s.pins.includes(a.id) === a.pinned || (a.pinned && s.pins.length >= definition.citations.length)) return s;
      return { ...s, pins: a.pinned ? [...s.pins, a.id] : s.pins.filter(id => id !== a.id) };
    }
    case "hint": {
      const hint = definition.hints[a.index];
      if (s.hints !== a.index || !hint || hint.price > s.balance) return s;
      const next = applyTransaction(s, { id: id + "/hint/" + a.index,
        label: definition.title + " · Hint " + (a.index + 1), amount: -hint.price });
      return next === s ? s : { ...next, hints: s.hints + 1 };
    }
    case "submit": {
      if (s.attempt !== a.attempt ||
          !definition.questions.every(q => q.options.includes(s.answers[q.id])) ||
          s.pins.length !== definition.citations.length) return s;
      const scored = evaluate(s.answers, s.pins, definition);
      const amount = Math.max(-s.balance, scored.delta);
      const next = applyTransaction(s, { id: id + "/attempt/" + s.attempt,
        label: definition.title + " · " + scored.tier + " report", amount });
      if (next === s) return s;
      const result = { ...scored, delta: amount };
      const completed = result.tier === "Failed" ? s.completed : [...s.completed, id];
      return assignIdle({ ...next, status: "result", result, completed, career: careerFor(completed),
        office: result.tier === "Failed" ? s.office : awardCompletedPlaques(s.office, completed, definition.date),
        reports: { ...s.reports, [id]: result },
        reputation: Math.max(0, Math.min(100, s.reputation + result.reputation)) });
    }
    default: return s;
  }
}
