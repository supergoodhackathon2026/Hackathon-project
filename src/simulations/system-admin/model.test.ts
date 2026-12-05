import { describe, expect, it } from 'vitest';
import { applyProcessAction, createSystemState, inspectProcess, processStatuses, restoreSystemState, validateCatalog } from './model';
import { trainingSystem as catalog } from './fixture';

describe('fictional process management', () => {
  it('validates the fixture and begins with all services running', () => {
    expect(validateCatalog(catalog)).toBe(true);
    expect(Object.values(processStatuses(catalog, createSystemState()))).toEqual(['running','running','running','running']);
  });
  it('suspending a dependency blocks downstream services without affecting independent ones', () => {
    const result = applyProcessAction(catalog, createSystemState(), {type:'suspend',processId:'scheduler'});
    expect(result.ok).toBe(true);
    expect(processStatuses(catalog,result.state)).toEqual({scheduler:'suspended',indexer:'blocked',search:'blocked',health:'running'});
    expect(inspectProcess(catalog,result.state,'search')?.unavailableDependencies).toEqual(['indexer']);
  });
  it('restores dependency chains but preserves explicitly suspended processes', () => {
    const a = applyProcessAction(catalog, createSystemState(), {type:'suspend',processId:'scheduler'});
    const b = applyProcessAction(catalog,a.state,{type:'suspend',processId:'indexer'});
    const c = applyProcessAction(catalog,b.state,{type:'restore',processId:'scheduler'});
    expect(processStatuses(catalog,c.state)).toEqual({scheduler:'running',indexer:'suspended',search:'blocked',health:'running'});
    const d = applyProcessAction(catalog,c.state,{type:'restore',processId:'indexer'});
    expect(d.state).toEqual(createSystemState());
  });
  it('rejects unknown processes without mutating state', () => {
    const state = createSystemState();
    const result = applyProcessAction(catalog,state,{type:'suspend',processId:'unknown'});
    expect(result.ok).toBe(false);
    expect(result.state).toBe(state);
  });
  it('normalizes serialized state, rejects bad IDs, versions and duplicates', () => {
    expect(restoreSystemState(catalog,JSON.parse(JSON.stringify({version:1,suspended:['health','scheduler']})))).toEqual({version:1,suspended:['scheduler','health']});
    for (const input of [{version:2,suspended:[]},{version:1,suspended:['unknown']},{version:1,suspended:['health','health']},null]) {
      expect(restoreSystemState(catalog,input)).toBeNull();
    }
  });
  it('rejects dependency cycles and missing references', () => {
    const cycle = {...catalog,processes:catalog.processes.map(p=>p.id==='scheduler'?{...p,requires:['search']}:p)};
    const missing = {...catalog,processes:catalog.processes.map(p=>p.id==='scheduler'?{...p,requires:['missing']}:p)};
    expect(validateCatalog(cycle)).toBe(false);
    expect(validateCatalog(missing)).toBe(false);
  });
  it('handles idempotent actions and never mutates prior snapshots', () => {
    const initial = createSystemState();
    const action = {type:'suspend' as const,processId:'health'};
    const a = applyProcessAction(catalog,initial,action);
    expect(applyProcessAction(catalog,a.state,action).state).toEqual(a.state);
    expect(initial.suspended).toEqual([]);
  });
});
