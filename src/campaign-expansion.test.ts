import { describe, expect, it } from "vitest";
import { campaignComplete, evaluate, initial, transition, type Action, type State } from "./game";
import { careers, careerFor, eligibleJobs, findJob, jobs, validateJobs, type InvestigationJob } from "./jobs";
import { migrate, restore } from "./save";

const northline = findJob("nd-014") as InvestigationJob;
const network = findJob("network-021") as InvestigationJob;
const personal = findJob("personal-033") as InvestigationJob;
const breach = findJob("breach-047") as InvestigationJob;
const investigations = jobs.filter((j): j is InvestigationJob => j.kind==="investigation" && j.career!=="Senior Analyst");
const juniorJobs = [personal, breach];
const ids = (state: State) => eligibleJobs(state).map(j => j.id);
const play = (events: Action[], state = initial()) => events.reduce(transition, state);

const solutions = {
  "nd-014": { answers: { account: "m.vale", time: "02:14", action: "Export", file: "routes-q4.csv" }, pins: ["A3", "F2"] },
  "network-021": { answers: { service: "Inventory", rule: "Rule 17", correction: "Block guest-to-internal access" }, pins: ["L1", "R1"] },
  "personal-033": { answers: { "weak-auth": "Personal mail has MFA disabled", "unsafe-app": "DocSort Demo", "auth-fix": "Enable a passkey for personal mail", "permission-fix": "Revoke DocSort Demo access" }, pins: ["A1", "P1"] },
  "breach-047": { answers: { account: "l.mercer", "session-time": "02:11", dataset: "customer-contacts.csv", scope: "240 customer contact records delivered", containment: "Suspend l.mercer, revoke sessions, preserve logs and escalate" }, pins: ["I3", "D2"] },
} satisfies Record<string, { answers: Record<string, string>; pins: string[] }>;
function solution(job: InvestigationJob) {
  return solutions[job.id as keyof typeof solutions];
}
function solve(job: InvestigationJob, attempt: number): Action[] {
  const jobId = job.id;
  const { answers, pins } = solution(job);
  return [
    { type: "start", jobId },
    ...Object.entries(answers).map(([id, value]) => ({ type: "answer" as const, jobId, id, value })),
    ...pins.map(id => ({ type: "pin" as const, jobId, id, pinned: true })),
    { type: "submit", jobId, attempt },
  ];
}
const internEvents = [...solve(northline, 1), ...solve(network, 2)];
const thirdEvents = solve(personal, 3);
const fourthEvents = solve(breach, 4);
const juniorStart = () => play(internEvents);
const breachStart = () => play(thirdEvents, juniorStart());
const beforeJob = (job: InvestigationJob) => job.id === personal.id ? juniorStart() : breachStart();

describe("expanded four-job campaign", () => {
  it("keeps the original job identifiers, preserves the two-job promotion, and sequences both Junior jobs", () => {
    expect(investigations.map(j => j.id)).toEqual(["nd-014","network-021","personal-033","breach-047"]);
    expect(careers[0].completedRequired).toBe(2);
    const fresh = initial();
    expect(ids(fresh)).toEqual([northline.id]);
    const first = play(solve(northline, 1));
    expect(first).toMatchObject({ career: "Intern", balance: 1400, completed: [northline.id] });
    expect(ids(first)).toEqual([network.id]);
    const promoted = juniorStart();
    expect(promoted).toMatchObject({ career: "Junior", balance: 1950, reputation: 16, completed: [northline.id, network.id] });
    expect(ids(promoted)).toEqual([personal.id]);
    expect(campaignComplete(promoted)).toBe(false);
    const next = breachStart();
    expect(next).toMatchObject({ career: "Junior", balance: 2750, completed: [northline.id, network.id, personal.id] });
    expect(ids(next)).toEqual([breach.id]);
    expect(campaignComplete(next)).toBe(false);
    const done = play(fourthEvents, next);
    expect(done).toMatchObject({ career: "Junior", balance: 3850, reputation: 32, attempt: 4, completed: investigations.map(j=>j.id) });
    expect(careerFor(done.completed)).toBe("Junior");
    expect(ids(done)).toEqual(["patching-052"]);
    expect(campaignComplete(done)).toBe(false);
    for (const j of investigations) expect(done.reports[j.id]).toMatchObject({ score: 100, tier: "Exceptional", delta: j.maxReward });
    expect(done.ledger.reduce((sum,t)=>sum+t.amount,0)).toBe(done.balance);
    expect(new Set(done.ledger.map(t=>t.id)).size).toBe(done.ledger.length);
  });

  it("enforces Junior rank, prerequisites, and bankruptcy without relying on reputation", () => {
    const fresh = { ...initial(), reputation: 100 };
    const first = play(solve(northline, 1));
    for (const state of [fresh, first]) {
      for (const j of juniorJobs) {
        expect(ids(state)).not.toContain(j.id);
        expect(transition(state, { type: "start", jobId: j.id })).toBe(state);
      }
    }
    const promoted = juniorStart();
    expect(transition(promoted, { type: "start", jobId: breach.id })).toBe(promoted);
    // Isolate career eligibility from prerequisite eligibility.
    const wrongRank: State = { ...promoted, career: "Intern" };
    expect(ids(wrongRank)).not.toContain(personal.id);
    expect(transition(wrongRank, { type: "start", jobId: personal.id })).toBe(wrongRank);
    const bankrupt = { ...promoted, balance: 0 };
    expect(ids(bankrupt)).toEqual([]);
    expect(transition(bankrupt, { type: "start", jobId: personal.id })).toBe(bankrupt);
  });

  it("validates new content, independent authored solutions and increasing economic difficulty", () => {
    expect(validateJobs(jobs)).toEqual(jobs);
    expect(juniorJobs.map(j=>j.career)).toEqual(["Junior","Junior"]);
    expect(juniorJobs.map(j=>j.difficulty)).toEqual(["Intermediate","Advanced"]);
    expect(investigations.map(j=>j.maxReward)).toEqual([400,550,800,1100]);
    for (const [index,j] of investigations.entries()) {
      const { answers, pins } = solution(j);
      expect(Object.keys(answers)).toEqual(j.questions.map(q=>q.id));
      expect(pins).toEqual(j.citations);
      expect(j.hints.length).toBeGreaterThanOrEqual(3);
      expect(j.hints.length).toBeLessThanOrEqual(5);
      if (index > 0) {
        expect(j.maxReward).toBeGreaterThan(investigations[index-1].maxReward);
        for (let i=0;i<j.hints.length;i++) expect(j.hints[i].price).toBeGreaterThan(jobs[index-1].hints[i].price);
      }
      for (const [id,value] of Object.entries(answers)) {
        const q = j.questions.find(q=>q.id===id)!;
        expect(q.answer).toBe(value);
        expect(q.reason.trim().length).toBeGreaterThan(0);
        expect(j.hints.at(-1)!.text.toLowerCase()).toContain(value.toLowerCase());
      }
      for (const id of pins) {
        expect(j.records.some(r=>r.id===id)).toBe(true);
        expect(j.hints.at(-1)!.text).toContain(id);
      }
    }
    expect(personal.records.find(r=>r.id==="A1")?.detail).toContain("Multi-factor authentication: disabled");
    expect(personal.records.find(r=>r.id==="P1")?.detail).toContain("read all mail, read contacts");
    expect(breach.records.find(r=>r.id==="I3")?.detail).toContain("HV-29");
    expect(breach.records.find(r=>r.id==="D2")?.detail).toContain("240 rows delivered");
    expect(breach.records.find(r=>r.id==="D3")?.detail).toContain("zero rows transferred");
  });

  it.each(juniorJobs)("scores and settles $title deterministically", j => {
    const {answers,pins} = solution(j);
    expect(evaluate(answers,pins,j)).toMatchObject({score:100,tier:"Exceptional",delta:j.maxReward});
    expect(evaluate(answers,[],j)).toMatchObject({score:70,tier:"Partial",delta:Math.round(j.maxReward*0.35)});
    expect(evaluate(answers,pins.slice(0,1),j)).toMatchObject({score:85,tier:"Successful",delta:Math.round(j.maxReward*0.85)});
    expect(evaluate({},[],j)).toMatchObject({score:0,tier:"Failed",delta:-Math.round(j.maxReward*0.3)});
    const before = beforeJob(j);
    const actions = solve(j,before.attempt+1);
    const active = transition(before,actions[0]);
    expect(transition(active,actions.at(-1)!)).toBe(active);
    const complete = play(actions,before);
    expect(complete.balance).toBe(before.balance+j.maxReward);
    expect(transition(complete,actions.at(-1)!)).toBe(complete);
    expect(transition(complete,actions[0])).toBe(complete);
  });

  it.each(juniorJobs)("charges $title hints exactly once and never auto-submits", j => {
    const before = beforeJob(j);
    const attempt = before.attempt+1;
    const actions = solve(j,attempt);
    let current = transition(before, actions[0]);
    expect(transition(current,{type:"hint",jobId:j.id,index:1})).toBe(current);
    let cost=0;
    for (const [index,hint] of j.hints.entries()) {
      const action: Action = {type:"hint",jobId:j.id,index};
      const next = transition(current, action);
      cost += hint.price;
      expect(next.balance).toBe(before.balance-cost);
      expect(next.hints).toBe(index+1);
      expect(transition(next,action)).toBe(next);
      current=next;
    }
    expect(current.status).toBe("active");
    expect(current.completed).toEqual(before.completed);
    expect(current.result).toBeNull();
    expect(transition(current,{type:"hint",jobId:j.id,index:j.hints.length})).toBe(current);
    const done = play(actions.slice(1),current);
    expect(done.balance).toBe(before.balance-cost+j.maxReward);
    expect(done.ledger.filter(t=>t.id.startsWith(j.id+"/hint/"))).toHaveLength(j.hints.length);
  });

  it("applies a failed Junior report penalty and preserves hints on a retry", () => {
    const before = juniorStart();
    const events: Action[] = [
      {type:"start",jobId:personal.id},
      {type:"hint",jobId:personal.id,index:0},
      ...personal.questions.map(q=>({type:"answer" as const,jobId:personal.id,id:q.id,value:q.options.find(o=>o!==q.answer)!})),
      ...personal.records.filter(r=>!personal.citations.includes(r.id)).slice(0,2).map(r=>({type:"pin" as const,jobId:personal.id,id:r.id,pinned:true})),
      {type:"submit",jobId:personal.id,attempt:3},
    ];
    const failed = play(events,before);
    expect(failed).toMatchObject({career:"Junior",balance:1660,result:{tier:"Failed",delta:-240},completed:before.completed});
    expect(transition(failed,{type:"start",jobId:breach.id})).toBe(failed);
    const retry = transition(failed,{type:"retry",jobId:personal.id});
    expect(retry).toMatchObject({attempt:4,hints:1,status:"active"});
    expect(transition(retry,{type:"hint",jobId:personal.id,index:0})).toBe(retry);
    expect(transition(retry,{type:"submit",jobId:personal.id,attempt:3})).toBe(retry);
  });

  it("restores prior v2 two-job saves without replaying payouts, then opens the new campaign", () => {
    const old = {version:2,id:"existing-two-job-campaign",events:internEvents};
    const restored = restore(JSON.parse(JSON.stringify(old)));
    expect(restored).toMatchObject({career:"Junior",balance:1950,reputation:16,completed:[northline.id,network.id],attempt:2});
    expect(restored.ledger.map(t=>[t.id,t.amount])).toEqual([["opening",1000],["nd-014/attempt/1",400],["network-021/attempt/2",550]]);
    expect(ids(restored)).toEqual([personal.id]);
    expect(campaignComplete(restored)).toBe(false);
    expect(transition(restored,internEvents.at(-1)!)).toBe(restored);
    expect(restore({...old,events:[...internEvents,...thirdEvents,...fourthEvents]})).toEqual(play([...internEvents,...thirdEvents,...fourthEvents]));
  });

  it("replays a legacy v1 Northline save through the expanded catalogue", () => {
    const old = {version:1,id:"legacy-northline",events:solve(northline,1).map(({jobId:_,...a})=>a)};
    const migrated = migrate(old);
    const first=restore(old);
    expect(first).toMatchObject({career:"Intern",balance:1400,completed:[northline.id]});
    expect(ids(first)).toEqual([network.id]);
    expect(migrated).toMatchObject({version:2,id:old.id});
    expect(restore({...migrated,events:[...migrated.events,...solve(network,2),...thirdEvents,...fourthEvents]})).toMatchObject({balance:3850,career:"Junior",completed:investigations.map(j=>j.id)});
  });

  it("restores an in-progress Junior job with independent evidence, answers and paid hints", () => {
    const events: Action[] = [...internEvents,...thirdEvents,fourthEvents[0],
      {type:"hint",jobId:breach.id,index:0},fourthEvents[1],
      {type:"pin",jobId:breach.id,id:"I3",pinned:true}];
    const saved={version:2,id:"active-breach",events};
    const restored=restore(JSON.parse(JSON.stringify(saved)));
    expect(restored).toMatchObject({career:"Junior",balance:2680,activeJobId:breach.id,status:"active",hints:1,answers:{account:"l.mercer"},pins:["I3"]});
    expect(restored).toEqual(play(events));
    expect(transition(restored,{type:"hint",jobId:breach.id,index:0})).toBe(restored);
    const finished=play(fourthEvents.slice(2).filter(a=>a.type!=="pin"||a.id!=="I3"),restored);
    expect(campaignComplete(finished)).toBe(false);
    expect(finished.balance).toBe(3780);
  });
});
