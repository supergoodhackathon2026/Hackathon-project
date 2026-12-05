import { useState } from "react";
import { createRoot } from "react-dom/client";
import { jobs } from "../jobs";
import { ContractBoard } from "./ContractBoard";
import { initialContracts, transitionContracts, settlementForReport, afterReport, serializeContracts, restoreContracts,
  type ContractAction, type ContractContext, type ContractState } from "./contracts";
import "../style.css";

const exampleContext = (junior = false): ContractContext => ({
  career:junior?"Junior":"Intern", reputation:junior?16:0, balance:1000,
  completed:junior?jobs.filter(j=>j.career==="Intern").map(j=>j.id):[],
  status:"available", result:null, activeJobId:null, attempt:junior?2:0,
});
function Preview() {
  const [fixture,setFixture]=useState<{context:ContractContext;contracts:ContractState;message:string}>(()=>({context:exampleContext(),contracts:initialContracts(),message:""}));
  const {context,contracts,message}=fixture;
  function reset(junior=false) { setFixture({context:exampleContext(junior),contracts:initialContracts(),message:""}); }
  function dispatch(action:ContractAction) {
    setFixture(previous=>{
      const next=transitionContracts(previous.contracts,previous.context,action);
      if(next===previous.contracts) return {...previous,message:"Offer no longer available."};
      const active=next.accepted && action.type==="acceptContract";
      return {contracts:next,context:active?{...previous.context,status:"active",result:null,activeJobId:next.accepted!.jobId,attempt:next.accepted!.initialAttempt}:previous.context,
        message:active?"Example job started with locked terms. No money was credited.":"Offer declined; the original assignment remains available."};
    });
  }
  function completeExample() {
    setFixture(previous=>{
      const before=previous.context;
      const job=jobs.find(j=>j.id===before.activeJobId);
      if(!job) return previous;
      const amount=settlementForReport(previous.contracts,before,job,before.attempt,100,"Exceptional");
      if(amount===null) return previous;
      const after:ContractContext={...before,status:"result",result:{tier:"Exceptional"},completed:[...before.completed,job.id]};
      return {context:after,contracts:afterReport(previous.contracts,before,after,job.id,before.attempt),message:"Example settlement: $"+amount.toLocaleString("en-US")+". No real campaign balance was changed."};
    });
  }
  return <main>
    <h1>Contract board preview</h1>
    <p>This isolated fixture does not use localStorage or alter the actual campaign. The game integration will use the authoritative job-start and report-settlement reducer.</p>
    <div className="panel contract-preview-controls">
      <button onClick={()=>reset()}>Reset Intern example</button>
      <button onClick={()=>reset(true)}>Reset Junior example</button>
      <label>Example reputation <input aria-label="Example reputation" type="range" min={0} max={100} value={context.reputation}
        onChange={e=>{const reputation=Number(e.target.value);setFixture(old=>({...old,context:{...old.context,reputation}}));}}/>{context.reputation}</label>
      <button disabled={!contracts.accepted} onClick={completeExample}>Simulate perfect report</button>
      <button onClick={()=>setFixture(old=>({...old,contracts:restoreContracts(JSON.parse(JSON.stringify(serializeContracts(old.contracts))),old.context),message:"Contract snapshot round-trip verified."}))}>Round-trip snapshot</button>
    </div>
    {message&&<p role="status">{message}</p>}
    <ContractBoard context={context} contracts={contracts} onAction={dispatch}/>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Preview/>);
