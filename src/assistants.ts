import {policyFor} from "./economy/policy";
import {assignmentTerms} from "./economy/adapter";
import { careerRank, jobs, findJob, type JobDefinition } from "./jobs";
import type { State } from "./game";
import { applyTransaction } from "./game";

export const employees = [
  { id: "kit", name: "Kit Rowan", role: "Support trainee", level: 1, cost: 250, maxJobRank: 0, seconds: 60 },
  { id: "dev", name: "Dev Park", role: "Forensic technician", level: 2, cost: 600, maxJobRank: 1, seconds: 40 },
] as const;

export type Employee = typeof employees[number];
export type Assignment = { jobId: string; startedAt: number; duration: number; reward: number };
export type Assistant = { id: string; completedTasks: number; task: Assignment | null };
export type WorkTime = { type: "work"; from: number; to: number };
export const maxClockStep = 60;
export const rewardFraction = 0.10;
export const employeeById = (id: string) => employees.find(employee => employee.id === id);

export function hire(state: State, id: string, rankCap = Infinity): State {
  const employee = employeeById(id);
  if (!employee || state.assistants.some(worker => worker.id === id)) return state;
  const next = applyTransaction(state, {
    id: "assistant/hire/" + id, label: "Hire · " + employee.name, amount: state.mode==="developer"?0:-policyFor(state.economyVersion??1).employees[employee.id].cost,
  });
  return next === state ? state : assignIdle({
    ...next, assistants: [...next.assistants, { id, completedTasks: 0, task: null }],
  }, rankCap);
}

export function eligibleWork(state: State, employee: Employee, catalog: readonly JobDefinition[] = jobs, rankCap = Infinity) {
  return catalog.filter(job => state.completed.includes(job.id) &&
    careerRank(job.career) < Math.min(careerRank(state.career), rankCap) && careerRank(job.career) <= employee.maxJobRank);
}

function assign(state: State, worker: Assistant, at: number, rankCap: number): Assistant {
  const employee = employeeById(worker.id)!;
  const options = eligibleWork(state, employee, jobs, rankCap);
  if (!options.length) return worker;
  const job = options[worker.completedTasks % options.length];
  return { ...worker, task: { jobId: job.id, startedAt: at,
    ...assignmentTerms(policyFor(state.economyVersion??1),employee.id,job) } };
}

export function assignIdle(state: State, rankCap = Infinity): State {
  if (state.rulesVersion===2 || state.balance <= 0 || !state.assistants.some(worker => !worker.task)) return state;
  return { ...state, assistants: state.assistants.map(worker =>
    worker.task ? worker : assign(state, worker, state.workTime, rankCap)) };
}

export function advance(state: State, action: WorkTime, rankCap = Infinity): State {
  if (state.rulesVersion===2 || state.balance <= 0 || action.from !== state.workTime || !Number.isSafeInteger(action.to) ||
      action.to <= action.from || action.to - action.from > maxClockStep ||
      !state.assistants.some(worker => worker.task)) return state;
  let next = state;
  const assistants = state.assistants.map(original => {
    let worker = original;
    while (worker.task) {
      const task = worker.task;
      const end = task.startedAt + task.duration;
      if (end > action.to) break;
      const sequence = worker.completedTasks + 1;
      const settled = applyTransaction(next, {
        id: "assistant/" + worker.id + "/task/" + sequence,
        label: employeeById(worker.id)!.name + " · " + findJob(task.jobId)!.title, amount: task.reward,
      });
      if (settled === next) break;
      next = settled;
      worker = assign(state, { ...worker, completedTasks: sequence, task: null }, end, rankCap);
    }
    return worker;
  });
  return { ...next, assistants, workTime: action.to };
}
