import { useState, useRef, useId } from "react";
import {employeeCatalogue} from "./economy/adapter";
import {policyFor} from "./economy/policy";
import { employees } from "./assistants";
import { findJob, money, transition, type State } from "./game";
import type {DelegationAction} from "./puzzle/delegation";
import type {ConfirmedDelegate,ReadDelegationSnapshot} from "./puzzle/delegation-flow";
import {AssistantDelegation} from "./puzzle/AssistantDelegation";
import {assistantProfile} from "./puzzle/assistant-catalogue";
import "./puzzle/assistant-delegation.css";

/** Effective quotes and affordability supplied by RD7 for new campaigns and sandbox.
 * Absent projection is deliberately non-purchasable on these new modes.
 */
export type AssistantHireOption = Readonly<{employeeId:string;cost:number;canHire:boolean;reason?:string}>;
export function Staff({ state, hire,delegate,confirmedDelegate,readCurrent,compact=false,mode:requestedMode,hireOptions }: {
 state: State; hire: (id: string) => void; delegate?:(a:DelegationAction)=>void;confirmedDelegate?:ConfirmedDelegate;readCurrent?:ReadDelegationSnapshot;compact?:boolean;
 mode?:"campaign"|"developer";hireOptions?:readonly AssistantHireOption[]
}) {
  const [pending, setPending] = useState<string | null>(null);
  const selectedRef=useRef<HTMLDetailsElement>(null);
  const prefix=useId();
  const authoritativeMode=(state as State & {mode?:"campaign"|"developer"}).mode;
  const mode=requestedMode??authoritativeMode??"campaign";
  const newPolicy=Number(state.economyVersion??1)>=4;
  const projected=mode==="developer"||newPolicy||hireOptions!==undefined;
  const catalogue=projected?employees:employeeCatalogue(policyFor(state.economyVersion??1));
  // New authoritative State carries mode and economy version. A pure reducer preview
  // determines affordability, without committing a transaction or creating UI state.
  const effectiveQuote=(id:string)=>{
    if(hireOptions!==undefined)return hireOptions.find(x=>x.employeeId===id);
    if(!newPolicy||authoritativeMode!==mode)return undefined;
    const entry=employeeCatalogue(policyFor(state.economyVersion??1)).find(e=>e.id===id);
    if(!entry)return undefined;
    const cost=mode==="developer"?0:entry.cost;
    const canHire=transition(state,{type:"hire",employeeId:id})!==state;
    return {employeeId:id,cost,canHire,reason:canHire?undefined:state.balance<cost?"Insufficient funds":"Hiring unavailable"};
  };
  const single=!!confirmedDelegate&&!!readCurrent;
  const canDelegate=!!delegate||single;
  const [selectedEmployee,setSelectedEmployee]=useState<string|null>(null);
  const modern=!!state.puzzle||mode==="developer";
  const pick=(id:string)=>{
    setSelectedEmployee(id);
    const target=selectedRef.current?.querySelector<HTMLElement>('[data-assistant="'+id+'"]');
    target?.scrollIntoView({block:"nearest"});target?.focus();
  };
  return <details ref={selectedRef} className={compact?"nsdc-assistance":"panel"}>
    <summary><span>{compact?"Request Assistance":"Assistants"} ({state.assistants.length} hired)</span>{modern&&<small className="ns-assistance-entry"> · {compact?"Assign tasks":"Manage assistants"}</small>}</summary>
    <p>{modern?"Choose a hired assistant and select a task. Each assistant can complete one task per assignment attempt.":"Employees repeat jobs you have completed at a lower career level. Work starts after promotion and continues while your game is visible."}</p>
    {modern&&state.assistants.length>0&&<nav className="ns-assistant-chooser" aria-label="Choose hired assistant">{catalogue.filter(e=>state.assistants.some(w=>w.id===e.id)).map(e=><button type="button" key={e.id} aria-controls={prefix+e.id} onClick={()=>pick(e.id)}>{e.name} · {canDelegate?"Assign task":"View assistant"}</button>)}</nav>}
    {modern&&state.status==="active"&&!canDelegate&&<p>Resume the active job to assign or complete assistant work.</p>}
    {catalogue.map(employee => {
      const worker = state.assistants.find(item => item.id === employee.id);
      const task = worker?.task;
      const elapsed = task ? state.workTime - task.startedAt : 0;
      const profile=modern?assistantProfile(employee.id):undefined;
      const quote=projected?effectiveQuote(employee.id):{cost:employee.cost,canHire:state.balance>=employee.cost,reason:state.balance<employee.cost?"Insufficient funds":undefined};
      return <article className="review ns-assistant-card" data-selected={selectedEmployee===employee.id} key={employee.id} id={prefix+employee.id} data-assistant={employee.id} tabIndex={-1}>
        <h3>{employee.name}</h3>
        <small>Level {employee.level} · {employee.role}</small>
        {worker && modern ? <><AssistantDelegation state={state} employeeId={employee.id} delegate={delegate} confirmedDelegate={confirmedDelegate} readCurrent={readCurrent}/><small>{worker.completedTasks} tasks completed across assignments</small></> : worker ? <>
          <p>{task ? "Working · " + findJob(task.jobId)?.title : "Idle · waiting for a completed lower-level job"}</p>
          {task && <><progress aria-label={employee.name + " task progress"} value={elapsed} max={task.duration} />
            <p>{task.duration - elapsed}s remaining · {money(task.reward)} on completion</p></>}
          <small>{worker.completedTasks} assignments completed</small>
        </> : <>
          <p>{quote?(mode==="developer"&&quote.cost===0?"Free in Developer Mode":money(quote.cost)+" once"):"Hiring price unavailable"}{!modern&&" · "+employee.seconds+"s per beginner assignment"}</p>
          {profile&&<><p>{profile.level} · {profile.skills.join(" · ")}</p><small>{profile.tradeoff}</small></>}
          {pending === employee.id && quote ? <div className="actions">
            <span>Hire {employee.name} for {money(quote.cost)}? {mode==="campaign"&&state.balance===quote.cost&&quote.cost>0&&"Spending your remaining balance ends this campaign."}</span>
            <button disabled={!quote.canHire} onClick={() => { hire(employee.id); setPending(null); }}>Confirm hire</button>
            <button onClick={() => setPending(null)}>Cancel</button>
          </div> : <button disabled={!quote?.canHire} onClick={() => setPending(employee.id)}>Hire {employee.name}</button>}
          {!quote?.canHire && <small> {quote?.reason??(quote?"Hiring unavailable":"Waiting for campaign hiring information")}</small>}
        </>}
      </article>;
    })}
  </details>;
}
