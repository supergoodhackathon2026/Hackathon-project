import {advancementProgress} from "../puzzle/rules";
import {careers,careerRank,jobs} from "../jobs";
import {transition,type State} from "../game";
/** Presentation selector; uses the actual existing career thresholds. */
export function promotionProgress(state:Pick<State,"career"|"completed"|"puzzle">){
 if(state.puzzle)return advancementProgress(state.puzzle);
 const rank=careerRank(state.career);
 const levelJobs=jobs.filter(j=>j.career===state.career);
 return {completed:levelJobs.filter(j=>state.completed.includes(j.id)).length,
 required:careers[rank].completedRequired??levelJobs.length,next:careers[rank+1]?.name??null};
}
/** Preview only: run the same pure reducer against the current state.
 * Never dispatch, save or replace the authoritative state from this result.
 * No preview before a current verification; no reimplementation of settlement.
 */
export function filingPreview(state:State){
 const session=state.operations;
 if(state.status!=="active"||!session?.state.verified)return null;
 const next=transition(state,{type:"submit",jobId:session.jobId,attempt:state.attempt,revision:session.revision});
 if(next===state||!next.result)return null;
 const {score,tier,delta}=next.result;
 return {score,tier,delta,endsCampaign:next.balance<=0};
}
