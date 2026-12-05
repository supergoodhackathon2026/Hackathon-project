// Shared simulation module ABI v1. Pure fictional/local tools only.
// RD3 owns registry, action journal, settlement and navigation.
export const SIMULATION_ABI_VERSION = 1 as const;
export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
export type CareerRank = "Intern" | "Junior" | "Senior Analyst";
export type ToolId = string;
export type Feedback = { code: string; tone: "info" | "success" | "warning" | "error"; message: string };
export interface ToolDefinition { id: ToolId; title: string; description: string; minimumCareer?: CareerRank }
export interface ObjectiveDefinition { id: string; title: string; description: string; points: number }
export interface HintDefinition { price: number; text: string }
export interface SimulationConfig<C extends object = Record<string, JsonValue>> {
  jobId: string;
  moduleId: string;
  schemaVersion: number;
  career: CareerRank;
  tools: readonly ToolDefinition[];
  objectives: readonly ObjectiveDefinition[];
  hints: readonly HintDefinition[];
  scenario: C;
}
export interface ToolAction<A extends object = Record<string, JsonValue>> { toolId: ToolId; payload: A }
export type Validation<T> = { ok: true; value: T } | { ok: false; feedback: Feedback };
export type ActionResult<S> = { accepted: true; state: S; feedback: Feedback } | { accepted: false; feedback: Feedback };
export interface ObjectiveResult { id: string; achieved: boolean; earnedPoints: number; feedback: string }
export interface Evaluation {
  objectives: readonly ObjectiveResult[];
  score: number; // 0..100; never money
  readyToSubmit: boolean;
  feedback: readonly Feedback[];
}
export interface AutomaticReport { summary: string; objectives: readonly ObjectiveResult[]; strengths: readonly string[]; improvements: readonly string[] }
export interface SimulationModule<C extends object, S extends object, A extends object> {
  readonly moduleId: string;
  readonly schemaVersion: number;
  initial(config: SimulationConfig<C>): S;
  validateState(config: SimulationConfig<C>, input: unknown): Validation<S>;
  validateAction(config: SimulationConfig<C>, state: Readonly<S>, input: unknown): Validation<ToolAction<A>>;
  apply(config: SimulationConfig<C>, state: Readonly<S>, action: ToolAction<A>): ActionResult<S>;
  evaluate(config: SimulationConfig<C>, state: Readonly<S>): Evaluation;
  report(config: SimulationConfig<C>, state: Readonly<S>, evaluation: Evaluation): AutomaticReport;
  migrateState?(config: SimulationConfig<C>, fromVersion: number, input: unknown): Validation<S>;
}
export interface SimulationSession<S extends object = Record<string, JsonValue>> {
  abiVersion: typeof SIMULATION_ABI_VERSION;
  jobId: string;
  moduleId: string;
  schemaVersion: number;
  attempt: number;
  revision: number;
  state: S;
}
export interface SessionScope { jobId: string; attempt: number; revision: number; moduleId: string; schemaVersion: number }
export type SimulationCommand<A extends object = Record<string, JsonValue>> =
  | ({ type: "tool"; action: ToolAction<A> } & SessionScope)
  | ({ type: "verify" } & SessionScope)
  | ({ type: "submit" } & SessionScope)
  | ({ type: "hint"; index: number } & SessionScope);
export interface SimulationToolProps<C extends object, S extends object, A extends object> {
  config: SimulationConfig<C>;
  state: Readonly<S>;
  toolId: ToolId;
  dispatch: (action: ToolAction<A>) => void;
  disabled: boolean;
}
export interface VerificationSnapshot { scope: SessionScope; evaluation: Evaluation }
