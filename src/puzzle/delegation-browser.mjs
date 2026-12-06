import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4197",dir="assistant-evidence",key="night-shift.campaign.v1";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","4197","--strictPort"],{stdio:"ignore"});
await mkdir(dir,{recursive:true});let browser;
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}assert.ok(ready);
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 const page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:"reduce"});
 const errors=[],external=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith("data:"))external.push(r.url())});
 page.on("dialog",d=>d.accept());page.setDefaultTimeout(10000);
 const btn=name=>page.getByRole("button",{name,exact:true});
 const click=name=>btn(name).click();
 const card=name=>page.locator("article.review").filter({has:page.getByRole("heading",{name,exact:true})});
 const kit=()=>card("Kit Rowan"),dev=()=>card("Dev Park");
 const app=title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const show=loc=>loc.waitFor({state:"visible"});
 const shot=async(name,locator)=>{if(locator)await locator.scrollIntoViewIfNeeded();await page.screenshot({path:dir+"/"+name+".png",animations:"disabled",fullPage:true})};
 const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const state=()=>page.evaluate(async key=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(key)))},key);
 const noIncome=async before=>{const after=await state();assert.equal(after.balance,before.balance);assert.deepEqual(after.ledger,before.ledger);assert.equal(after.reputation,before.reputation);assert.deepEqual(after.completed,before.completed);assert.equal(after.career,before.career);assert.equal(after.workTime,before.workTime);assert.deepEqual(after.result,before.result);};
 async function seed(kind){
  await page.goto(origin);
  await page.evaluate(async({key,kind})=>{
   const {delegationFixture}=await import("/src/puzzle/delegation-fixture.ts");
   const p=delegationFixture(kind==="legacy"?2:3);
   if(kind==="legacy"){p.start("nd-014");p.identity();p.start("network-021");p.network();p.step({type:"hire",employeeId:"kit"});}
   else if(kind==="first"){p.start("nd-014");}
   else if(kind==="network"){p.step({type:"hire",employeeId:"kit"});p.step({type:"hire",employeeId:"dev"});p.start("nd-014");p.identity();p.start("network-021");}
   else if(kind==="advanced"){p.step({type:"hire",employeeId:"kit"});p.step({type:"hire",employeeId:"dev"});p.throughJunior();p.start("breach-047");p.breach();p.start("patching-052");p.patching();p.start("university-061");p.university();p.start("ai-073");}
   localStorage.setItem(key,JSON.stringify(p.campaign));localStorage.setItem("night-shift.preferences.v1",JSON.stringify({version:1,reducedMotion:true,interactiveTutorial:false,contextualGuidance:false}));
  },{key,kind});
  await page.reload();await click("Continue Game");
  if(kind!=="legacy"&&await btn("Resume job").count())await click("Resume job");
 }
 async function openStaff(count,legacy=false){const summary=page.getByText((legacy?"Assistants":"Request Assistance")+" ("+count+" hired)",{exact:true});await show(summary);if(!(await summary.evaluate(e=>e.closest("details").open)))await summary.click();}
 const choose=async(employee,id)=>{await employee.getByLabel("Choose task",{exact:true}).selectOption(id);};
 await seed("first");
 await openStaff(0);
 assert.equal(await page.locator(".ns-delegate-tasks button").count(),0);
 await shot("01-hiring",kit());
 await kit().getByRole("button",{name:"Hire Kit Rowan",exact:true}).click();await kit().getByRole("button",{name:"Confirm hire",exact:true}).click();
 await show(page.getByText("Request Assistance (1 hired)",{exact:true}));
 await dev().getByRole("button",{name:"Hire Dev Park",exact:true}).click();await dev().getByRole("button",{name:"Confirm hire",exact:true}).click();
 await show(page.getByText("Request Assistance (2 hired)",{exact:true}));
 const before=await state();
 await click("Kit Rowan · Assign task");
 assert.ok(await kit().evaluate(e=>document.activeElement===e));
 await choose(kit(),"rotate-exposed-credential");
 await kit().getByRole("button",{name:"Assign: Rotate exposed planner credential",exact:true}).click();
 await show(kit().getByRole("button",{name:"Complete: Rotate exposed planner credential",exact:true}));
 await shot("02-assigned",kit());
 await app("Identity desk");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");
 await show(kit().getByText("Needs reassignment",{exact:true}));
 assert.equal(await kit().getByRole("button",{name:"Complete: Rotate exposed planner credential",exact:true}).count(),0);
 await shot("03-stale-assignment",kit());
 await kit().getByRole("button",{name:"Reassign: Rotate exposed planner credential",exact:true}).click();
 await kit().getByRole("button",{name:"Complete: Rotate exposed planner credential",exact:true}).click();
 await show(kit().getByText("Planner credential exposure: cleared.",{exact:false}));
 assert.equal((await state()).operations.state.identity.accounts.find(a=>a.id==="owner").credentialExposed,false);
 assert.equal((await state()).operations.state.verified,false);
 await noIncome(before);
 assert.equal(await kit().locator(".ns-delegate-tasks button").count(),0);
 await click("Dev Park · Assign task");await choose(dev(),"review-auth-inventory");
 await dev().getByRole("button",{name:"Assign: Review authentication inventory",exact:true}).click();
 await dev().getByRole("button",{name:"Complete: Review authentication inventory",exact:true}).click();
 await show(dev().getByText("recorded sign-in events",{exact:false}));
 await noIncome(before);await shot("04-completed-two-assistants",dev());
 const completed=await saved();await page.reload();await click("Continue Game");await openStaff(2);
 await show(kit().getByText("Planner credential exposure: cleared.",{exact:false}));assert.deepEqual(await saved(),completed);
 await app("Verify & file");assert.equal(await btn("File service report").count(),0);await click("Verify configuration");await show(btn("File service report"));
 assert.equal((await state()).operations.state.verified,true);
 await seed("network");await openStaff(2);
 const netBefore=await state();
 // Use the stable rendered capability and label from the catalog rather than guessing a device ID.
 const networkTask=await page.evaluate(async key=>{const {restore}=await import("/src/save.ts");const {availableAssistantTasks}=await import("/src/puzzle/delegation.ts");return availableAssistantTasks(restore(JSON.parse(localStorage.getItem(key))),"kit").find(t=>t.id==="inspect-guest-ap").label},key);
 await choose(kit(),"inspect-guest-ap");
 await kit().getByRole("button",{name:"Assign: "+networkTask,exact:true}).click();
 await show(kit().getByRole("button",{name:"Complete: "+networkTask,exact:true}));
 await dev().getByLabel("Choose task",{exact:true}).locator("option[value=inspect-guest-ap]").waitFor({state:"detached"});
 assert.equal(await dev().getByLabel("Choose task",{exact:true}).locator("option[value=inspect-guest-ap]").count(),0);
 await kit().getByRole("button",{name:"Complete: "+networkTask,exact:true}).click();
 await show(kit().getByText("in the simulated network inventory.",{exact:false}));
 assert.ok((await state()).operations.state.network.inspectedDevices.includes("guest-ap"));await noIncome(netBefore);await shot("05-network-inspection",kit());
 await choose(dev(),"correct-guest-segment");
 await dev().getByRole("button",{name:"Assign: Correct inspected wireless segment",exact:true}).click();
 await show(dev().getByRole("button",{name:"Complete: Correct inspected wireless segment",exact:true}));
 await dev().getByRole("button",{name:"Complete: Correct inspected wireless segment",exact:true}).click();
 await show(dev().getByText("Guest VLAN. Check the remaining requirements",{exact:false}));
 const changed=await state();assert.equal(changed.operations.state.settings.vlan,"Guest VLAN");assert.equal(changed.operations.state.settings.guest,"Allow");assert.equal(changed.operations.state.verified,false);await noIncome(netBefore);await shot("05b-network-correction",dev());
 await seed("advanced");await openStaff(2);
 await show(kit().getByText("Kit supports introductory assignments only.",{exact:true}));
 const advancedBefore=await state();
 await choose(dev(),"review-dependency-health");
 await dev().getByRole("button",{name:"Assign: Review effective dependency status",exact:true}).click();
 await dev().getByRole("button",{name:"Complete: Review effective dependency status",exact:true}).click();
 await show(dev().getByText("Shared scheduler: running",{exact:false}));await noIncome(advancedBefore);
 await app("Process manager");await page.locator(".ns-system-processes button").filter({hasText:"Shared scheduler"}).click();await click("Suspend process");
 await show(dev().getByText("This is not a live check or final verification.",{exact:false}));
 await shot("06-advanced-historical-snapshot",dev());
 await page.setViewportSize({width:390,height:844});await shot("07-mobile-delegation",dev());
 assert.ok(await dev().locator(".ns-delegate").evaluate(e=>e.scrollWidth<=e.clientWidth+1),"Delegation panel overflow");
 await page.setViewportSize({width:1366,height:900});
 await seed("advanced");await openStaff(2);const containmentBefore=await state();
 await choose(dev(),"quarantine-outbound-items");
 await dev().getByRole("button",{name:"Assign: Quarantine pending outbound items",exact:true}).click();
 await show(dev().getByRole("button",{name:"Complete: Quarantine pending outbound items",exact:true}));
 await dev().getByRole("button",{name:"Complete: Quarantine pending outbound items",exact:true}).click();
 await show(dev().getByText("Quarantined. Check the remaining requirements",{exact:false}));
 const contained=await state();assert.equal(contained.operations.state.settings.queue,"Quarantined");assert.equal(contained.operations.state.verified,false);assert.equal(contained.operations.state.system.suspended.length,0);await noIncome(containmentBefore);await shot("07b-containment",dev());
 await seed("legacy");await openStaff(1,true);await show(kit().getByText("on completion",{exact:false}));
 assert.equal(await kit().locator(".ns-delegate").count(),0);await shot("08-historical-assistant",kit());
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log("PASS actual campaign hiring, stale assignment, accepted remediation, duplicate reservation, two assistants, reload, player verification, advanced scope and legacy presentation");
}finally{await browser?.close();server.kill()}
