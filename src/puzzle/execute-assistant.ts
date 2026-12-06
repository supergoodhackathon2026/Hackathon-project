import {transition,type State} from "../game";
import {recordAction,type Campaign} from "../save";
import {assistantScope,type DelegationAction} from "./delegation";

/** A single controller transaction. Both existing replayable events must succeed
 * before either is written. Caller supplies the current journal under its save lock. */
export function executeAssistantAssignment(campaign:Campaign,state:State,action:DelegationAction):Campaign {
 if(action.type==="completeAssistantTask")return recordAction(campaign,state,action);
 const assigned=transition(state,action);
 if(assigned===state)return campaign;
 const scope=assistantScope(assigned);
 if(!scope||assigned.activeJobId!==action.jobId||assigned.attempt!==action.attempt)return campaign;
 const journal=recordAction(campaign,state,action);
 if(journal===campaign)return campaign;
 const complete:DelegationAction={...action,...scope,type:"completeAssistantTask"};
 const completed=recordAction(journal,assigned,complete);
 return completed===journal?campaign:completed;
}
