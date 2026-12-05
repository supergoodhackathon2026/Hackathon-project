import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { applyProcessAction, createSystemState, previewProcessAction, processStatuses } from './model';
import { trainingSystem } from './fixture';
import { deliveryPreview, readAutomationSettings, filterActivity } from './automation-view';
import { AutomationPolicyConsole } from './AutomationPolicyConsole';
import { SystemAdminWorkspace } from './SystemAdminWorkspace';
import { automationCatalog, evidenceFor } from '../../operations/scenarios';
import { begin, perform, inspect, objectiveVerification, automaticReport, type Operation } from '../../operations/runtime';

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

describe('existing final incident contract',()=>{
  const actions: Operation[] = [
    {tool:'Process manager',action:{type:'suspend',processId:'send'}},
    {tool:'settings',key:'grant',value:'Deny'},
    {tool:'settings',key:'policy',value:'Human review'},
    {tool:'settings',key:'queue',value:'Quarantined'},
    {tool:'verify'},
  ];
  const run=()=>actions.reduce(perform,initial());
  it('replays the original successful actions with identical revisions and reports',()=>{
    const first=run(), second=run();
    expect(first).toEqual(second);
    expect(first.revision).toBe(actions.length);
    expect(inspect(first)).toMatchObject({score:100,readyToSubmit:true});
    expect(automaticReport(first)).toEqual(automaticReport(second));
    expect(JSON.parse(JSON.stringify(first))).toEqual(first);
  });
  it('preserves unaffected verified objectives, invalidates service availability and requires a new final verification',()=>{
    const first=run();
    const disrupted=perform(first,{tool:'Process manager',action:{type:'suspend',processId:'core'}});
    const statuses=objectiveVerification(disrupted);
    expect(statuses.find(o=>o.title==='Approved drafting and indexing available')?.status).toBe('invalidated');
    expect(statuses.find(o=>o.title==='External delivery permission removed')?.status).toBe('verified');
    expect(inspect(disrupted).readyToSubmit).toBe(false);
    const recovered=perform(disrupted,{tool:'Process manager',action:{type:'restore',processId:'core'}});
    expect(inspect(recovered).score).toBe(100);
    expect(inspect(recovered).readyToSubmit).toBe(false);
    const final=perform(recovered,{tool:'verify'});
    expect(objectiveVerification(final).every(o=>o.status==='verified')).toBe(true);
    expect(inspect(final).readyToSubmit).toBe(true);
  });
  it('restoring the external grant reopens its individual gate and invalidates only its objective',()=>{
    const first=run();
    const changed=perform(first,{tool:'settings',key:'grant',value:'Allow'});
    const preview=deliveryPreview(automationCatalog,changed.state.system,readAutomationSettings(changed.state.settings)!);
    expect(preview.gates.find(g=>g.key==='grant')?.open).toBe(true);
    expect(preview.canDeliverWithoutApproval).toBe(false);
    expect(objectiveVerification(changed).filter(o=>o.status==='invalidated').map(o=>o.title)).toEqual(['External delivery permission removed']);
    expect(inspect(changed).readyToSubmit).toBe(false);
  });
});

describe('final investigation presentation',()=>{
  const records=evidenceFor('ai-073');
  const query={source:'All',identity:'All',text:'',order:'oldest' as const};
  it('sorts original audit records without mutation and keeps deterministic chronological order',()=>{
    const reversed=[...records].reverse();
    const old=JSON.stringify(reversed);
    const ordered=filterActivity(reversed,query);
    expect(ordered.map(x=>x.time)).toEqual([...ordered.map(x=>x.time)].sort());
    expect(filterActivity(reversed,{...query,order:'newest'}).map(x=>x.time)).toEqual([...ordered.map(x=>x.time)].reverse());
    expect(JSON.stringify(reversed)).toBe(old);
  });
  it('combines source, explicit identity and case-insensitive text filters',()=>{
    const filtered=filterActivity(records,{...query,source:'Permission audit',identity:'bot-review',text:'g-41'});
    expect(filtered.map(x=>x.id)).toEqual(['A03']);
    expect(filterActivity(records,{...query,identity:'svc-index'}).map(x=>x.id)).toEqual(['A04','A10']);
    expect(filterActivity(records,{...query,text:'nonexistent-record'})).toEqual([]);
  });
  it('breaks same-time ties by stable record ID',()=>{
    const a={id:'B',source:'Audit',time:'03:00',title:'Record B',detail:''};
    const b={...a,id:'A'};
    expect(filterActivity([a,b],query).map(x=>x.id)).toEqual(['A','B']);
    expect(filterActivity([a,b],{...query,order:'newest'}).map(x=>x.id)).toEqual(['A','B']);
  });
  it('distinguishes blocked and explicitly suspended services in the rendered process view',()=>{
    const s=perform(initial(),{tool:'Process manager',action:{type:'suspend',processId:'core'}});
    const html=renderToStaticMarkup(createElement(SystemAdminWorkspace,{catalog:automationCatalog,state:s.state.system,onAction:()=>{}}));
    expect(html).toContain('Process status totals');
    expect(html).toContain('Services depending on this process');
    expect(html).toContain('data-process-status="blocked"');
    expect(html).toContain('data-process-status="suspended"');
  });
});
