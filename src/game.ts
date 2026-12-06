import {transitionDelegation,type DelegationAction} from "./puzzle/delegation";
import {emptyPuzzle,canStartPaid,canStartRecovery,filePuzzleResult,puzzleCareer,puzzleComplete,creditedMainIds,type PuzzleProgress,type AttemptMode} from "./puzzle/rules";
import {operationHarm,helpDeskHarm,describeOperation,harmCost} from "./puzzle/harm";
import {policyFor,priceOfHint,type EconomyVersion,type CampaignMode} from "./economy/policy";
import {jobCatalogue,companyCatalogue} from "./economy/adapter";
import type { AutomaticReport } from "./simulations/contract";
import { begin, perform, inspect, automaticReport, type Session, type Operation } from "./operations/runtime";
import { scenarioFor } from "./operations/scenarios";
import { initialContracts, transitionContracts, settlementForReport, afterReport, type ContractAction, type ContractState, type AcceptedContract } from "./contracts/contracts";
import { awardCompletedPlaques, initialOffice, transitionOffice, type OfficeAction, type OfficeState } from "./office-state";
import { hire, advance, assignIdle, type WorkTime, type Assistant } from "./assistants";
import { act as patchAct, initialState as patchInitial, evaluate as patchEvaluate, type Progress, type Action as PatchAction } from "./simulations/patching/model";
import { job, findJob, jobs, eligibleJobs, careerFor, type InvestigationJob, type Career } from "./jobs";
export { job, jobs, eligibleJobs, careers, careerFor, findJob } from "./jobs";
export const money = (value: number) =>
  value.toLocaleString("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 0,
  });
// Unscoped actions are accepted only for the original Northline job for v1 compatibility.
// All new UI actions carry a job ID, preventing stale cross-job submissions and charges.
export type Action = (
  | { type:"operate";attempt:number;revision:number;moduleId:"operations";schemaVersion:1;payload:Operation }
  | DelegationAction
  | WorkTime
  | ContractAction
  | OfficeAction
  | { type: "hire"; employeeId: string }
  | { type: "start" | "retry" | "startRecovery" }
  | { type:"restartAssignment";attempt:number }
  | { type: "answer"; id: string; value: string }
  | { type: "pin"; id: string; pinned: boolean }
  | { type: "hint"; index: number }
  | { type: "submit"; attempt: number }
  | { type: "simulation"; attempt:number; step:number; action:PatchAction }
) & { jobId?: string; experience?:"operations-v1"; revision?:number };
export type ConsequenceReceipt = Readonly<{jobId:string;attempt:number;scope:string;operation:string;affected:readonly string[];effect:string;normalPenalty:number;chargedAmount:number;hypothetical:boolean}>;
export type Transaction = { id: string; label: string; amount: number; consequence?:ConsequenceReceipt };
export type Result = { score: number; tier: string; delta: number; reputation: number; contract?: AcceptedContract; serviceReport?:AutomaticReport; attemptMode?:AttemptMode; attemptId?:number; hypotheticalPenalty?:number; scenarioVersion?:1|2 };
export const MAX_REPUTATION=100;
export type State = {
  /** Missing denotes the immutable historical economy. */
  economyVersion?: EconomyVersion;
  mode?:CampaignMode;
  scenarioVersion?:1|2;
  /** Present only for the new immutable puzzle rules version. */
  rulesVersion?: 2;
  puzzle?: PuzzleProgress;
  operations?: Session;
  contracts: ContractState;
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
  simulation?: Progress;
  simulationStep?: number;
};
export function initial(economyVersion:EconomyVersion=1,mode:CampaignMode="campaign",scenarioVersion:1|2=1): State {
  const policy=policyFor(economyVersion);
  if(scenarioVersion!==1&&!(scenarioVersion===2&&economyVersion===4))throw Error("Unsupported scenario version");
  if(mode==="developer"&&economyVersion!==4)throw Error("Developer mode requires economy v4");
  return {
    ...(economyVersion!==1?{economyVersion}:{}),
    ...(economyVersion>=3?{rulesVersion:2 as const,puzzle:emptyPuzzle()}:{}),
    ...(economyVersion===4?{mode,scenarioVersion}:{}),
    contracts: initialContracts(), office: mode==="developer"?awardCompletedPlaques(initialOffice(),jobs.map(j=>j.id),"Developer Mode"):initialOffice(), assistants: [], workTime: 0, career: mode==="developer"?"Senior Analyst":"Intern", balance: policy.startingBalance, reputation: mode==="developer"?MAX_REPUTATION:0, completed: [],
    activeJobId: null, status: "available", attempt: 0, hints: 0,
    answers: {}, pins: [], ledger: [{ id: "opening", label: "Starting balance", amount: policy.startingBalance }],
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
export function evaluate(answers: State["answers"], pins: string[], definition: InvestigationJob = job): Result {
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
  return s.mode==="developer"?false:s.puzzle ? puzzleComplete(s.puzzle) : jobs.every(j => s.completed.includes(j.id));
}
export function transition(s: State, a: Action): State {
  return transitionWithRankCap(s, a, Infinity);
}

// Only the historical journal uses the pre-expansion assistant rank cap.
export function transitionHistorical(s: State, a: Action): State {
  return transitionWithRankCap(s, a, 1);
}
function transitionWithRankCap(s: State, a: Action, rankCap: number): State {
  if (!a || typeof a !== "object" || s.balance <= 0) return s;
  const policy=policyFor(s.economyVersion??1);
  const puzzle=s.rulesVersion===2?s.puzzle:undefined;
  const puzzleContext=puzzle?{...s,puzzle}:null;
  if(a.type==="assignAssistantTask"||a.type==="completeAssistantTask")return puzzle?transitionDelegation(s,a,next=>transitionWithRankCap(s,next,rankCap)):s;
  if(puzzle&&(a.type==="work"||a.type==="retry"))return s;
  if(!puzzle&&a.type==="startRecovery")return s;
  const developer=s.mode==="developer";
  if(a.type==="restartAssignment"&&(!developer||a.jobId!==s.activeJobId||a.attempt!==s.attempt||s.status!=="active"))return s;
  const catalog=policy.version===1?jobs:jobCatalogue(policy);
  if (a.type === "acceptContract" || a.type === "declineContract") {
    const contracts = transitionContracts(s.contracts, s, a, catalog, companyCatalogue(policy));
    if (contracts === s.contracts) return s;
    if (a.type === "declineContract") return { ...s, contracts };
    const started = transitionWithRankCap(s, { type: "start", jobId: a.jobId, experience:a.experience }, rankCap);
    if (started === s || started.status !== "active" || started.activeJobId !== a.jobId ||
        started.attempt !== contracts.accepted?.initialAttempt) return s;
    return { ...started, contracts };
  }
  if (a.type === "work") return advance(s, a, rankCap);
  if (a.type === "hire") return hire(s, a.employeeId, rankCap);
  if (a.type === "buyCosmetic" || a.type === "equipCosmetic" || a.type === "placePlaque" || a.type === "removePlaque")
    return transitionOffice(s, a, applyTransaction);
  const id = a.jobId === undefined ? job.id : a.jobId;
  const definition = catalog.find(j=>j.id===id);
  if (!definition) return s;
  if (a.type === "start" || a.type==="startRecovery" || a.type==="restartAssignment") {
    if(puzzleContext){
      const recovery=a.type==="startRecovery";
      if(a.jobId!==id||(!developer&&s.contracts.accepted)||!(a.type==="restartAssignment"?developer:recovery?canStartRecovery(puzzleContext,id):canStartPaid(puzzleContext,id))||
       (definition.kind!=="simulation"&&!scenarioFor(id,s.scenarioVersion)))return s;
    }else if (s.contracts.accepted || s.status === "active" || (s.status === "result" && s.result?.tier === "Failed") ||
        !eligibleJobs(s,catalog).some(j => j.id === id)) return s;
    return { ...s, ...(developer?{contracts:initialContracts()}:{}), ...(puzzle?{puzzle:{...puzzle,mode:a.type==="startRecovery"?"recovery" as const:"paid" as const}}:{}),
      activeJobId: id, status: "active", attempt: s.attempt + 1,
      operations:(a.experience==="operations-v1" || policy.version!==1) && scenarioFor(id,s.scenarioVersion)?begin(id,s.attempt+1,s.scenarioVersion):undefined, answers: {}, pins: [], hints: 0, result: null, simulation: definition.kind==="simulation"?patchInitial():undefined, simulationStep:0 };
  }
  if (s.activeJobId !== id || (!developer&&s.completed.includes(id))) return s;
  if (a.type === "retry" && s.status === "result" && s.result?.tier === "Failed")
    return { ...s, status: "active", attempt: s.attempt + 1, result: null, operations:s.operations?{...s.operations,attempt:s.attempt+1,state:{...s.operations.state,verified:false}}:undefined, ...(definition.kind==="simulation"?{simulation:{...patchInitial(),hints:s.hints},simulationStep:0}:{}) };
  if (s.status !== "active") return s;
  if (s.operations) {
    const session=s.operations;
    if (a.jobId!==id || a.revision!==session.revision) return s;
    if(a.type==="operate"){
      if(a.attempt!==s.attempt||a.moduleId!==session.moduleId||a.schemaVersion!==session.schemaVersion)return s;
      const next=perform(session,a.payload);
      if(next===session)return s;
      const changed={...s,operations:next};
      if(!puzzle)return changed;
      const harm=s.economyVersion===4?helpDeskHarm(session,next,a.payload):operationHarm(session,next,a.payload);
      return harm.length?chargeHarm(changed,"revision/"+next.revision,harm.join("; "),s.economyVersion===4?describeOperation(session,a.payload):a.payload.tool,harm):changed;
    }
    if(a.type==="submit"){
      if(a.attempt!==s.attempt||!session.state.verified)return s;
      const assessment=inspect(session);
      // Every mandatory safety/service check must pass for client acceptance.
      const ok=assessment.objectives.every(o=>o.achieved);
      const tier=definition.tiers.find(t=>t.name===(ok?"Exceptional":"Failed"))!;
      return settle(s,{serviceReport:automaticReport(session),score:ok?assessment.score:Math.min(59,assessment.score),tier:tier.name,reputation:tier.reputation,
        delta:ok?definition.maxReward:-Math.round(definition.maxReward*definition.failureRate)});
    }
    if(a.type!=="hint" || a.index>=scenarioFor(id,s.scenarioVersion).hints.length)return s;
  }
  if(definition.kind==="simulation" && a.type==="simulation"){
    const p=s.simulation;
    if(!p||a.attempt!==s.attempt||a.step!==s.simulationStep||!a.action||typeof a.action!=="object")return s;
    const pa=a.action;
    if(!["inspect","verify","patch","submit"].includes(pa.type))return s;
    if("device" in pa && !definition.config.devices.some(d=>d.id===pa.device))return s;
    if(pa.type!=="submit" && !("device" in pa))return s;
    if(pa.type==="patch" && typeof pa.patch!=="string")return s;
    const progress=patchAct(definition.config,p,pa);
    if(progress===p)return s;
    let next:State={...s,simulation:progress,simulationStep:(s.simulationStep??0)+1};
    if(puzzle&&progress.mistakes>p.mistakes)next=chargeHarm(next,"step/"+next.simulationStep,"Incompatible or unnecessary patch deployment","patch",["device" in pa?definition.config.devices.find(d=>d.id===pa.device)?.name??pa.device:"Patch deployment"]);
    if(!progress.submitted)return next;
    const score=patchEvaluate(definition.config,progress).score;
    const tier=definition.tiers.find(t=>score>=t.minimum)!;
    const amount=tier.name==="Failed"?-Math.min(s.balance,Math.round(definition.maxReward*definition.failureRate)):patchEvaluate(definition.config,progress).reward;
    return settle(next, {score,tier:tier.name,delta:amount,reputation:tier.reputation});
  }
  function chargeHarm(current:State,scope:string,label:string,operation:string,affected:readonly string[]):State {
    if(!current.puzzle)return current;
    const normalPenalty=harmCost[definition!.career];
    const amount=developer||current.puzzle.mode==="recovery"?0:-Math.min(current.balance,normalPenalty);
    return applyTransaction(current,{id:id+"/attempt/"+current.attempt+"/harm/"+scope,label:definition!.title+" · "+label,amount,...(current.economyVersion===4?{consequence:{jobId:id,attempt:current.attempt,scope,operation,affected,effect:label,normalPenalty,chargedAmount:Math.abs(amount),hypothetical:developer}}:{})});
  }
  function settle(current:State,scored:Result):State {
    const policy = definition!.kind === "simulation" && current.simulation
      ? { kind: "patching" as const, mistakes: current.simulation.mistakes, penalty: definition!.config.penalty }
      : undefined;
    const quoted = settlementForReport(current.contracts, current, definition!, current.attempt, scored.score, scored.tier, policy);
    if (quoted === null) return s;
    if(current.puzzle){
      const mode=current.puzzle.mode;
      if(!mode)return s;
      const amount=developer||mode==="recovery"?0:Math.max(-current.balance,current.contracts.accepted?quoted:scored.delta);
      const result:Result={...scored,...(current.scenarioVersion===2?{scenarioVersion:2 as const}:{}),delta:amount,reputation:developer||mode==="recovery"?0:scored.reputation,attemptMode:mode,attemptId:current.attempt,...(developer&&scored.tier==="Failed"?{hypotheticalPenalty:Math.round(definition!.maxReward*definition!.failureRate)}:{}),...(mode==="paid"&&current.contracts.accepted?{contract:current.contracts.accepted}:{})};
      const progress=developer?{...current.puzzle,mode:null,paid:{...current.puzzle.paid,[id]:{jobId:id,attempt:current.attempt,mode,result}}}:filePuzzleResult(current.puzzle,{jobId:id,attempt:current.attempt,mode,result});
      if(progress===current.puzzle)return s;
      const next=applyTransaction(current,{id:id+"/"+(mode==="paid"?"attempt":"recovery")+"/"+current.attempt,label:definition!.title+" · "+(mode==="recovery"?"Recovery · ":"")+result.tier+" report",amount,...(current.economyVersion===4&&result.tier==="Failed"?{consequence:{jobId:id,attempt:current.attempt,scope:"report",operation:"Submit report",affected:["Required report checks not satisfied"],effect:"Failed report",normalPenalty:Math.round(definition!.maxReward*definition!.failureRate),chargedAmount:Math.abs(amount),hypothetical:developer}}:{})});
      if(next===current)return s;
      const completed=mode==="paid"&&result.tier!=="Failed"&&!current.completed.includes(id)?[...current.completed,id]:current.completed;
      return {...next,puzzle:progress,status:"result",result,completed,career:developer?"Senior Analyst":puzzleCareer(progress),
        office:awardCompletedPlaques(current.office,creditedMainIds(progress),definition!.date),
        reports:mode==="paid"?{...current.reports,[id]:result}:current.reports,
        reputation:developer?MAX_REPUTATION:Math.max(0,Math.min(MAX_REPUTATION,current.reputation+result.reputation)),
        contracts:{...current.contracts,accepted:null,declined:current.contracts.declined.filter(offer=>!offer.startsWith(encodeURIComponent(id)+"/"))}};
    }
    const amount=Math.max(-current.balance,current.contracts.accepted ? quoted : scored.delta);
    const next=applyTransaction(current,{id:id+"/attempt/"+current.attempt,label:definition!.title+" · "+scored.tier+" report",amount});
    if(next===current)return s;
    const result={...scored,delta:amount,...(current.contracts.accepted ? {contract:current.contracts.accepted} : {})};
    const completed=result.tier==="Failed"?current.completed:[...current.completed,id];
    const settled: State = {...next,status:"result",result,completed,career:careerFor(completed),office:result.tier==="Failed"?current.office:awardCompletedPlaques(current.office,completed,definition!.date),reports:{...current.reports,[id]:result},reputation:Math.max(0,Math.min(MAX_REPUTATION,current.reputation+result.reputation))};
    return assignIdle({...settled,contracts:afterReport(current.contracts,current,settled,id,current.attempt)}, rankCap);
  }
  switch (a.type) {
    case "answer": {
      if(definition.kind!=="investigation")return s;
      const q = definition.questions.find(q => q.id === a.id);
      if (!q?.options.includes(a.value) || s.answers[q.id] === a.value) return s;
      return { ...s, answers: { ...s.answers, [q.id]: a.value } };
    }
    case "pin": {
      if(definition.kind!=="investigation")return s;
      if (typeof a.pinned !== "boolean" || !definition.records.some(r => r.id === a.id) ||
          s.pins.includes(a.id) === a.pinned || (a.pinned && s.pins.length >= definition.citations.length)) return s;
      return { ...s, pins: a.pinned ? [...s.pins, a.id] : s.pins.filter(id => id !== a.id) };
    }
    case "hint": {
      const hint = definition.hints[a.index];
      if (s.hints !== a.index || !hint || !Number.isInteger(a.index) || a.index<0) return s;
      const price=developer||puzzle?.mode==="recovery"?0:priceOfHint(policy,id,a.index,!!s.operations);
      if(price>s.balance)return s;
      const next = applyTransaction(s, { id: id + (developer?"/sandbox/"+s.attempt:puzzle?.mode==="recovery"?"/recovery/"+s.attempt:"") + "/hint/" + a.index,
        label: definition.title + " · Hint " + (a.index + 1), amount: -price });
      return next === s ? s : { ...next, hints: s.hints + 1, ...(definition.kind==="simulation"&&s.simulation?{simulation:patchAct(definition.config,s.simulation,{type:"hint"})}:{}) };
    }
    case "submit": {
      if (definition.kind!=="investigation" || s.attempt !== a.attempt ||
          !definition.questions.every(q => q.options.includes(s.answers[q.id])) ||
          s.pins.length !== definition.citations.length) return s;
      return settle(s, evaluate(s.answers, s.pins, definition));
    }
    default: return s;
  }
}
