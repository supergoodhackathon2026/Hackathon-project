import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir,readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4199",route=process.argv[2]||"side",dir="puzzle-integrated-"+route,sandbox=route==="sandbox",key=sandbox?"night-shift.developer.v1":"night-shift.campaign.v1",historical=route==="side-v1",sideRoute=route!=="main"&&!sandbox,version=historical?1:2;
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
 const progress=j=>{const {activeTimeMs,...rest}=j;return rest};
 const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const state=()=>page.evaluate(async k=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(k)))},key);
 const capture=async name=>{for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){await page.setViewportSize({width,height});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:dir+"/"+name+"-"+width+"x"+height+".png",fullPage:true,animations:"disabled"});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" horizontal overflow "+width)}await page.setViewportSize({width:1366,height:900})};
 const change=async(label,value)=>{const control=page.getByRole("combobox",{name:new RegExp("^"+label)});await control.selectOption(value);for(let i=0;i<100&&await control.inputValue()!==value;i++)await new Promise(r=>setTimeout(r,30));assert.equal(await control.inputValue(),value)};
 const record=async(id)=>{await app("Evidence vault");await page.getByLabel("Search records").fill(id);await page.getByRole("group",{name:"Matching evidence"}).getByRole("button",{name:new RegExp(" · "+id+" · ")}).click();if(await button("Collect evidence").isEnabled())await click("Collect evidence");await click("Preserve snapshot")};
 const manageProcess=async(name,verb)=>{await app("Process manager");await page.getByLabel("Process list").getByRole("button").filter({hasText:name}).click();await click(verb+" process")};
 const device=async(name,link)=>{await app("Network map");await click("Device list");await click("Inspect "+name);await page.getByLabel("Network inspector").getByRole("button",{name:new RegExp("^"+link+" ·")}).click()};
 const configure=async(label,value)=>{await app("Configuration console");await change(label,value)};
 const heading=name=>page.getByRole("heading",{name,exact:true}).first().waitFor();
 async function open(id,recovery=false){await click("Open career map");await heading("Career map");assert.equal(await page.locator(".nsdc-job").count(),13);assert.equal(await page.locator('[data-job-status="unregistered"]').count(),0);await page.locator('[data-job="'+id+'"]').getByRole("button",{name:recovery?"Unpaid recovery":"Choose assignment",exact:true}).click();await page.waitForFunction(async({key,id})=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(key))).activeJobId===id},{key,id});}
 async function file(tier="Exceptional",patch=false){if(!patch){await app("Verify & file");await click("Verify configuration");await click("File service report")}else await click("Submit job");await page.locator(".ns-db-score").getByText(tier,{exact:true}).waitFor();const s=await state();assert.equal(s.result.tier,tier);if(tier==="Exceptional")assert.equal(s.result.score,100);console.log("FILE",s.activeJobId,s.result.tier,s.result.delta,s.balance);return s}
 async function back(){await click("Return to dashboard")}
 async function knowledge(expected){await click("Knowledge library");const select=page.getByLabel("Knowledge level",{exact:true});assert.equal(await select.locator("option:not([disabled])").count(),expected+1);await click("Return to tool")}
 async function records(){
  const before=await saved(),id=(await state()).activeJobId;
  const desk=page.locator(".hd-client-information");await desk.waitFor();
  const observations=[];
  const measure=()=>page.evaluate(()=>{const w=document.querySelector(".wsd-workspace"),d=document.querySelector(".hd-client-information"),surfaces=[];for(let el=d;el;el=el.parentElement)if(el.scrollHeight>el.clientHeight+1&&/(auto|scroll)/.test(getComputedStyle(el).overflowY))surfaces.push({name:el.className,top:Math.round(el.scrollTop),range:Math.round(el.scrollHeight-el.clientHeight)});return {workspace:w?.clientWidth,record:d?.clientWidth,surfaces,pageScroll:Math.round(scrollY),overflow:d.scrollWidth-d.clientWidth}});
  assert.equal(await desk.locator(".hd-original-body:visible").count(),0,"new assignment starts collapsed");
  if(["nd-014","personal-033","side-account-recovery"].includes(id))assert.equal(await desk.locator(".hd-owner-note:visible").count(),2);
  if(id!=="patching-052")assert.equal(await page.getByRole("region",{name:"Objective checks",exact:true}).count(),1);
  const rows=desk.locator(".hd-original h3 button"),count=await rows.count();
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){
   await page.setViewportSize({width,height});await desk.getByRole("heading",{name:"Client Records",exact:true}).waitFor();await desk.getByRole("heading",{name:"Summary",exact:true}).waitFor();
   await desk.getByRole("navigation",{name:"Jump to client information"}).getByRole("button",{name:"Original Records and Evidence",exact:true}).focus();await page.keyboard.press("Enter");
   assert.equal(await page.locator("#original-records").evaluate(el=>el===document.activeElement),true);
   await desk.getByRole("button",{name:"Expand All",exact:true}).click();assert.equal(await desk.locator(".hd-original-body:visible").count(),count);
   await rows.last().scrollIntoViewIfNeeded();await rows.last().focus();const m=await measure();assert.equal(m.overflow,0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));observations.push({width,height,expanded:count,...m});
   await page.screenshot({path:dir+"/reading-after-"+id+"-"+width+".png",animations:"disabled"});
   await desk.getByRole("button",{name:"Collapse All",exact:true}).click();
  }
  await page.setViewportSize({width:1366,height:768});
  if(id!=="patching-052"){
   await desk.getByRole("button",{name:"Expand All",exact:true}).click();await rows.last().scrollIntoViewIfNeeded();await rows.last().focus();
   const beforeSwitch=await measure(),other=await page.locator(".wsd-nav-group").first().locator(".wsd-app strong").first().innerText();
   await app(other);await app("Desktop");await desk.waitFor();
   await page.waitForFunction(()=>document.activeElement?.matches(".hd-original:last-child h3 button"));
   const restored=await measure();const originalScroll=beforeSwitch.surfaces.find(s=>s.name==="ws-screen"),restoredScroll=restored.surfaces.find(s=>s.name==="ws-screen");if(originalScroll&&restoredScroll)assert.ok(Math.abs(originalScroll.top-restoredScroll.top)<=4,id+" retained monitor scroll offset "+originalScroll.top+" → "+restoredScroll.top);
   assert.equal(await desk.locator(".hd-original-body:visible").count(),count);
   observations.push({sequence:"Expand All → last record → "+other+" → Desktop",beforeSwitch,afterSwitch:await measure(),expandedAfter:count});
   await desk.getByRole("button",{name:"Return to "+other,exact:true}).click();await page.locator(".wsd-app-heading h2").filter({hasText:other}).waitFor();
   await app("Desktop");await desk.waitFor();assert.equal(await desk.locator(".hd-original-body:visible").count(),count);
   await desk.getByRole("button",{name:"Collapse All",exact:true}).click();
  }else{
   await click("Go to device management");assert.equal(await page.locator("#patch-device-management").evaluate(el=>el===document.activeElement),true);
  }
  await click("Browse relevant documentation");
  const lib=page.getByRole("region",{name:"Cybersecurity knowledge library"});
  const query=lib.getByRole("searchbox",{name:"Search concepts"});assert.equal(await query.inputValue(),"");
  assert.ok(await lib.locator(".edu-star").count()>=3);
  await lib.getByRole("checkbox",{name:"Relevant reading only"}).uncheck();await lib.getByRole("combobox",{name:"Category",exact:true}).selectOption("Identity security");await lib.getByRole("combobox",{name:"Knowledge level",exact:true}).selectOption("1");await query.fill("authentication");await lib.locator(".edu-concept-group button").first().click();
  await lib.getByRole("button",{name:"Return to tool",exact:true}).click();await click("Browse relevant documentation");
  assert.equal(await query.inputValue(),"authentication");assert.equal(await lib.locator(".edu-concept-group button[aria-pressed=true]").count(),1);assert.equal(await lib.getByRole("combobox",{name:"Category",exact:true}).inputValue(),"Identity security");assert.equal(await lib.getByRole("combobox",{name:"Knowledge level",exact:true}).inputValue(),"1");assert.equal(await lib.getByRole("checkbox",{name:"Relevant reading only"}).isChecked(),false);
  observations.push({sequence:"Search authentication → select concept → Return to tool → reopen",queryAfter:await query.inputValue(),selectedAfter:1});
  await lib.getByRole("button",{name:"Return to tool",exact:true}).click();
  await click("Knowledge library");const globalLib=page.getByRole("region",{name:"Cybersecurity knowledge library"});const globalSearch=globalLib.getByRole("searchbox",{name:"Search concepts"});assert.equal(await globalSearch.inputValue(),"");await globalSearch.fill("authentication");await globalLib.locator(".edu-concept-group button").first().click();await globalLib.getByRole("button",{name:"Return to tool",exact:true}).click();await click("Knowledge library");assert.equal(await globalSearch.inputValue(),"authentication");assert.equal(await globalLib.locator(".edu-concept-group button[aria-pressed=true]").count(),1);await globalLib.getByRole("button",{name:"Return to tool",exact:true}).click();observations.push({sequence:"Global knowledge → search → select → close → reopen",queryAfter:"authentication",selectedAfter:1});
  const inbox=page.locator(".wc-shell");if(await inbox.count()===1){await inbox.locator(":scope > summary").click();const list=inbox.locator(".wc-list button");if(await list.count()){await list.first().click();await inbox.getByRole("region",{name:"Selected message"}).or(inbox.locator(".wc-message")).first().waitFor();}await inbox.locator(":scope > summary").click();observations.push({sequence:"Open Workplace inbox → read message → close",messages:await list.count()});}
  assert.deepEqual(progress(await saved()),progress(before));
  console.log("READING AFTER "+id+" "+JSON.stringify(observations));
 }
 async function networkContext(id,deviceName){
  await app("Network map");await click("Device list");await click("Inspect "+deviceName);
  const map=page.locator(".ns-topology"),first=map.locator(".ns-traffic-buttons button").first();
  await map.getByRole("button",{name:"Inspect "+deviceName,exact:true,pressed:true}).waitFor();
  await page.waitForFunction(async key=>{const j=JSON.parse(localStorage.getItem(key));return j.events.at(-1)?.payload?.action?.type==="inspect-device"},key);
  const journal=progress(await saved());await first.click();const selected=await first.innerText();
  await app("Desktop");await app("Network map");
  assert.equal(await map.getByRole("button",{name:"Device list",exact:true}).getAttribute("aria-pressed"),"true");
  assert.equal(await map.getByRole("button",{name:"Inspect "+deviceName,exact:true}).getAttribute("aria-pressed"),"true");
  assert.equal(await map.locator(".ns-traffic-buttons button[aria-pressed=true]").innerText(),selected);
  assert.deepEqual(progress(await saved()),journal);
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){
   await page.setViewportSize({width,height});
   await map.getByRole("button",{name:"Inspector",exact:true}).focus();await page.keyboard.press("Enter");
   assert.equal(await map.getByLabel("Network inspector").evaluate(el=>el===document.activeElement),true);
   assert.ok(await map.evaluate(el=>el.scrollWidth<=el.clientWidth+1),id+" network layout overflow "+width);
   await page.screenshot({path:dir+"/network-inspector-"+id+"-"+width+".png",animations:"disabled"});
   await map.getByRole("button",{name:"Service paths",exact:true}).focus();await page.keyboard.press("Enter");
   assert.equal(await map.getByLabel("Traffic path overlay").evaluate(el=>el===document.activeElement),true);
   await page.screenshot({path:dir+"/network-probe-"+id+"-"+width+".png",animations:"disabled"});
  }
  await page.setViewportSize({width:1366,height:768});
  assert.deepEqual(progress(await saved()),journal);
  console.log("NETWORK CONTEXT "+id+" retained inventory, selected device and diagnostic route after two navigation transitions; keyboard jumps and four viewports");
 }
 async function incident(id){const campus=id==="university-061";if(campus){await networkContext(id,"Lab administration console")}const ids=campus?["U03","U06","U08"]:["I3","D2"];for(const evidence of ids)await record(evidence);await app("Response console");for(const evidence of ids)await click("Append "+evidence);const region=page.getByRole("region",{name:"Incident containment"});const endpoint=campus?"Lab administration console":"Remote export workstation";if(!campus)await region.locator(".ir-records button").filter({hasText:endpoint}).click();await change(endpoint,"Isolated");const session=campus?"Session C-77":"Session HV-29";await region.locator(".ir-records button").filter({hasText:session}).click();await change(session,"Revoked");if(campus){await change("Research share → external transfer","Deny");await change("Exam platform service","Running")}}
 async function solveSide(id){
  if(id==="side-account-recovery"){
   await record("OR2");await app("Identity desk");await click("Inspect event OA1");await click("Inspect linked account");await click("Enable account");await click("Recovery");await change("Recovery channel","verified");await click("Sessions");await page.locator('[data-session-id="clerk-terminal"]').getByRole("button",{name:/Restore/}).click();
  }else if(id==="side-basic-connectivity"){
   await networkContext(id,version===1?"Reception workstation":"Label workstation");if(version===1){await device("Reception workstation","R7");await record("MP2");await configure("Reception access port","Office");}else{await device("Label workstation","L4 access link");await record("MV22");await configure("L4 administrative link","Enabled");}
  }else if(id==="side-folder-permissions"){
   await record("BA1");await record("BA2");await configure("Designers · project drawings","Edit");await change("External reviewer · project drawings","Read");
  }else if(id==="side-service-configuration"){
   await record("JW1");await manageProcess("Order database","Restore");await configure("Order intake queue","Accepting");
  }else if(id==="side-network-outage"){
   await networkContext(id,version===1?"Diagnostics console":"Primary circuit router");if(version===1){await device("Diagnostics console","Diagnostics uplink");await record("RC2");await record("RC3");await configure("Diagnostics → archive","Allow");await change("Archive service","Running");}else{await app("Network map");await click("Device list");await click("Inspect Primary circuit router");await click("Inspect Reserve circuit router");await page.getByLabel("Network inspector").getByRole("button",{name:/^Reserve circuit ·/}).click();await record("RV21");await record("RV23");await configure("Remote outbound route","Reserve");await change("Gateway return route","Reserve");}
  }else{
   if(version===1){await record("LM2");await record("LM3");await manageProcess("Retired public export","Suspend");await configure("Retired export permission","Denied");await change("Catalogue service identity","Catalogue read");await change("Archive synchronization identity","Archive write");await manageProcess("Credential broker","Restore");}else{await record("LV22");await manageProcess("Image index","Restore");await configure("Condition report identity","Reports write");}
  }

 }
 async function solveMain(id){
   if(id==="nd-014"){await app("Identity desk");await click("Accounts");await click("Reset credentials");await click("Recovery");await change("Recovery channel","backup");await click("Sessions");await click("Revoke · Tablet browser");await capture("identity");}
   else if(id==="network-021"){await networkContext(id,"Guest access point");await app("Firewall console");await page.locator(".nwa-table button").first().click();await click("Inspect diagnostic route");const selected=page.locator(".nwa-probe[aria-pressed=true]");await selected.waitFor();await change("Guest access port","Guest VLAN");await change("Guest → inventory","Deny");assert.equal(await selected.count(),1);await app("Network map");await app("Firewall console");assert.equal(await selected.count(),1);const diagnostic=page.locator(".nwa-result[aria-label=\"Connectivity test result\"]");await diagnostic.waitFor();assert.equal(await diagnostic.getAttribute("data-outcome"),"policy-denied");assert.match(await diagnostic.innerText(),/Blocked by policy/);assert.equal(await page.locator(".nwa-table tr[data-selected=true]").count(),1);await capture("retained-firewall-diagnostic");console.log("NETWORK CONTEXT "+id+" retained firewall rule and recomputed diagnostic after accepted edits and navigation");}
   else if(id==="personal-033"){await app("Identity desk");await click("Sessions");await click("Revoke · Tablet browser");await click("Recovery");await change("Recovery channel","backup");await app("Application grants");await change("Mailbox authentication","Passkey");await change("DocSort Demo","Revoked")}
   else if(id==="breach-047"||id==="university-061")await incident(id);
   else if(id==="patching-052"){await click("Inspect device");await click("Deploy 2.2");await click("Verify security");await click("Inventory server — Pending");await click("Inspect device");await click("Deploy 4.1");await click("Verify security");await click("Manager laptop — Pending");await click("Inspect device");await click("Verify security")}
   else{await app("Process manager");await page.locator(".ns-system-processes button").filter({hasText:"Outbound worker"}).click();await click("Suspend process");await app("Policy console");await click("Revoke external-send");await click("Human review");await click("Quarantine pending items")}
 }
 await page.goto(origin);
 if(sandbox){
  await click("New Game");await heading("Intern dashboard");await page.locator(".nsdc-more summary").click();await button("Main menu").first().click();await heading("Help Desk.");
  const normal=await page.evaluate(()=>localStorage.getItem("night-shift.campaign.v1"));
  await click("Developer Mode");await click("New sandbox");await heading("Developer dashboard");
  assert.equal((await saved()).scenarioVersion,2);assert.equal((await saved()).activeTimeMs,undefined);
  await page.getByText("Assistants (0 hired)",{exact:true}).click();await click("Hire Kit Rowan");await click("Confirm hire");await click("Hire Dev Park");await click("Confirm hire");
  for(const id of ["nd-014","network-021","personal-033","breach-047","patching-052","university-061","ai-073","side-account-recovery","side-basic-connectivity","side-folder-permissions","side-service-configuration","side-network-outage","side-app-dependency"]){
   await open(id);const attempt=(await state()).attempt;await click("Restart assignment");await page.waitForFunction(async({key,attempt})=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(key))).attempt===attempt+1},{key,attempt});
   await records();
   if(id.startsWith("side-"))await solveSide(id);else await solveMain(id);
   if(id==="side-basic-connectivity"||id==="side-network-outage"||id==="side-app-dependency"){
    const [label,bad,repair,fee]=id==="side-basic-connectivity"?["Label queue service","Stopped","Running",15]:id==="side-network-outage"?["Gateway return route","Primary","Reserve",40]:["Condition report identity","All resources","Reports write",40];
    await configure(label,bad);await page.getByText(new RegExp("Normal campaign penalty: \\$"+fee+" · No deduction in Developer Mode")).first().waitFor();assert.equal((await state()).ledger.at(-1).consequence.normalPenalty,fee);assert.equal((await state()).ledger.at(-1).consequence.chargedAmount,0);await configure(label,repair);await capture(id+"-hypothetical");
   }
   const filed=await file("Exceptional",id==="patching-052");assert.equal(filed.balance,200);assert.equal(filed.result.delta,0);await back();
  }
  await click("Exit Developer Mode");await heading("Help Desk.");assert.equal(await page.evaluate(()=>localStorage.getItem("night-shift.campaign.v1")),normal);assert.equal((await saved()).activeTimeMs,undefined);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log("PASS all 13 real developer jobs restarted and filed, three v2 hypothetical consequences, isolated normal journal");
 }else{
 await click("Start tutorial");await page.locator(".training-workspace").waitFor();await capture("training");await click("Pause training");assert.equal(await saved(),null);await click("New Game");await heading("Intern dashboard");assert.equal((await saved()).scenarioVersion,2);if(historical){const legacy={...await saved(),scenarioVersion:1};await click("Settings & saves");await page.getByLabel("Import Save",{exact:true}).setInputFiles({name:"historical-v5.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(legacy))});await click("Confirm import and replace");await click("Continue Game");await heading("Intern dashboard");}assert.equal((await saved()).scenarioVersion,version);assert.deepEqual([(await saved()).version,(await saved()).economyVersion,(await saved()).rulesVersion],[5,4,2]);assert.equal((await state()).balance,200);await knowledge(1);await click("Open career map");await capture("career-map");await click("Return to previous screen");
 if(sideRoute){
  await open("nd-014");await records();await file("Failed");await back();
  await open("side-account-recovery");await records();await file("Failed");const paid=(await state()).reports;assert.equal((await state()).balance,144);await back();
  await open("side-account-recovery",true);const balance=(await state()).balance;await app("Supervisor hints");await click("Buy hint · $0");await file("Failed");assert.equal((await state()).balance,balance);await back();
  await open("side-account-recovery",true);await page.getByText("Request Assistance (0 hired)",{exact:true}).click();assert.ok(await button("Hire Kit Rowan").isDisabled());assert.ok(await button("Hire Dev Park").isDisabled());await solveSide("side-account-recovery");await file();assert.equal((await state()).balance,balance);assert.deepEqual((await state()).reports,paid);await capture("unpaid-recovery-report");await back();
  for(const id of ["side-basic-connectivity","side-folder-permissions","breach-047","side-service-configuration","side-network-outage","side-app-dependency"]){await open(id);await records();if(id==="side-app-dependency"){const before=(await state()).balance;await page.getByText("Request Assistance (0 hired)",{exact:true}).click();await click("Hire Dev Park");await click("Confirm hire");assert.equal((await state()).balance,before-2000);const grantLabel=version===1?"Collect approved service grants":"Collect service role agreement";const taskPicker=page.getByLabel("Choose task",{exact:true});await taskPicker.selectOption({label:grantLabel+" · Actual work"});await click("Assign and perform: "+grantLabel);await page.waitForFunction(async key=>{const {restore}=await import("/src/save.ts");return Object.values(restore(JSON.parse(localStorage.getItem(key))).puzzle.tasks).some(t=>t.status==="completed")},key);assert.equal((await state()).balance,before-2000);assert.ok((await state()).operations.state.evidence.collected.includes(version===1?"LM2":"LV22"));await capture("assistant");}if(id==="breach-047")await incident(id);else await solveSide(id);if(id==="side-basic-connectivity"){const before=(await state()).balance;await configure(version===1?"Print queue service":"Label queue service","Stopped");await page.waitForFunction(async({key,before})=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(key))).balance===before-15},{key,before});assert.equal((await state()).balance,before-15);await configure(version===1?"Print queue service":"Label queue service","Running");assert.equal((await state()).balance,before-15);await capture("harm-feedback")}await file();if(version===2&&["side-basic-connectivity","side-network-outage","side-app-dependency"].includes(id)){assert.equal((await state()).result.scenarioVersion,2);await page.getByRole("heading",{name:"Lessons learned",exact:true}).waitFor();await capture(id+"-report");}await back();}
 }else{
  for(const id of ["nd-014","network-021","personal-033","breach-047","patching-052","university-061","ai-073"]){await open(id);await records();
   await solveMain(id);
   await file("Exceptional",id==="patching-052");await back();if(id==="network-021")await knowledge(2);if(id==="patching-052")await knowledge(3);
  }
 }
 await heading("Campaign complete");const completed=await state();assert.equal(completed.balance,route==="main"?6120:2659);assert.equal(completed.career,"Senior Analyst");assert.equal(Object.keys(completed.puzzle.credits).length,7);await capture("victory");await page.reload();await click("Continue Game");await heading("Campaign complete");assert.deepEqual(await state(),completed);
 await click("Settings & saves");const downloadPromise=page.waitForEvent("download");await click("Export Save");const download=await downloadPromise;const exported=await readFile(await download.path());await page.getByLabel("Import Save",{exact:true}).setInputFiles({name:"puzzle.json",mimeType:"application/json",buffer:exported});await click("Confirm import and replace");await click("Continue Game");await heading("Campaign complete");assert.deepEqual(await state(),completed);
 const finishedJournal=await saved();await click("Settings & saves");await page.getByLabel("Import Save",{exact:true}).setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from("{")});await page.getByText("Invalid JSON save file.",{exact:true}).waitFor();assert.deepEqual(progress(await saved()),progress(finishedJournal));await click("Return to previous screen");
 await page.locator(".nsdc-more summary").click();await click("Career history");await heading("Career history");assert.equal(await button("Completed-job practice").count(),0);assert.equal(await page.locator(".ns-practice-table tbody tr").count(),sideRoute?10:7);assert.equal(await page.locator(".ns-practice-promotions li").count(),2);await capture("career-history");if(sideRoute){const recovery=page.locator(".ns-practice-table tbody tr").filter({hasText:"Recovery"}).filter({hasText:"Exceptional"});assert.equal(await recovery.count(),1);await recovery.getByRole("button",{name:"Open educational report",exact:true}).click();await heading("Historical report review");await page.getByText(/Filed unpaid recovery/).waitFor();await back()}else await click("Exit history");assert.deepEqual(progress(await saved()),progress(finishedJournal));
 await page.getByRole("button",{name:/Achievement collection/}).click();await heading("Achievements");await page.locator("[data-unlocked=true]").filter({has:page.getByRole("heading",{name:"Career Complete",exact:true})}).waitFor();await capture("achievements");await click("Return to previous screen");assert.deepEqual(progress(await saved()),progress(finishedJournal));
 if(sideRoute){
  await click("Restart campaign");await click("Restart campaign");await heading("Intern dashboard");assert.equal((await saved()).version,5);assert.equal((await saved()).events.length,0);await open("nd-014");await app("Identity desk");await click("Accounts");
  const before=await state();await page.context().setOffline(true);await click("Reset credentials");await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).events.at(-1)?.payload?.action?.type==="resetCredentials",key);assert.equal((await state()).balance,before.balance);await page.context().setOffline(false);
  // Accepted repeated harmful changes alone can exhaust the balance; no synthetic financial state.
  for(let i=0;i<Math.ceil(before.balance/15);i++){await click("Disable account");if(i+1<Math.ceil(before.balance/15))await click("Enable account")}
  await heading("Bankruptcy");assert.equal((await state()).balance,0);await capture("bankruptcy");await page.reload();await heading("Bankruptcy");await click("Restart campaign");await click("Restart campaign");await heading("Intern dashboard");assert.equal((await saved()).events.length,0);assert.equal((await saved()).version,5);assert.equal((await state()).balance,200);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log("PASS integrated",route,"campaign, actual controls, victory, reload, export/import");
 }
} catch(e){console.error(e);if(page){await page.screenshot({path:dir+"/failure.png",fullPage:true}).catch(()=>{});console.error((await page.locator("body").innerText().catch(()=>"")).slice(0,5000))}throw e} finally {await browser?.close();server.kill()}
