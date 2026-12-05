import { useState } from "react";
import {employeeCatalogue} from "./economy/adapter";
import {policyFor} from "./economy/policy";
import { findJob, money, type State } from "./game";

export function Staff({ state, hire }: { state: State; hire: (id: string) => void }) {
  const [pending, setPending] = useState<string | null>(null);
  return <details className="panel">
    <summary>Assistants ({state.assistants.length} hired)</summary>
    <p>Employees repeat jobs you have completed at a lower career level. Work starts after promotion and continues while your game is visible.</p>
    {employeeCatalogue(policyFor(state.economyVersion??1)).map(employee => {
      const worker = state.assistants.find(item => item.id === employee.id);
      const task = worker?.task;
      const elapsed = task ? state.workTime - task.startedAt : 0;
      return <article className="review" key={employee.id}>
        <h3>{employee.name}</h3>
        <small>Level {employee.level} · {employee.role}</small>
        {worker ? <>
          <p>{task ? "Working · " + findJob(task.jobId)?.title : "Idle · waiting for a completed lower-level job"}</p>
          {task && <><progress aria-label={employee.name + " task progress"} value={elapsed} max={task.duration} />
            <p>{task.duration - elapsed}s remaining · {money(task.reward)} on completion</p></>}
          <small>{worker.completedTasks} assignments completed</small>
        </> : <>
          <p>{money(employee.cost)} once · {employee.seconds}s per beginner assignment</p>
          {pending === employee.id ? <div className="actions">
            <span>Hire {employee.name} for {money(employee.cost)}? {state.balance === employee.cost && "Spending your remaining balance ends this campaign."}</span>
            <button disabled={state.balance < employee.cost} onClick={() => { hire(employee.id); setPending(null); }}>Confirm hire</button>
            <button onClick={() => setPending(null)}>Cancel</button>
          </div> : <button disabled={state.balance < employee.cost} onClick={() => setPending(employee.id)}>Hire {employee.name}</button>}
          {state.balance < employee.cost && <small> Insufficient funds</small>}
        </>}
      </article>;
    })}
  </details>;
}
