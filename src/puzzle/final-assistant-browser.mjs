import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir,readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const port=process.env.RD5_PORT??(process.env.RD5_CONFIRMED==="1"?"4201":"4199"),origin="http://127.0.0.1:"+port,normal="night-shift.campaign.v1",dev="night-shift.developer.v1",dir=process.env.RD5_EVIDENCE??"rd5-final-flow-evidence";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port",port,"--strictPort"],{stdio:"inherit"});
let browser,page;
try{
 await mkdir(dir,{recursive:true});let ready=false;
 for(let i=0;i<150;i++){if(server.exitCode!==null)throw Error("Vite exited before preview on "+port+": "+server.exitCode);try{const response=await fetch(origin);if(response.ok&&(await response.text()).includes("Help Desk")){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready,"Help Desk preview did not start on "+port);
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:"reduce",acceptDownloads:true});
 page=await context.newPage();page.setDefaultTimeout(15000);page.on("dialog",d=>d.accept());
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const button=name=>page.getByRole("button",{name,exact:true}),click=name=>button(name).click();
 const heading=name=>page.getByRole("heading",{name,exact:true}).first().waitFor();
 const raw=key=>page.evaluate(key=>localStorage.getItem(key),key);
 const save=async key=>JSON.parse(await raw(key));
 const state=key=>page.evaluate(async key=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(key)))},key);
 const capture=async name=>{for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){await page.setViewportSize({width,height});await page.screenshot({path:dir+"/"+name+"-"+width+"x"+height+".png",fullPage:true,animations:"disabled"});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" document overflow at "+width);}await page.setViewportSize({width:1366,height:900});};
 const confirmed=process.env.RD5_CONFIRMED==="1";
 const app=title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const open=async id=>{await click("Career map");await page.locator('[data-job="'+id+'"]').getByRole("button",{name:"Choose assignment",exact:true}).click();await page.waitForFunction(async({dev,id})=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(dev))).activeJobId===id},{dev,id});};
 const staff=(name)=>page.locator("article.review").filter({has:page.getByRole("heading",{name,exact:true})});
 const kit=()=>staff("Kit Rowan"), technician=()=>staff("Dev Park");
 async function disclose(text){const el=page.getByText(text,{exact:true});await el.waitFor();if(!(await el.evaluate(e=>e.closest("details").open)))await el.click();}
 async function menu(){const more=page.locator(".nsdc-more");if(await more.count()&&!(await more.evaluate(el=>el.open)))await more.locator("summary").click();await button("Main menu").first().click();}
 async function history(){const more=page.locator(".nsdc-more");if(await more.count()&&!(await more.evaluate(el=>el.open)))await more.locator("summary").click();await button("Career history").first().click();await page.getByRole("region",{name:"Campaign statistics",exact:true}).waitFor();}
 const timeMetric=()=>page.locator(".ns-practice-metrics>div").filter({has:page.getByText("Active campaign time",{exact:true})});
 await page.clock.install();await page.goto(origin);await page.bringToFront();await heading("Help Desk.");
 await click("New Game");await heading("Intern dashboard");assert.equal((await state(normal)).balance,200);assert.equal((await save(normal)).scenarioVersion,2);
 await disclose("Assistants (0 hired)");
 assert.ok(await kit().getByRole("button",{name:"Hire Kit Rowan"}).isDisabled());
 assert.ok(await technician().getByRole("button",{name:"Hire Dev Park"}).isDisabled());
 await kit().getByText("$1,000 once",{exact:true}).waitFor();await technician().getByText("$2,000 once",{exact:true}).waitFor();await capture("01-approved-prices");
 await page.clock.runFor(6500);
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).activeTimeMs>=4000,normal);
 await history();await timeMetric().getByText("Complete recorded campaign time.",{exact:true}).waitFor();
 const first=await timeMetric().locator("strong").innerText();
 await page.clock.runFor(6500);
 await page.waitForFunction(first=>Array.from(document.querySelectorAll(".ns-practice-metrics>div")).some(e=>e.querySelector("span")?.textContent==="Active campaign time"&&e.querySelector("strong")?.textContent!==first),first);
 await capture("02-active-time");
 await click("Exit history");await click("Settings & saves");
 const download=page.waitForEvent("download");await click("Export Save");const file=await download,backup=await readFile(await file.path(),"utf8");
 assert.ok(JSON.parse(backup).campaign.activeTimeMs>0);
 await click("Return to previous screen");await menu();await heading("Help Desk.");
 const normalRaw=await raw(normal);
 await click("Developer Mode");await click("New sandbox");await heading("Developer dashboard");
 await disclose("Assistants (0 hired)");
 await kit().getByText("Free in Developer Mode",{exact:true}).waitFor();await technician().getByText("Free in Developer Mode",{exact:true}).waitFor();
 await kit().getByRole("button",{name:"Hire Kit Rowan"}).click();await kit().getByRole("button",{name:"Confirm hire"}).click();
 await technician().getByRole("button",{name:"Hire Dev Park"}).click();await technician().getByRole("button",{name:"Confirm hire"}).click();
 assert.equal((await state(dev)).balance,200);assert.equal((await state(dev)).assistants.length,2);await capture("03-free-sandbox-hiring");
 await click("Open career map");await page.locator('[data-job="nd-014"]').getByRole("button",{name:"Choose assignment",exact:true}).click();
 const events=[];await disclose("Request Assistance (2 hired)");events.push("open assistance");
 await click("Kit Rowan · Assign task");events.push("select assistant");await kit().getByLabel("Choose task").selectOption("rotate-exposed-credential");events.push("select task");
 await kit().getByRole("button",{name:(confirmed?"Assign and perform: ":"Assign: ")+"Rotate exposed planner credential",exact:true}).click();events.push("assign");
 if(!confirmed){await kit().getByRole("button",{name:"Complete: Rotate exposed planner credential",exact:true}).click();events.push("complete");}
 await kit().getByText("Planner credential exposure: cleared.",{exact:false}).waitFor();
 let s=await state(dev);assert.equal(s.operations.state.identity.accounts.find(a=>a.id==="owner").credentialExposed,false);assert.equal(s.operations.state.verified,false);assert.equal(s.balance,200);
 if(confirmed)await kit().getByText("Kit Rowan completed the assigned work.",{exact:true}).waitFor();
 await capture("04-sandbox-actual-work");
 await page.getByText("Request Assistance (2 hired)",{exact:true}).click();events.push("close assistance");
 console.log("MEASURED assistance interactions ("+(confirmed?"confirmed":"baseline")+"): "+events.length+" — "+events.join(" → ")+"; result read without another action.");
 await click("Restart assignment");await page.waitForFunction(async key=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(key))).attempt===2},dev);
 s=await state(dev);assert.equal(s.operations.state.identity.accounts.find(a=>a.id==="owner").credentialExposed,true);
 await disclose("Request Assistance (2 hired)");await kit().getByLabel("Choose task").selectOption("rotate-exposed-credential");await kit().getByRole("button",{name:(confirmed?"Assign and perform: ":"Assign: ")+"Rotate exposed planner credential",exact:true}).waitFor();
 await capture("05-fresh-sandbox-scope");
 if(confirmed){
  const assign=kit().getByRole("button",{name:"Assign and perform: Rotate exposed planner credential",exact:true});
  await assign.evaluate(e=>{e.click();e.click()});await kit().getByText("Kit Rowan completed the assigned work.",{exact:true}).waitFor();
  const duplicate=await state(dev);assert.equal(duplicate.assistants.find(x=>x.id==="kit").completedTasks,2);
  await click("Dev Park · Assign task");await technician().getByLabel("Choose task").selectOption("review-auth-inventory");
  await technician().getByRole("button",{name:"Assign and perform: Review authentication inventory",exact:true}).click();await technician().getByText("Dev Park completed the assigned work.",{exact:true}).waitFor();
  assert.equal((await state(dev)).balance,200);assert.equal((await state(dev)).operations.state.verified,false);await capture("05b-two-assistants");
 }
 await page.reload();await page.getByText("Developer Mode · isolated sandbox",{exact:true}).waitFor();assert.equal((await state(dev)).assistants.length,2);

 if(confirmed){
  // Registered scenario-version 2 tasks, not a substituted preview registry.
  const one=async(worker,id,label)=>{
   await disclose("Request Assistance (2 hired)");
   await worker().getByLabel("Choose task").selectOption(id);
   await worker().getByRole("button",{name:"Assign and perform: "+label,exact:true}).click();
   await worker().getByText("Recorded work result:",{exact:true}).waitFor();
   assert.equal((await state(dev)).balance,200);
   assert.equal((await state(dev)).operations?.state.verified??false,false);
  };
  await open("side-basic-connectivity");await one(kit,"inspect-label-station","Inspect label workstation");
  assert.ok((await state(dev)).operations.state.network.inspectedDevices.includes("label-station"));
  await capture("07-maple-v2-assistant");
  await open("side-network-outage");await one(technician,"inspect-reserve-router","Inspect reserve circuit router");
  assert.ok((await state(dev)).operations.state.network.inspectedDevices.includes("reserve-router"));
  await capture("08-ridgeway-v2-assistant");
  await open("side-app-dependency");await one(technician,"collect-service-agreement-v2","Collect service role agreement");
  assert.ok((await state(dev)).operations.state.evidence.collected.includes("LV22"));
  await capture("09-linden-v2-assistant");
  await page.getByText("Request Assistance (2 hired)",{exact:true}).click();
  await app("Process manager");
  const index=page.locator(".ns-system-processes button").filter({hasText:/Image index/i}).first();
  await index.click();const selection=await index.getAttribute("aria-pressed");assert.equal(selection,"true");
  await click("Restore process");
  await page.waitForFunction(async key=>{const {restore}=await import("/src/save.ts");return !restore(JSON.parse(localStorage.getItem(key))).operations.state.system.suspended.includes("image-index")},dev);
  assert.equal(await index.getAttribute("aria-pressed"),"true");await capture("10-dependency-restoration");
  await open("patching-052");
  await click("Inspect device");await click("Deploy 2.2");await click("Verify security");
  await page.waitForFunction(async key=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(key))).simulation.verified.includes("desk")},dev);
  assert.equal(await page.getByRole("button",{name:"Reception PC — Verified",exact:true}).getAttribute("aria-pressed"),"true");
  await page.getByRole("region",{name:"Latest maintenance feedback",exact:true}).waitFor();await capture("11-patching-selected-device");
  console.log("PASS revised Maple, Ridgeway and Linden assistant work; selected process preserved after restoration; selected patch endpoint preserved after verification");
 }
 assert.equal(await raw(normal),normalRaw);assert.equal((await save(dev)).activeTimeMs,undefined);
 await click("Exit Developer Mode");await heading("Help Desk.");assert.equal(await raw(normal),normalRaw);
 await click("Settings & saves");await page.getByLabel("Import Save",{exact:true}).setInputFiles({name:"normal.json",mimeType:"application/json",buffer:Buffer.from(backup)});await heading("Review imported campaign");await click("Confirm import and replace");
 assert.equal((await save(normal)).activeTimeMs,JSON.parse(backup).campaign.activeTimeMs);
 await click("Continue Game");await heading("Intern dashboard");await history();await timeMetric().getByText("Complete recorded campaign time.",{exact:true}).waitFor();
 await page.reload();await click("Continue Game");await heading("Intern dashboard");await history();await timeMetric().getByText("Complete recorded campaign time.",{exact:true}).waitFor();await capture("06-import-reload-time");
 assert.deepEqual(errors,[]);console.log("PASS actual v5 approved prices, tracked-time display/checkpoint/export/import/reload, sandbox free hiring, accepted delegation, restart scope and normal-save isolation");
}catch(e){if(page){console.error((await page.locator("body").innerText().catch(()=>"")).slice(-4000));await captureFailure(page);}throw e}finally{await browser?.close();if(server.exitCode===null&&server.signalCode===null){const stopped=new Promise(resolve=>server.once("exit",resolve));server.kill();await stopped;}}
async function captureFailure(page){await page.screenshot({path:dir+"/failure.png",fullPage:true}).catch(()=>{});}
