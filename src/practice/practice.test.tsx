import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { initial, campaignComplete, type Action } from '../game';
import { jobs, patching } from '../jobs';
import { restore } from '../save';
import { objectiveVerification, type Operation } from '../operations/runtime';
import { eligiblePracticeJobs, startPractice, practiceOperation, practicePatch, type PracticeSession } from './model';
import { campaignStatistics } from './statistics';
import { PracticeCenter } from './PracticeCenter';
import { practiceFixture } from './verification-fixture';

function command(p:PracticeSession,payload:Operation):Action {
  if(p.kind!=='operations')throw Error('Expected operations session');
  return {type:'operate',jobId:p.jobId,attempt:p.attempt,revision:p.session.revision,moduleId:'operations',schemaVersion:1,payload};
}
function submit(p:PracticeSession):Action{
  if(p.kind!=='operations')throw Error('Expected operations session');
  return {type:'submit',jobId:p.jobId,attempt:p.attempt,revision:p.session.revision};
}
const setting=(key:string,value:string):Operation=>({tool:'settings',key,value});
const advance=(p:PracticeSession,op:Operation)=>practiceOperation(p,command(p,op));

describe('completed-job eligibility and isolated practice',()=>{
  it('locks unfinished jobs and permits completed jobs after victory, but not bankruptcy',()=>{
    expect(eligiblePracticeJobs(initial())).toEqual([]);
    const partial=practiceFixture(2).state;
    expect(eligiblePracticeJobs(partial).map(j=>j.id)).toEqual(jobs.slice(0,2).map(j=>j.id));
    expect(startPractice(partial,'ai-073',1)).toBeNull();
    const victory=practiceFixture().state;
    expect(campaignComplete(victory)).toBe(true);
    expect(eligiblePracticeJobs(victory)).toHaveLength(7);
    expect(eligiblePracticeJobs({...victory,balance:0})).toEqual([]);
    expect(startPractice(victory,'unknown',1)).toBeNull();
  });
  it('validates revision, attempt, job and supported actions; no hint purchases or early submission',()=>{
    const {state}=practiceFixture(2);
    const p=startPractice(state,'nd-014',1)!;
    const a=command(p,{tool:'verify'});
    for(const invalid of [{...a,attempt:2},{...a,revision:3},{...a,jobId:'ai-073'},{...a,schemaVersion:2},{type:'hint',jobId:'nd-014',index:0,revision:0},{type:'work',from:0,to:60}] as Action[])expect(practiceOperation(p,invalid)).toBe(p);
    expect(practiceOperation(p,submit(p))).toBe(p);
    const verified=practiceOperation(p,a);
    expect(verified).not.toBe(p);
    expect(practiceOperation(verified,a)).toBe(verified);
    expect(practiceOperation(verified,submit(verified)).report?.outcome).toBe('Failed');
  });
  it('uses actual final job actions, invalidates verification and leaves the whole campaign and journal byte-identical',()=>{
    const {state,campaign}=practiceFixture();
    const before=JSON.stringify({state,campaign});
    let p=startPractice(state,'ai-073',1)!;
    for(const op of [{tool:'Process manager',action:{type:'suspend',processId:'send'}},setting('grant','Deny'),setting('policy','Human review'),setting('queue','Quarantined'),{tool:'verify'}] as Operation[])p=advance(p,op);
    p=advance(p,{tool:'Process manager',action:{type:'suspend',processId:'core'}});
    if(p.kind!=='operations')throw Error('Expected operations');
    expect(objectiveVerification(p.session).some(o=>o.status==='invalidated')).toBe(true);
    expect(practiceOperation(p,submit(p))).toBe(p);
    p=advance(p,{tool:'Process manager',action:{type:'restore',processId:'core'}});
    p=advance(p,{tool:'verify'});
    p=practiceOperation(p,submit(p));
    expect(p.report).toMatchObject({score:100,outcome:'Exceptional'});
    expect(practiceOperation(p,submit(p))).toBe(p);
    const restart=startPractice(state,'ai-073',2)!;
    expect(restart.report).toBeNull();
    expect(restart.kind==='operations'&&restart.session.revision).toBe(0);
    expect(practiceOperation(restart,command(p,{tool:'verify'}))).toBe(restart);
    expect(JSON.stringify({state,campaign})).toBe(before);
    expect(restore(JSON.parse(JSON.stringify(campaign)))).toEqual(state);
  });
  it('uses the original patching engine and reports verification without any campaign reward or hint',()=>{
    const {state,campaign}=practiceFixture();
    const before=JSON.stringify({state,campaign});
    let p=startPractice(state,patching.id,1)!;
    expect(practicePatch(p,{type:'hint'})).toBe(p);
    p=practicePatch(p,{type:'inspect',device:'desk'});
    p=practicePatch(p,{type:'patch',device:'desk',patch:'beta'});
    expect(p.kind==='patching'&&p.progress.mistakes).toBe(1);
    for(const d of patching.config.devices){
      p=practicePatch(p,{type:'inspect',device:d.id});
      if(d.required)p=practicePatch(p,{type:'patch',device:d.id,patch:d.required});
      p=practicePatch(p,{type:'verify',device:d.id});
    }
    p=practicePatch(p,{type:'submit'});
    expect(p.report).toMatchObject({score:90,outcome:'Successful'});
    expect(p.report?.objectives.every(o=>o.achieved)).toBe(true);
    expect(JSON.stringify({state,campaign})).toBe(before);
  });
});
describe('historical statistics and report history',()=>{
  it('replays overwritten failure and success reports, counts purchases and reconciles the ledger',()=>{
    const {state,campaign}=practiceFixture();
    const s=campaignStatistics(state,campaign);
    expect(s.replayAvailable).toBe(true);
    expect(s).toMatchObject({jobsCompleted:7,totalJobs:7,attempts:8,successful:7,failed:1,hintsPurchased:1,cosmeticPurchases:1,career:'Senior Analyst',activeCampaignTime:null,assistantWorkTime:60});
    expect(s.history.slice(0,2).map(e=>e.outcome)).toEqual(['Failed','Exceptional']);
    expect(s.history[0].score).not.toBeNull();
    expect(s.history.every(e=>e.report!==null)).toBe(true);
    expect(s.averagePerformance).toBe(s.history.reduce((n,e)=>n+e.score!,0)/8);
    expect(s.assistantIncome).toBeGreaterThan(0);
    expect(s.balance).toBe(initial().balance+s.jobIncome+s.assistantIncome-s.spending);
    expect(campaignStatistics(restore(JSON.parse(JSON.stringify(campaign))),campaign)).toEqual(s);
  });
  it('distinguishes unknown historical scores and active play time from known zero totals',()=>{
    const {state}=practiceFixture(2);
    const s=campaignStatistics(state);
    expect(s.replayAvailable).toBe(false);
    expect(s.history[0].score).toBeNull();
    expect(s.averagePerformance).toBeNull();
    expect(s.failed).toBe(1);
    expect(campaignStatistics(initial())).toMatchObject({successful:0,failed:0,assistantIncome:0,jobIncome:0,averagePerformance:null,activeCampaignTime:null});
  });
  it('renders the real completed-job selection and statistics with unavailable values',()=>{
    const {state,campaign}=practiceFixture(2);
    const html=renderToStaticMarkup(createElement(PracticeCenter,{state,campaign,onExit:()=>{}}));
    expect(html).toContain('Start practice');
    expect(html).toContain('nd-014');
    expect(html).not.toContain('ai-073');
    const stats=renderToStaticMarkup(createElement(PracticeCenter,{state,campaign,onExit:()=>{},initialTab:'statistics'}));
    expect(stats).toContain('Review recorded report');
    expect(stats).toContain('Active campaign time');
    expect(stats).toContain('Unavailable');
  });
});

import { practiceGroups, practiceReferences, practiceFeedback, filterHistory } from './refinement';

describe('practice experience refinements',()=>{
  it('groups only eligible jobs and limits case-specific references to completed assignments',()=>{
    const partial=practiceFixture(2).state;
    expect(practiceGroups(partial).map(g=>[g.career,g.jobs.length])).toEqual([['Intern',2]]);
    expect(practiceReferences(partial,'nd-014')).toEqual(['auth-logs','identity']);
    expect(practiceReferences(partial,'ai-073')).toEqual([]);
    const {state}=practiceFixture();
    expect(practiceGroups(state).map(g=>[g.career,g.jobs.length])).toEqual([['Intern',2],['Junior',3],['Senior Analyst',2]]);
    expect(practiceReferences(state,'ai-073')).toContain('automation');
    expect(practiceReferences({...state,balance:0},'ai-073')).toEqual([]);
  });
  it('shows actual retained/invalidated checks and filed strengths or unresolved outcomes',()=>{
    const {state}=practiceFixture();
    let p=startPractice(state,'ai-073',1)!;
    expect(practiceFeedback(p)).toMatchObject({verified:0,finalCurrent:false,strengths:[],improvements:[]});
    for(const op of [{tool:'Process manager',action:{type:'suspend',processId:'send'}},setting('grant','Deny'),setting('policy','Human review'),setting('queue','Quarantined'),{tool:'verify'}] as Operation[])p=advance(p,op);
    expect(practiceFeedback(p)).toMatchObject({verified:5,total:5,finalCurrent:true});
    p=advance(p,{tool:'Process manager',action:{type:'suspend',processId:'core'}});
    expect(practiceFeedback(p).checks.some(c=>c.status==='invalidated')).toBe(true);
    expect(practiceFeedback(p).finalCurrent).toBe(false);
    p=advance(p,{tool:'verify'});
    p=practiceOperation(p,submit(p));
    expect(p.report?.outcome).toBe('Failed');
    expect(practiceFeedback(p).improvements).toContain('Approved drafting and indexing available');
    expect(practiceFeedback(p).strengths).toContain('External delivery permission removed');
  });
  it('reports patch verification and rejected deployments without recomputing the score',()=>{
    const {state}=practiceFixture();
    let p=startPractice(state,patching.id,1)!;
    p=practicePatch(p,{type:'inspect',device:'desk'});
    p=practicePatch(p,{type:'patch',device:'desk',patch:'beta'});
    expect(practiceFeedback(p)).toMatchObject({verified:0,total:3,rejectedDeployments:1});
    for(const d of patching.config.devices){
      p=practicePatch(p,{type:'inspect',device:d.id});
      if(d.required)p=practicePatch(p,{type:'patch',device:d.id,patch:d.required});
      p=practicePatch(p,{type:'verify',device:d.id});
    }
    p=practicePatch(p,{type:'submit'});
    expect(p.report?.score).toBe(90);
    expect(practiceFeedback(p)).toMatchObject({verified:3,total:3,rejectedDeployments:1,improvements:[]});
  });
  it('uses actual promotion events, filters history without mutation and labels missing replay',()=>{
    const {state,campaign}=practiceFixture();
    const s=campaignStatistics(state,campaign),before=JSON.stringify(s.history);
    expect(s.promotions).toEqual([{from:'Intern',to:'Junior',jobId:'network-021',attempt:3},{from:'Junior',to:'Senior Analyst',jobId:'patching-052',attempt:6}]);
    expect(filterHistory(s.history,{jobId:'nd-014',career:'Intern',outcome:'Failed'}).map(e=>e.attempt)).toEqual([1]);
    expect(filterHistory(s.history,{jobId:'All',career:'Senior Analyst',outcome:'All'}).map(e=>e.jobId)).toEqual(['ai-073','university-061']);
    expect(filterHistory(s.history,{jobId:'nd-014',career:'Senior Analyst',outcome:'All'})).toEqual([]);
    expect(JSON.stringify(s.history)).toBe(before);
    expect(campaignStatistics(state).promotions).toBeNull();
    expect(campaignStatistics(initial(),{version:2,id:'empty',events:[],legacyWorkThrough:0}).promotions).toEqual([]);
  });
});
