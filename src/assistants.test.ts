import { afterEach, describe, expect, it, vi } from "vitest";
import { employees, eligibleWork } from "./assistants";
import { initial, job, jobs, transition, type Action } from "./game";
import { newCampaign, recordAction, restore } from "./save";
import type { InvestigationJob } from "./jobs";
import { startWorkClock } from "./workClock";

const kit: Action = { type: "hire", employeeId: "kit" };
const dev: Action = { type: "hire", employeeId: "dev" };
const windowOf = (from: number, to: number): Action => ({ type: "work", from, to });
const promotion = jobs.filter((j): j is InvestigationJob => j.kind === "investigation" && j.career === "Intern").flatMap((j, index): Action[] => [
  { type: "start", jobId: j.id },
  ...j.questions.map(q => ({ type: "answer" as const, jobId: j.id, id: q.id, value: q.answer })),
  ...j.citations.map(id => ({ type: "pin" as const, jobId: j.id, id, pinned: true })),
  { type: "submit", attempt: index + 1, jobId: j.id },
]);
const staffed = [...promotion, kit, dev].reduce(transition, initial());
afterEach(() => vi.useRealTimers());

describe("assistant employment and work", () => {
  it("charges one purchase per named employee and rejects invalid or unaffordable hires", () => {
    const hired = transition(initial(), kit);
    expect(hired.balance).toBe(750);
    expect(transition(hired, kit)).toBe(hired);
    const poor = { ...hired, balance: 599 };
    expect(transition(poor, dev)).toBe(poor);
    expect(transition(hired, { type: "hire", employeeId: "unknown" })).toBe(hired);
    expect(transition(hired, dev).assistants).toHaveLength(2);
  });
  it("keeps early hires idle until promotion and selects only completed lower-tier jobs", () => {
    const intern = transition(initial(), kit);
    expect(intern.assistants[0].task).toBeNull();
    expect(transition(intern, windowOf(0, 1))).toBe(intern);
    expect(promotion.reduce(transition, intern).assistants[0].task?.jobId).toBe(job.id);
    const juniorJob = { ...job, career: "Junior" as const, id: "future" };
    expect(eligibleWork({...staffed, completed:[job.id,juniorJob.id]}, employees[1], [...jobs,juniorJob])).toEqual([job]);
  });
  it("settles independent deadlines once and rotates assignments without changing the player's report", () => {
    const junior = jobs.find(j => j.id === "personal-033")!;
    if (junior.kind !== "investigation") throw Error("Expected investigation");
    const start = transition(staffed,{type:"start", jobId:junior.id});
    const finding = junior.questions[0];
    const active = transition(start,{type:"answer", jobId:junior.id, id:finding.id, value:finding.answer});
    expect(active).toMatchObject({status:"active",activeJobId:junior.id,answers:{[finding.id]:finding.answer}});
    const before = transition(active,windowOf(0,39));
    expect(before.balance).toBe(active.balance);
    const fast = transition(before,windowOf(39,40));
    expect(fast.balance).toBe(active.balance + 40);
    expect(transition(fast,windowOf(39,40))).toBe(fast);
    expect(fast.assistants[1].task).toMatchObject({jobId:jobs[1].id, duration:50,reward:55});
    const both = transition(fast,windowOf(40,60));
    expect(both.balance).toBe(active.balance + 80);
    expect(both.assistants.map(a=>a.completedTasks)).toEqual([1,1]);
    for (const field of ["completed","career","reputation","reports","answers","attempt","status"] as const)
      expect(both[field]).toBe(active[field]);
    expect(new Set(both.ledger.map(t=>t.id)).size).toBe(both.ledger.length);
    const report: Action[] = [
      ...junior.questions.slice(1).map(q => ({type:"answer" as const, jobId:junior.id, id:q.id, value:q.answer})),
      ...junior.citations.map(id => ({type:"pin" as const, jobId:junior.id, id, pinned:true})),
      {type:"submit", jobId:junior.id, attempt:active.attempt},
    ];
    const filed = report.reduce(transition,both);
    expect(filed.completed).toEqual([...staffed.completed,junior.id]);
    expect(filed.balance).toBe(staffed.balance + 80 + junior.maxReward);
    expect(filed.ledger.reduce((sum,t) => sum+t.amount,0)).toBe(filed.balance);
  });
  it("restores compact mid-task progress and starts a fresh clock after closed time", () => {
    vi.useFakeTimers();
    let campaign = {...newCampaign(1), events:[...promotion,kit,dev]};
    let state = restore(campaign);
    function tick(from:number,to:number) {
      const event = windowOf(from,to);
      campaign = recordAction(campaign,state,event);
      state = transition(state,event);
    }
    let stop = startWorkClock(0,tick);
    vi.advanceTimersByTime(39000);
    stop();
    expect(campaign.events.filter(e=>e.type==="work")).toHaveLength(1);
    const raw=JSON.stringify(campaign);
    vi.advanceTimersByTime(86400000);
    state=restore(JSON.parse(raw));
    expect(state).toMatchObject({workTime:39,balance:staffed.balance});
    stop=startWorkClock(state.workTime,tick);
    vi.advanceTimersByTime(96000);
    stop();
    expect(state.assistants.map(w=>w.completedTasks)).toEqual([2,3]);
    expect(restore(campaign)).toEqual(state);
    expect(campaign.events.filter(e=>e.type==="work").length).toBeLessThan(10);
  });
  it("halts workers and rejects hires and stale payouts at bankruptcy", () => {
    const exact = transition({...staffed, assistants:[], ledger:initial().ledger, balance:250},kit);
    expect(exact.balance).toBe(0);
    const terminal = {...staffed,balance:0};
    expect(transition(terminal,windowOf(0,60))).toBe(terminal);
    expect(transition(terminal,dev)).toBe(terminal);
  });
});
