import { useEffect, useRef, useState } from "react";
import "./experience.css";
export const tutorialSteps = [
 {title:"Think like an investigator",text:"Cybersecurity investigations establish what happened, which systems were affected, and what response is justified. Separate observations from assumptions; all cases in this game are fictional."},
 {title:"Read the briefing",text:"The briefing explains the client's problem. Read the instructions and report questions to understand what you must establish before choosing evidence."},
 {title:"Explore evidence",text:"Open Evidence, filter by source, search for words or identifiers, and sort by time. Compare records from different sources. An attempted action is not necessarily a completed action."},
 {title:"Support your findings",text:"Pin records that directly support your conclusions. You have a limited number of citations. Remove a pin to replace it; pinning a record does not prove it is correct."},
 {title:"Complete the report",text:"Choose a finding for each question and provide the required number of citations. Submit when ready. The result reflects your findings and evidence; review feedback before continuing."},
 {title:"Manage your career",text:"Hints cost in-game money, become more specific, and remain readable after purchase. Strong results earn rewards; failed work can cost money. A zero balance ends the campaign. Completing primary jobs advances your career and unlocks harder work."}
] as const;
export function Tutorial({onDismiss,onComplete}:{onDismiss:()=>void;onComplete:()=>void}){
 const [step,setStep]=useState(0);
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{heading.current?.focus()},[step]);
 const item=tutorialSteps[step];
 return <section className="panel ix-learning" aria-label="Beginner tutorial">
 <p className="eyebrow">Beginner tutorial · {step+1}/{tutorialSteps.length}</p>
 <h2 ref={heading} tabIndex={-1}>{item.title}</h2><p>{item.text}</p>
 <div className="actions"><button onClick={onDismiss}>Skip tutorial</button><button disabled={step===0} onClick={()=>setStep(s=>s-1)}>Previous</button>
 <button className="primary" onClick={()=>step===tutorialSteps.length-1?onComplete():setStep(s=>s+1)}>{step===tutorialSteps.length-1?"Finish tutorial":"Next"}</button></div>
 </section>
}
