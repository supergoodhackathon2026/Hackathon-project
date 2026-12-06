import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir,readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4199",route=process.argv[2]||"side",dir="puzzle-integrated-"+route,key="night-shift.campaign.v1";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","4199","--strictPort"],{stdio:"inherit"});
let browser,page;
try {
 await mkdir(dir,{recursive:true});
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}assert.ok(ready);
 browser=await chromium.launch({headless:true});
 page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:"reduce",acceptDownloads:true});
 page.setDefaultTimeout(12000);page.on("dialog",d=>d.accept());
 const errors=[],external=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith("data:")&&!r.url().startsWith("blob:"))external.push(r.url())});
 const button=name=>page.getByRole("button",{name,exact:true}),click=name=>button(name).click();
 const app=async title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const state=()=>page.evaluate(async k=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(k)))},key);
 const capture=async name=>{for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){await page.setViewportSize({width,height});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:dir+"/"+name+"-"+width+"x"+height+".png",fullPage:true,animations:"disabled"});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" horizontal overflow "+width)}await page.setViewportSize({width:1366,height:900})};
 const change=async(label,value)=>{const control=page.getByRole("combobox",{name:new RegExp("^"+label)});await control.selectOption(value);for(let i=0;i<100&&await control.inputValue()!==value;i++)await new Promise(r=>setTimeout(r,30));assert.equal(await control.inputValue(),value)};
 const record=async(id)=>{await app("Evidence vault");await page.getByLabel("Search records").fill(id);await page.getByRole("group",{name:"Matching evidence"}).getByRole("button",{name:new RegExp(" · "+id+" · ")}).click();if(await button("Collect evidence").isEnabled())await click("Collect evidence");await click("Preserve snapshot")};
 const process=async(name,verb)=>{await app("Process manager");await page.getByLabel("Process list").getByRole("button").filter({hasText:name}).click();await click(verb+" process")};
 const device=async(name,link)=>{await app("Network map");await click("Device list");await click("Inspect "+name);await page.getByLabel("Network inspector").getByRole("button",{name:new RegExp("^"+link+" ·")}).click()};
 const configure=async(label,value)=>{await app("Configuration console");await change(label,value)};
 const heading=name=>page.getByRole("heading",{name,exact:true}).first().waitFor();
 async function open(id,recovery=false){await click("Open career map");await heading("Career map");assert.equal(await page.locator(".nsdc-job").count(),13);assert.equal(await page.locator('[data-job-status="unregistered"]').count(),0);await page.locator('[data-job="'+id+'"]').getByRole("button",{name:recovery?"Unpaid recovery":"Choose assignment",exact:true}).click();await page.waitForFunction(async({key,id})=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(key))).activeJobId===id},{key,id});}
 async function file(tier="Exceptional",patch=false){if(!patch){await app("Verify & file");await click("Verify configuration");await click("File service report")}else await click("Submit job");await page.locator(".ns-db-score").getByText(tier,{exact:true}).waitFor();const s=await state();assert.equal(s.result.tier,tier);if(tier==="Exceptional")assert.equal(s.result.score,100);console.log("FILE",s.activeJobId,s.result.tier,s.result.delta,s.balance);return s}
 async function back(){await click("Return to dashboard")}
 async function knowledge(expected){await click("Knowledge library");const select=page.getByLabel("Knowledge level",{exact:true});assert.equal(await select.locator("option:not([disabled])").count(),expected+1);await click("Return to tool")}
 async function records(){
  const before=await saved(),active=await state(),id=active.activeJobId;
  const desk=page.locator(".hd-client-information");
  await desk.waitFor();
  assert.equal(await desk.count(),1);
  for(const label of ["Client Records","Summary","Original Records and Evidence","Business requirements","Services that must remain available"])await desk.getByRole("heading",{name:label,exact:true}).waitFor();
  if(id!=="patching-052"){
   assert.equal(await page.locator(".wsd-documentation").count(),1);
   assert.equal(await page.locator(".beginner-ticket-guide").count(),1);
   assert.deepEqual((await page.locator(".wsd-nav .wsd-app strong").allTextContents()).slice(0,2),["Desktop","Client records"]);
   // Compatibility route is retained until RD7/RD6 remove it; content is identical.
   const original=await desk.locator(".hd-original h3 button").allTextContents();
   await app("Client records");await desk.waitFor();
   assert.deepEqual(await desk.locator(".hd-original h3 button").allTextContents(),original);
   await click("Read Client Records");await desk.waitFor();
   assert.equal(await page.locator("#client-records").evaluate(el=>document.activeElement===el),true);
  }
  const rows=desk.locator(".hd-original h3 button");const count=await rows.count();assert.ok(count>0,id+" originals");
  assert.equal(await desk.locator(".hd-original-body:visible").count(),0);
  if(["nd-014","personal-033","side-account-recovery"].includes(id)){assert.equal(await desk.locator(".hd-owner-note:visible").count(),2);assert.equal(await desk.locator(".hd-owner-note p:visible").count(),2)}
  await desk.getByRole("button",{name:"Expand All",exact:true}).focus();await page.keyboard.press("Enter");
  assert.equal(await desk.locator(".hd-original-body:visible").count(),count);
  assert.ok(await desk.getByRole("button",{name:"Expand All",exact:true}).isDisabled());
  await rows.first().focus();await page.keyboard.press("Enter");assert.equal(await desk.locator(".hd-original-body:visible").count(),count-1);
  await rows.first().click();assert.equal(await desk.locator(".hd-original-body:visible").count(),count);
  for(const [width,height] of [[1366,768],[390,844]]){
   await page.setViewportSize({width,height});
   assert.ok(await desk.evaluate(e=>e.scrollWidth<=e.clientWidth+1),id+" overflow "+width);
   await desk.scrollIntoViewIfNeeded();
   if(width===390||["nd-014","side-basic-connectivity","side-network-outage","patching-052"].includes(id))await page.screenshot({path:dir+"/desktop-"+id+"-"+width+".png",animations:"disabled",fullPage:true});
  }
  await page.setViewportSize({width:1366,height:900});
  await desk.getByRole("button",{name:"Collapse All",exact:true}).click();
  assert.equal(await desk.locator(".hd-original-body:visible").count(),0);
  assert.ok(await desk.getByRole("button",{name:"Collapse All",exact:true}).isDisabled());
  await click("Knowledge library");assert.ok(await page.locator(".edu-results .edu-star").count()>=3);await click("Return to tool");
  assert.deepEqual(await saved(),before);assert.deepEqual(await state(),active);
  console.log("PASS consolidated read-only Desktop, original record controls and knowledge: "+id);
 }
 async function incident(id){const campus=id==="university-061";if(campus){await app("Network map");await click("Inspect Lab administration console")}const ids=campus?["U03","U06","U08"]:["I3","D2"];for(const evidence of ids)await record(evidence);await app("Response console");for(const evidence of ids)await click("Append "+evidence);const region=page.getByRole("region",{name:"Incident containment"});const endpoint=campus?"Lab administration console":"Remote export workstation";if(!campus)await region.locator(".ir-records button").filter({hasText:endpoint}).click();await change(endpoint,"Isolated");const session=campus?"Session C-77":"Session HV-29";await region.locator(".ir-records button").filter({hasText:session}).click();await change(session,"Revoked");if(campus){await change("Research share → external transfer","Deny");await change("Exam platform service","Running")}}
 async function solveSide(id){
  if(id==="side-account-recovery"){
   await record("OR2");await app("Identity desk");await click("Inspect event OA1");await click("Inspect linked account");await click("Enable account");await click("Recovery");await change("Recovery channel","verified");await click("Sessions");await page.locator('[data-session-id="clerk-terminal"]').getByRole("button",{name:/Restore/}).click();
  }else if(id==="side-basic-connectivity"){
   await device("Reception workstation","R7");await record("MP2");await configure("Reception access port","Office");
  }else if(id==="side-folder-permissions"){
   await record("BA1");await record("BA2");await configure("Designers · project drawings","Edit");await change("External reviewer · project drawings","Read");
  }else if(id==="side-service-configuration"){
   await record("JW1");await process("Order database","Restore");await configure("Order intake queue","Accepting");
  }else if(id==="side-network-outage"){
   await device("Diagnostics console","Diagnostics uplink");await record("RC2");await record("RC3");await configure("Diagnostics → archive","Allow");await change("Archive service","Running");
  }else{
   await record("LM2");await record("LM3");await process("Retired public export","Suspend");await configure("Retired export permission","Denied");await change("Catalogue service identity","Catalogue read");await change("Archive synchronization identity","Archive write");await process("Credential broker","Restore");
  }

 }
 await page.goto(origin);await click("Start tutorial");await page.locator(".training-workspace").waitFor();await capture("training");await click("Pause training");assert.equal(await saved(),null);await click("New Game");await heading("Intern dashboard");assert.deepEqual([(await saved()).version,(await saved()).economyVersion,(await saved()).rulesVersion],[4,3,2]);assert.equal((await state()).balance,1000);await knowledge(1);await click("Open career map");await capture("career-map");await click("Return to previous screen");
 if(route==="side"){
  await open("nd-014");await records();await file("Failed");await back();
  await open("side-account-recovery");await records();await file("Failed");const paid=(await state()).reports;await back();
  await open("side-account-recovery",true);const balance=(await state()).balance;await app("Supervisor hints");await click("Buy hint · $0");await file("Failed");assert.equal((await state()).balance,balance);await back();
  await open("side-account-recovery",true);await page.getByText("Request Assistance (0 hired)",{exact:true}).click();const kit=page.locator("article.review").filter({has:page.getByRole("heading",{name:"Kit Rowan",exact:true})});await kit.getByRole("button",{name:"Hire Kit Rowan",exact:true}).click();await kit.getByRole("button",{name:"Confirm hire",exact:true}).click();await page.getByText("Request Assistance (1 hired)",{exact:true}).waitFor();const hired=await state();assert.equal(hired.balance,balance-180);await kit.getByRole("button",{name:"Assign: Collect manager authorization",exact:true}).click();await kit.getByRole("button",{name:"Complete: Collect manager authorization",exact:true}).click();await page.waitForFunction(async key=>{const {restore}=await import("/src/save.ts");return Object.values(restore(JSON.parse(localStorage.getItem(key))).puzzle.tasks).some(t=>t.status==="completed")},key);const delegated=await state();assert.equal(delegated.balance,hired.balance);assert.deepEqual(delegated.ledger,hired.ledger);assert.equal(delegated.workTime,hired.workTime);await capture("assistant");await solveSide("side-account-recovery");await file();assert.equal((await state()).balance,balance-180);assert.deepEqual((await state()).reports,paid);await capture("unpaid-recovery-report");await back();
  for(const id of ["side-basic-connectivity","side-folder-permissions","breach-047","side-service-configuration","side-network-outage","side-app-dependency"]){await open(id);await records();if(id==="breach-047")await incident(id);else await solveSide(id);if(id==="side-basic-connectivity"){const before=(await state()).balance;await configure("Print queue service","Stopped");await page.waitForFunction(async({key,before})=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(key))).balance===before-15},{key,before});assert.equal((await state()).balance,before-15);await configure("Print queue service","Running");assert.equal((await state()).balance,before-15);await capture("harm-feedback")}await file();await back();}
 }else{
  for(const id of ["nd-014","network-021","personal-033","breach-047","patching-052","university-061","ai-073"]){await open(id);await records();
   if(id==="nd-014"){await app("Identity desk");await click("Accounts");await click("Reset credentials");await click("Recovery");await change("Recovery channel","backup");await click("Sessions");await click("Revoke · Tablet browser");await capture("identity");}
   else if(id==="network-021"){await app("Network map");await click("Inspect Guest access point");await app("Firewall console");await change("Guest access port","Guest VLAN");await change("Guest → inventory","Deny")}
   else if(id==="personal-033"){await app("Identity desk");await click("Sessions");await click("Revoke · Tablet browser");await click("Recovery");await change("Recovery channel","backup");await app("Application grants");await change("Mailbox authentication","Passkey");await change("DocSort Demo","Revoked")}
   else if(id==="breach-047"||id==="university-061")await incident(id);
   else if(id==="patching-052"){await click("Inspect device");await click("Deploy 2.2");await click("Verify security");await click("Inventory server — Pending");await click("Inspect device");await click("Deploy 4.1");await click("Verify security");await click("Manager laptop — Pending");await click("Inspect device");await click("Verify security")}
   else{await app("Process manager");await page.locator(".ns-system-processes button").filter({hasText:"Outbound worker"}).click();await click("Suspend process");await app("Policy console");await click("Revoke external-send");await click("Human review");await click("Quarantine pending items")}
   await file("Exceptional",id==="patching-052");await back();if(id==="network-021")await knowledge(2);if(id==="patching-052")await knowledge(3);
  }
 }
 await heading("Campaign complete");const completed=await state();assert.equal(completed.career,"Senior Analyst");assert.equal(Object.keys(completed.puzzle.credits).length,7);await capture("victory");await page.reload();await click("Continue Game");await heading("Campaign complete");assert.deepEqual(await state(),completed);
 await click("Settings & saves");const downloadPromise=page.waitForEvent("download");await click("Export Save");const download=await downloadPromise;const exported=await readFile(await download.path());await page.getByLabel("Import Save",{exact:true}).setInputFiles({name:"puzzle.json",mimeType:"application/json",buffer:exported});await click("Confirm import and replace");await click("Continue Game");await heading("Campaign complete");assert.deepEqual(await state(),completed);
 const finishedJournal=await saved();await click("Settings & saves");await page.getByLabel("Import Save",{exact:true}).setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from("{")});await page.getByText("Invalid JSON save file.",{exact:true}).waitFor();assert.deepEqual(await saved(),finishedJournal);await click("Return to previous screen");
 await page.locator(".nsdc-more summary").click();await click("Career history");await heading("Career history");assert.equal(await button("Completed-job practice").count(),0);assert.equal(await page.locator(".ns-practice-table tbody tr").count(),route==="side"?10:7);assert.equal(await page.locator(".ns-practice-promotions li").count(),2);await capture("career-history");if(route==="side"){const recovery=page.locator(".ns-practice-table tbody tr").filter({hasText:"Recovery"}).filter({hasText:"Exceptional"});assert.equal(await recovery.count(),1);await recovery.getByRole("button",{name:"Open educational report",exact:true}).click();await heading("Historical report review");await page.getByText(/Filed unpaid recovery/).waitFor();await back()}else await click("Exit history");assert.deepEqual(await saved(),finishedJournal);
 await page.getByRole("button",{name:/Achievement collection/}).click();await heading("Achievements");await page.locator("[data-unlocked=true]").filter({has:page.getByRole("heading",{name:"Career Complete",exact:true})}).waitFor();await capture("achievements");await click("Return to previous screen");assert.deepEqual(await saved(),finishedJournal);
 if(route==="side"){
  await click("Restart campaign");await click("Restart campaign");await heading("Intern dashboard");assert.equal((await saved()).version,4);assert.equal((await saved()).events.length,0);await open("nd-014");await app("Identity desk");await click("Accounts");
  const before=await state();await page.context().setOffline(true);await click("Reset credentials");await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).events.at(-1)?.payload?.action?.type==="resetCredentials",key);assert.equal((await state()).balance,before.balance);await page.context().setOffline(false);
  // Accepted repeated harmful changes alone can exhaust the balance; no synthetic financial state.
  for(let i=0;i<Math.ceil(before.balance/15);i++){await click("Disable account");if(i+1<Math.ceil(before.balance/15))await click("Enable account")}
  await heading("Bankruptcy");assert.equal((await state()).balance,0);await capture("bankruptcy");await page.reload();await heading("Bankruptcy");await click("Restart campaign");await click("Restart campaign");await heading("Intern dashboard");assert.equal((await saved()).events.length,0);assert.equal((await saved()).version,4);assert.equal((await state()).balance,1000);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log("PASS integrated",route,"campaign, actual controls, victory, reload, export/import");
} catch(e){console.error(e);if(page){await page.screenshot({path:dir+"/failure.png",fullPage:true}).catch(()=>{});console.error((await page.locator("body").innerText().catch(()=>"")).slice(0,5000))}throw e} finally {await browser?.close();server.kill()}
