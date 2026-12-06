// RD7 owns shared UI; use only on a disposable checkout for browser verification.
import {readFile,writeFile} from "node:fs/promises";
if(!process.argv.includes("--test-only"))throw Error("Disposable checkout only");
const p="src/operations/OperationsDesk.tsx";
let s=await readFile(p,"utf8");
const old='documentation={<details><summary>How to work a ticket</summary><p>Read the client request and inspect the records. Use the applications on the left to change the affected systems. Verify for free as you work. Unchanged successful checks stay visible. Recheck affected objectives and run a final verification before filing. {practice?"Practice uses general tool documentation only; no campaign hints or payments.":"Supervisor hints show their price before purchase."}</p></details>}';
if(s.split(old).length!==2)throw Error("Expected exact baseline documentation mount");
s='import {TicketGuidance} from "../simulations/beginner/TicketGuidance";\n'+s.replace(old,'documentation={<TicketGuidance context={!app||app==="Client records"?"record":app==="Verify & file"?"verify":"investigate"} enabled={true} checks={{verified:verification.filter(o=>o.status==="verified").length,total:verification.length,current:false}}/>}');
await writeFile(p,s);
