import type { State } from "./game";
import { applyTransaction } from "./game";

export const employees = [
  { id: "kit", name: "Kit Rowan", role: "Support trainee", level: 1, cost: 250, maxJobRank: 0, seconds: 60 },
  { id: "dev", name: "Dev Park", role: "Forensic technician", level: 2, cost: 600, maxJobRank: 1, seconds: 40 },
] as const;

export type Employee = typeof employees[number];
export type Assistant = { id: string; completedTasks: number };
export const employeeById = (id: string) => employees.find(employee => employee.id === id);

export function hire(state: State, id: string): State {
  const employee = employeeById(id);
  if (!employee || state.assistants.some(worker => worker.id === id)) return state;
  const next = applyTransaction(state, {
    id: "assistant/hire/" + id, label: "Hire · " + employee.name, amount: -employee.cost,
  });
  return next === state ? state : {
    ...next, assistants: [...next.assistants, { id, completedTasks: 0 }],
  };
}
