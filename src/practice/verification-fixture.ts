/** Test/preview fixture only: build a genuine historical journal through the original reducer. */
import { initial, transition, type Action } from '../game';
import { jobs } from '../jobs';
import { recordAction, type Campaign } from '../save';
import type { Operation } from '../operations/runtime';
import type { Action as PatchAction } from '../simulations/patching/model';

export function practiceFixture(completedCount=7){
  let state=initial();
  let campaign:Campaign={version:2,id:'rd5-practice-fixture',experience:'operations-v1',legacyWorkThrough:0,events:[]};
  function step(action:Action){
    const next=transition(state,action);
    if(next===state)throw Error('Fixture rejected: '+JSON.stringify(action));
    campaign=recordAction(campaign,state,action);
    state=next;
  }
  function operation(payload:Operation){
    step({type:'operate',jobId:state.activeJobId!,attempt:state.attempt,revision:state.operations!.revision,moduleId:'operations',schemaVersion:1,payload});
  }
  function patch(action:PatchAction){
    step({type:'simulation',jobId:state.activeJobId!,attempt:state.attempt,step:state.simulationStep!,action});
  }
  for(const job of jobs.slice(0,completedCount)){
    if(job.id==='nd-014'){
      step({type:'start',jobId:job.id,experience:'operations-v1'});
      step({type:'hint',jobId:job.id,revision:0,index:0});
      operation({tool:'verify'});
      step({type:'submit',jobId:job.id,attempt:state.attempt,revision:state.operations!.revision});
      step({type:'retry',jobId:job.id});
      operation({tool:'Identity desk',action:{type:'resetCredentials',accountId:'owner'}});
      operation({tool:'Identity desk',action:{type:'setRecovery',accountId:'owner',recoveryId:'backup'}});
      operation({tool:'Identity desk',action:{type:'revokeSession',sessionId:'tablet'}});
      operation({tool:'verify'});
      step({type:'submit',jobId:job.id,attempt:state.attempt,revision:state.operations!.revision});
    }else{
      step({type:'start',jobId:job.id});
      if(job.kind==='investigation'){
        for(const q of job.questions)step({type:'answer',jobId:job.id,id:q.id,value:q.answer});
        for(const id of job.citations)step({type:'pin',jobId:job.id,id,pinned:true});
        step({type:'submit',jobId:job.id,attempt:state.attempt});
      }else{
        for(const d of job.config.devices){
          patch({type:'inspect',device:d.id});
          if(d.required)patch({type:'patch',device:d.id,patch:d.required});
          patch({type:'verify',device:d.id});
        }
        patch({type:'submit'});
      }
    }
    if(state.completed.length===2){
      step({type:'hire',employeeId:'kit'});
      step({type:'buyCosmetic',cosmeticId:'desk-carbon'});
      step({type:'work',from:0,to:60});
    }
  }
  return {state,campaign};
}
