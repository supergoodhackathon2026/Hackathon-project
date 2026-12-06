import { describe, expect, it, vi } from "vitest";
import { applyTransaction, campaignComplete, evaluate, initial, job, jobs, transition, type Action, type State } from "./game";
import { careerFor, eligibleJobs, validateJobs, type JobDefinition, type InvestigationJob } from "./jobs";
import { key, migrate, newCampaign, readCampaign, restore } from "./save";

const second = jobs[1] as InvestigationJob;
function solve(definition: InvestigationJob, attempt: number): Action[] {
  const jobId = definition.id;
  return [
    { type: "start", jobId },
    ...definition.questions.map(q => ({ type: "answer" as const, jobId, id: q.id, value: q.answer })),
    ...definition.citations.map(id => ({ type: "pin" as const, jobId, id, pinned: true })),
    { type: "submit", jobId, attempt },
  ];
}
const play = (events: Action[], from = initial()) => events.reduce(transition, from);
const firstEvents = solve(job, 1);
const secondEvents = solve(second, 2);
const ids = (s: State) => eligibleJobs(s).map(j => j.id);

describe("career campaign", () => {
  it("unlocks the second job only after Northline and promotes after two unique completions", () => {
    const start = initial();
    expect(ids(start)).toEqual([job.id]);
    expect(transition(start, { type: "start", jobId: second.id })).toBe(start);
    const first = play(firstEvents);
    expect(first).toMatchObject({ career: "Intern", balance: 1400, completed: [job.id] });
    expect(ids(first)).toEqual([second.id]);
    expect(campaignComplete(first)).toBe(false);
    const done = play(secondEvents, first);
    expect(done).toMatchObject({ career: "Junior", balance: 1950, reputation: 16,
      completed: [job.id, second.id], activeJobId: second.id, attempt: 2 });
    expect(done.reports[job.id].score).toBe(100);
    expect(done.reports[second.id].score).toBe(100);
    expect(campaignComplete(done)).toBe(false);
    expect(ids(done)).toEqual(["personal-033"]);
    expect(careerFor([job.id, job.id])).toBe("Intern");
    expect(careerFor(["assistant-job", "other-unknown-job"])).toBe("Intern");
  });

  it("uses independent job prices, findings, citations and reward configuration", () => {
    const first = play([{ type: "start", jobId: job.id }, { type: "hint", jobId: job.id, index: 0 }]);
    expect(first.balance).toBe(975);
    const finished = play(firstEvents.slice(1), first);
    const active = transition(finished, { type: "start", jobId: second.id });
    expect(active).toMatchObject({ hints: 0, answers: {}, pins: [], result: null });
    const bought = transition(active, { type: "hint", jobId: second.id, index: 0 });
    expect(bought.balance).toBe(1340);
    expect(transition(bought, { type: "hint", jobId: second.id, index: 0 })).toBe(bought);
    expect(transition(bought, { type: "hint", jobId: job.id, index: 1 })).toBe(bought);
    expect(transition(bought, { type: "pin", jobId: second.id, id: "A3", pinned: true })).toBe(bought);
    expect(transition(bought, { type: "answer", jobId: second.id, id: "account", value: "m.vale" })).toBe(bought);
    expect(evaluate({}, [], second)).toMatchObject({ tier: "Failed", delta: -165 });
    const done = play(secondEvents.slice(1), bought);
    expect(done.balance).toBe(1890);
    expect(done.ledger.filter(t => t.id.endsWith("/hint/0")).map(t => t.amount)).toEqual([-25,-35]);
    expect(done.ledger.reduce((sum,t) => sum + t.amount, 0)).toBe(done.balance);
  });

  it("rejects duplicate starts, stale report submissions and replayed ledger IDs", () => {
    const first = play(firstEvents);
    expect(transition(first, firstEvents[0])).toBe(first);
    const filled = play(secondEvents.slice(0,-1), first);
    expect(transition(filled, firstEvents.at(-1)!)).toBe(filled);
    expect(transition(filled, { type: "submit", jobId: second.id, attempt: 1 })).toBe(filled);
    const done = transition(filled, secondEvents.at(-1)!);
    expect(transition(done, secondEvents.at(-1)!)).toBe(done);
    expect(transition(done, secondEvents[0])).toBe(done);
    expect(applyTransaction(done, done.ledger.at(-1)!)).toBe(done);
    expect(new Set(done.ledger.map(t => t.id)).size).toBe(done.ledger.length);
  });

  it("gates higher career jobs independently of reputation and respects bankruptcy", () => {
    const junior: JobDefinition = { ...second, id: "junior-fixture", career: "Junior",
      prerequisites: [], difficulty: "Advanced" };
    const catalog = validateJobs([...jobs, junior]);
    expect(eligibleJobs({ ...initial(), reputation: 100 } as State, catalog).map(j=>j.id)).not.toContain(junior.id);
    const done = play([...firstEvents, ...secondEvents]);
    expect(eligibleJobs(done, catalog).map(j=>j.id)).toEqual(["personal-033", junior.id]);
    expect(eligibleJobs({ ...done, balance: 0 }, catalog)).toEqual([]);
    expect(transition({ ...done, balance: 0 }, { type: "start", jobId: junior.id }).balance).toBe(0);
  });

  it("restores v2 multi-job state and rejects duplicated saved outcomes", () => {
    const events = [...firstEvents, secondEvents[0], { type: "hint" as const, jobId: second.id, index: 0 }, ...secondEvents.slice(1)];
    const saved = { ...newCampaign(1), events };
    expect(restore(JSON.parse(JSON.stringify(saved)))).toEqual(play(events));
    expect(restore(saved).career).toBe("Junior");
    expect(() => restore({ ...saved, events: [...events, secondEvents.at(-1)!] })).toThrow();
    const partial = { ...saved, events: events.slice(0, firstEvents.length + 2) };
    expect(restore(partial)).toMatchObject({ activeJobId: second.id, status: "active", hints: 1, career: "Intern" });
  });

  it("migrates v1 Northline saves without losing progress, balance, or identity", () => {
    const events = firstEvents.map(({jobId: _, ...event}) => event);
    const old = { version: 1, id: "old-campaign", events };
    const migrated = migrate(old);
    expect(migrated).toMatchObject({ version: 2, id: old.id });
    expect(migrated.events.every(a => a.jobId === job.id)).toBe(true);
    expect(restore(old)).toEqual(play(firstEvents));
    expect(restore({ ...migrated, events: [...migrated.events, ...secondEvents] }).career).toBe("Junior");
    vi.stubGlobal("localStorage", { getItem: (k: string) => k === key ? JSON.stringify(old) : null });
    try { expect(readCampaign()).toEqual({ campaign: migrated, warning: "" }); }
    finally { vi.unstubAllGlobals(); }
    expect(() => migrate({ ...old, events: [{ type: "start", jobId: second.id }] })).toThrow();
  });

  it("validates IDs, career and prerequisite order, evidence and scoring definitions", () => {
    expect(() => validateJobs([job, job])).toThrow();
    expect(() => validateJobs([second, job])).toThrow();
    expect(() => validateJobs([{ ...job, citations: ["missing"] }])).toThrow();
    expect(() => validateJobs([{ ...job, career: "Unknown" } as unknown as JobDefinition])).toThrow();
    expect(() => validateJobs([{ ...job, kind: "unsupported" } as unknown as JobDefinition])).toThrow();
    expect(() => validateJobs([{ ...job, citationPoints: 100 }])).toThrow();
    expect(() => validateJobs([{ ...job, hints: [{ price: -1, text: "Invalid" }, ...job.hints] }])).toThrow();
    for (const definition of jobs) {
      if(definition.kind!=="investigation")continue;
      const final = definition.hints.at(-1)!.text.toLowerCase();
      for (const value of [...definition.questions.map(q => q.answer), ...definition.citations])
        expect(final).toContain(value.toLowerCase());
    }
  });

  it("preserves paid hints across retries of the second job without awarding promotion for failure", () => {
    const first = play(firstEvents);
    const active = play([{ type: "start", jobId: second.id }, { type: "hint", index: 0, jobId: second.id }], first);
    const failed = play([
      ...second.questions.map(q => ({ type: "answer" as const, jobId: second.id, id: q.id, value: q.options.find(o=>o!==q.answer)! })),
      ...second.records.filter(r=>!second.citations.includes(r.id)).slice(0, second.citations.length).map(r=>({ type:"pin" as const, jobId:second.id, id:r.id, pinned:true })),
      {type:"submit", jobId:second.id, attempt:2}
    ], active);
    expect(failed).toMatchObject({ career: "Intern", balance: 1200, completed: [job.id], result: { tier: "Failed" } });
    const retry = transition(failed, { type: "retry", jobId: second.id });
    expect(retry).toMatchObject({ hints: 1, attempt: 3, status: "active" });
    expect(transition(retry, { type: "hint", jobId: second.id, index: 0 })).toBe(retry);
  });
});
