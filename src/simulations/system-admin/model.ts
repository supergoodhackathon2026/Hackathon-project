/** Fictional, deterministic system administration. Never operates on the host. */
export interface Software {
  id: string;
  name: string;
  version: string;
  publisher: string;
  purpose: string;
}
export interface ProcessDefinition {
  id: string;
  softwareId: string;
  name: string;
  description: string;
  owner: string;
  requires: readonly string[];
}
export interface SystemCatalog {
  software: readonly Software[];
  processes: readonly ProcessDefinition[];
}
export interface SystemState {
  version: 1;
  suspended: readonly string[];
}
export type ProcessStatus = 'running' | 'suspended' | 'blocked';
export type ProcessAction = { type: 'suspend' | 'restore'; processId: string };
export interface ProcessInspection {
  process: ProcessDefinition;
  software: Software;
  status: ProcessStatus;
  unavailableDependencies: string[];
  dependents: string[];
}
export type ActionResult = { ok: true; state: SystemState } | { ok: false; reason: string; state: SystemState };

/** Reject malformed catalogs, including cycles and missing dependency references. */
export function validateCatalog(catalog: SystemCatalog): boolean {
  const software = new Set(catalog.software.map(item => item.id));
  const processes = new Map(catalog.processes.map(item => [item.id, item]));
  if (software.size !== catalog.software.length || processes.size !== catalog.processes.length) return false;
  if (software.has('') || processes.has('')) return false;
  const complete = new Set<string>();
  const visiting = new Set<string>();
  function visit(id: string): boolean {
    if (complete.has(id)) return true;
    const process = processes.get(id);
    if (!process || !software.has(process.softwareId) || visiting.has(id)) return false;
    if (new Set(process.requires).size !== process.requires.length) return false;
    visiting.add(id);
    if (!process.requires.every(visit)) return false;
    visiting.delete(id);
    complete.add(id);
    return true;
  }
  return catalog.processes.every(process => visit(process.id));
}

export function createSystemState(): SystemState {
  return { version: 1, suspended: [] };
}

/** Validate unknown serialized state; normalize ordering for deterministic replay. */
export function restoreSystemState(catalog: SystemCatalog, input: unknown): SystemState | null {
  if (!validateCatalog(catalog) || typeof input !== 'object' || input === null) return null;
  const candidate = input as Partial<SystemState>;
  if (candidate.version !== 1 || !Array.isArray(candidate.suspended)) return null;
  const known = new Set(catalog.processes.map(process => process.id));
  const ids = candidate.suspended;
  if (ids.some(id => typeof id !== 'string' || !known.has(id)) || new Set(ids).size !== ids.length) return null;
  return { version: 1, suspended: catalog.processes.filter(process => ids.includes(process.id)).map(process => process.id) };
}

export function processStatuses(catalog: SystemCatalog, state: SystemState): Readonly<Record<string, ProcessStatus>> {
  const normalized = restoreSystemState(catalog, state);
  if (!normalized) throw new Error('Invalid simulated system state or catalog.');
  const suspended = new Set(normalized.suspended);
  const byId = new Map(catalog.processes.map(process => [process.id, process]));
  const statuses = new Map<string, ProcessStatus>();
  function status(id: string): ProcessStatus {
    const existing = statuses.get(id);
    if (existing) return existing;
    const process = byId.get(id)!;
    const result = suspended.has(id) ? 'suspended' : process.requires.every(dep => status(dep) === 'running') ? 'running' : 'blocked';
    statuses.set(id, result);
    return result;
  }
  for (const process of catalog.processes) status(process.id);
  return Object.fromEntries(statuses);
}

export function inspectProcess(catalog: SystemCatalog, state: SystemState, id: string): ProcessInspection | null {
  const process = catalog.processes.find(item => item.id === id);
  if (!process) return null;
  const statuses = processStatuses(catalog, state);
  return {
    process,
    software: catalog.software.find(item => item.id === process.softwareId)!,
    status: statuses[id],
    unavailableDependencies: process.requires.filter(dep => statuses[dep] !== 'running'),
    dependents: catalog.processes.filter(item => item.requires.includes(id)).map(item => item.id),
  };
}

export function applyProcessAction(catalog: SystemCatalog, state: SystemState, action: ProcessAction): ActionResult {
  const normalized = restoreSystemState(catalog, state);
  if (!normalized) return { ok: false, state, reason: 'Invalid system state or catalog.' };
  if (!action || (action.type !== 'suspend' && action.type !== 'restore') ||
      !catalog.processes.some(process => process.id === action.processId)) {
    return { ok: false, state, reason: 'Unknown process or action.' };
  }
  const suspended = new Set(normalized.suspended);
  if (action.type === 'suspend') suspended.add(action.processId);
  else suspended.delete(action.processId);
  return { ok: true, state: { version: 1, suspended: catalog.processes.filter(process => suspended.has(process.id)).map(process => process.id) } };
}

/** Exact, side-effect-free forecast using the same reducer as a real action. */
export function previewProcessAction(catalog: SystemCatalog, state: SystemState, action: ProcessAction) {
  const result = applyProcessAction(catalog, state, action);
  if (!result.ok) return [];
  const before = processStatuses(catalog, state);
  const after = processStatuses(catalog, result.state);
  return catalog.processes.filter(p => before[p.id] !== after[p.id]).map(p => ({
    id: p.id, name: p.name, before: before[p.id], after: after[p.id],
  }));
}
