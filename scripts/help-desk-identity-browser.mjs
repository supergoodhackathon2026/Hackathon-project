import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href);
const baseline=process.argv.includes("--baseline"),dir=process.env.SCREENSHOT_DIR??"rd8-identity-evidence",origin="http://127.0.0.1:4197";
await mkdir(dir,{recursive:true});
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","4197","--strictPort"],{stdio:"inherit"});
let browser,page;
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}assert.ok(ready);
 browser=await chromium.launch({headless:true});
 const errors=[],external=[];
 async function fresh(id){
  page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:"reduce"});
  page.setDefaultTimeout(12000);page.on("dialog",d=>d.accept());page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith("data:")&&!r.url().startsWith("blob:"))external.push(r.url())});
  await page.goto(origin);await click("Start tutorial");await click("Pause training");await click("New Game");
  await page.getByRole("heading",{name:"Intern dashboard",exact:true}).waitFor();
  await click("Open career map");await page.locator('[data-job="'+id+'"]').getByRole("button",{name:"Choose assignment",exact:true}).click();await app("Identity desk");
 }
 const btn=name=>page.getByRole("button",{name,exact:true}),click=name=>btn(name).click();
 const app=async title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const saved=()=>page.evaluate(()=>localStorage.getItem("night-shift.campaign.v1"));
 const state=()=>page.evaluate(async()=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem("night-shift.campaign.v1")))});
 const shot=async(name,selector)=>{if(selector)await page.locator(selector).first().scrollIntoViewIfNeeded();await page.screenshot({path:dir+"/"+name+".png",fullPage:true,animations:"disabled"});};
 const summary=()=>page.getByRole("region",{name:"Current session summary",exact:true});
 async function counts(total,active,recognized,suspicious,inactive){
  const el=summary();await el.waitFor();assert.equal(await el.count(),1);
  await page.waitForFunction(values=>{const e=document.querySelector(".identity-session-summary");return e&&Object.entries(values).every(([k,v])=>e.getAttribute("data-"+k)===String(v))},{total,active,recognized,suspicious,inactive});
 }
 async function selectAccount(id){await page.getByLabel("Inspect account").selectOption(id)}
 async function filterAccount(id){await page.getByLabel("Account filter").selectOption(id)}
 async function fullWidth(){
  const p=page.locator('[aria-label="Authentication log viewer"] > p').first();
  const geometry=await p.evaluate(e=>{const parent=e.parentElement,s=getComputedStyle(parent);return {width:e.getBoundingClientRect().width,available:parent.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight),text:e.textContent}});
  console.log("Authentication prose geometry",JSON.stringify(geometry));if(!baseline)assert.ok(geometry.width>=geometry.available-2,"Prose does not fill available panel width");
 }
 async function focusRecords(){
  const old=await saved();await click("Read client record");
  await page.waitForFunction(()=>document.activeElement?.id==="client-records");assert.equal(await page.locator('#client-records').count(),1);
  assert.equal(await page.locator('.wsd-app[aria-current="page"] strong').innerText(),"Desktop");
  await page.getByRole("heading",{name:"Business requirements",exact:true}).waitFor();assert.equal(await saved(),old);
  await shot("desktop-client-records","#client-records");
 }
 await fresh("nd-014");await fullWidth();
 const before=await state();assert.equal(before.operations.jobId,"nd-014");assert.equal(before.operations.state.identity.sessions.filter(s=>s.accountId==="support"&&s.active).length,1);
 await filterAccount("support");if(!baseline){await counts(1,1,1,0,0);await summary().getByText(/No suspicious active sessions/).waitFor();}
 await shot("support-authentication-logs",".identity-panel");
 await click("Accounts");await selectAccount("support");
 await page.locator(".identity-panel").getByText("1 / 1",{exact:true}).waitFor();
 if(!baseline){await counts(1,1,1,0,0);assert.equal(await page.locator("details").filter({has:page.getByText("Account owner notes",{exact:true})}).last().getAttribute("open"),"");}
 await shot("support-account",".identity-panel");
 await click("Sessions");await page.locator('[data-session-id="desk"]').getByText("Active",{exact:true}).waitFor();
 if(!baseline)await counts(1,1,1,0,0);await shot("support-active-session",".identity-panel");
 assert.equal((await state()).operations.state.identity.sessions.find(s=>s.id==="desk").active,true);
 console.log("REPRODUCED legitimate active support session 1/1 with authoritative approved device; literal No Session Issues visible:",(await page.getByText("No Session Issues",{exact:true}).count())>0);
 if(!baseline){
  await click("Authentication logs");await filterAccount("all");await counts(3,3,2,1,0);
  await page.getByLabel("Search records").fill("no such record");await counts(3,3,2,1,0);await click("Clear filters");
  await focusRecords();await click("Read client record");await page.waitForFunction(()=>document.activeElement?.id==="client-records");
  await app("Identity desk");await click("Accounts");await selectAccount("owner");await counts(2,2,1,1,0);
  await click("Sessions");await click("Revoke · Tablet browser");await counts(2,1,1,0,1);assert.equal((await state()).balance,before.balance);
  await click("Authentication logs");await filterAccount("owner");await counts(2,1,1,0,1);
  await page.locator('[data-event-id="remote"]').getByText("Revoked",{exact:true}).waitFor();await shot("suspicious-session-revoked",".identity-panel");
  await click("Sessions");await click("Revoke · Managed laptop");await counts(2,0,0,0,2);
  const charged=await state();assert.equal(charged.balance,before.balance-15);
  await page.getByRole("region",{name:"Harmful change feedback"}).getByText("Recorded harmful change · $15 deducted",{exact:true}).waitFor();await shot("actual-harm-receipt",".nsdc-harm");
  await click("Restore owner access · Managed laptop");await page.locator('.identity-feedback[data-feedback="rejected"]').waitFor();assert.equal((await state()).balance,charged.balance);
  await click("Accounts");await click("Reset credentials");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");
  await click("Sessions");await click("Restore owner access · Managed laptop");await counts(2,1,1,0,1);assert.equal((await state()).balance,charged.balance);
  await app("Verify & file");await click("Verify configuration");await page.getByText("Submit the ticket",{exact:true}).first().waitFor();
  await app("Identity desk");await fullWidth();await page.setViewportSize({width:390,height:844});await fullWidth();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await shot("narrow-identity",".identity-panel");
  await page.close();await fresh("side-account-recovery");await counts(2,1,1,0,1);await shot("recovery-log-summary",".identity-panel");
  await click("Accounts");await selectAccount("clerk");await counts(1,0,0,0,1);await page.getByText("Disabled",{exact:true}).first().waitFor();await shot("recovery-disabled-account",".identity-panel");
  await click("Enable account");await counts(1,0,0,0,1);await click("Recovery");await page.getByLabel("Recovery channel").selectOption("verified");await click("Sessions");await click("Restore owner access · Assigned payroll terminal");await counts(1,1,1,0,0);
  await click("Authentication logs");await filterAccount("all");await counts(2,2,2,0,0);await shot("recovery-restored-summary",".identity-panel");
  console.log("PASS actual identity navigation, owner notes, scoped counts, state propagation, harmful receipt, no refund, and distinct legitimate recovery");
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
}catch(e){if(page){console.error((await page.locator("body").innerText()).slice(-8000));await page.screenshot({path:dir+"/failure.png",fullPage:true}).catch(()=>{});}throw e}
finally{await browser?.close();server.kill()}
