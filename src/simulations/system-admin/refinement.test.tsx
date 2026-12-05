import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { applyProcessAction, createSystemState, previewProcessAction, processStatuses } from './model';
import { trainingSystem } from './fixture';
import { deliveryPreview, readAutomationSettings } from './automation-view';
import { AutomationPolicyConsole } from './AutomationPolicyConsole';
import { SystemAdminWorkspace } from './SystemAdminWorkspace';
import { automationCatalog } from '../../operations/scenarios';
import { begin, perform } from '../../operations/runtime';

const initial = () => begin('ai-073',1);
describe('administration refinement',()=>{
  it('forecasts transitive changes and does not mutate input',()=>{
    const state=createSystemState();
    const impact=previewProcessAction(trainingSystem,state,{type:'suspend',processId:'scheduler'});
    expect(impact.map(x=>[x.id,x.before,x.after])).toEqual([
      ['scheduler','running','suspended'],['indexer','running','blocked'],['search','running','blocked'],
    ]);
    expect(state).toEqual(createSystemState());
  });
  it('matches the reducer and preserves a separate explicit suspension on restore',()=>{
    const a=applyProcessAction(trainingSystem,createSystemState(),{type:'suspend',processId:'scheduler'});
    const b=applyProcessAction(trainingSystem,a.state,{type:'suspend',processId:'indexer'});
    expect(previewProcessAction(trainingSystem,b.state,{type:'restore',processId:'scheduler'}).map(x=>x.id)).toEqual(['scheduler']);
    const c=applyProcessAction(trainingSystem,b.state,{type:'restore',processId:'scheduler'});
    expect(processStatuses(trainingSystem,c.state)).toEqual({scheduler:'running',indexer:'suspended',search:'blocked',health:'running'});
  });
  it('uses the exact live setting values and rejects malformed data',()=>{
    const session=initial();
    expect(readAutomationSettings(session.state.settings)).toEqual({grant:'Allow',policy:'Automatic',queue:'Released'});
    expect(readAutomationSettings({grant:'Allow',policy:'unknown',queue:'Released'})).toBeNull();
  });
  it('forecasts each independent control without rewriting the runtime',()=>{
    const s=initial();
    const baseline=readAutomationSettings(s.state.settings)!;
    expect(deliveryPreview(automationCatalog,s.state.system,baseline).canDeliverWithoutApproval).toBe(true);
    for(const settings of [{...baseline,grant:'Deny' as const},{...baseline,policy:'Human review' as const},{...baseline,queue:'Quarantined' as const}]) {
      const p=deliveryPreview(automationCatalog,s.state.system,settings);
      expect(p.canDeliverWithoutApproval).toBe(false);
      expect(p.gates.filter(g=>!g.open)).toHaveLength(1);
      expect(p.internal.every(x=>x.status==='running')).toBe(true);
    }
    expect(s.state.settings).toEqual(baseline);
  });
  it('distinguishes shared scheduler disruption from targeted containment',()=>{
    const s=initial();
    const cfg=readAutomationSettings(s.state.settings)!;
    const core=perform(s,{tool:'Process manager',action:{type:'suspend',processId:'core'}});
    expect(deliveryPreview(automationCatalog,core.state.system,cfg).internal.map(x=>x.status)).toEqual(['blocked','blocked']);
    const recovered=perform(core,{tool:'Process manager',action:{type:'restore',processId:'core'}});
    const target=perform(recovered,{tool:'Process manager',action:{type:'suspend',processId:'send'}});
    expect(deliveryPreview(automationCatalog,target.state.system,cfg).internal.map(x=>x.status)).toEqual(['running','running']);
    expect(deliveryPreview(automationCatalog,target.state.system,cfg).canDeliverWithoutApproval).toBe(false);
  });
  it('renders controlled process and policy views from actual scenario state',()=>{
    const s=initial();
    const process=renderToStaticMarkup(createElement(SystemAdminWorkspace,{catalog:automationCatalog,state:s.state.system,onAction:()=>{}}));
    expect(process).toContain('projected service changes');
    expect(process).toContain('Shared scheduler');
    expect(process).toContain('bot-review');
    const policy=renderToStaticMarkup(createElement(AutomationPolicyConsole,{catalog:automationCatalog,system:s.state.system,settings:s.state.settings,records:[{id:'A01',source:'Configuration history',time:'03:00',title:'Approved baseline',detail:'R-16'}],onAction:()=>{}}));
    for(const label of ['G-41','Revoke external-send','Approved policy reference','Activity records','all gates open'])expect(policy).toContain(label);
  });
});
