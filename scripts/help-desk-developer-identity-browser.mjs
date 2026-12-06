import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
// Read-only verification of the exact RD7 controller checkpoint, not a second sandbox.
const {chromium}=await import(pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href);
const origin="http://127.0.0.1:4198",dir=process.env.SCREENSHOT_DIR??"rd8-developer-evidence";
const normal="night-shift.campaign.v1",developer="night-shift.developer.v1";
await mkdir(dir,{recursive:true});
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","4198","--strictPort"],{stdio:"inherit"});
let browser,page;
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}assert.ok(ready);
 browser=await chromium.launch({headless:true});page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:"reduce"});
 const errors=[],external=[];page.setDefaultTimeout(12000);page.on("dialog",d=>d.accept());page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith("data:")&&!r.url().startsWith("blob:"))external.push(r.url())});
 const btn=name=>page.getByRole("button",{name,exact:true}),click=name=>btn(name).click();
 const app=async title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const saved=key=>page.evaluate(k=>localStorage.getItem(k),key);
 const state=key=>page.evaluate(async k=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(k)))},key);
 const shot=async(name,selector)=>{if(selector)await page.locator(selector).first().scrollIntoViewIfNeeded();await page.screenshot({path:dir+"/"+name+".png",fullPage:true,animations:"disabled"});};
 const heading=name=>page.getByRole("heading",{name,exact:true}).waitFor();
 async function start(id,all=false){
  await click("Open career map");await heading("Career map");
  if(all){assert.equal(await page.locator(".nsdc-job").count(),13);assert.equal(await page.getByRole("button",{name:"Choose assignment",exact:true}).count(),13);}
  await page.locator('[data-job="'+id+'"]').getByRole("button",{name:"Choose assignment",exact:true}).click();await app("Identity desk");
 }
 async function verify(){await app("Verify & file");await click("Verify configuration");await btn("File service report").waitFor();const s=await state(developer);assert.equal(s.operations.state.verified,true);}
 async function solve(){await click("Accounts");await click("Reset credentials");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");await click("Sessions");await click("Revoke · Tablet browser");await page.locator('[data-session-id="tablet"]').getByText("Revoked",{exact:true}).waitFor();}
 await page.goto(origin);await click("New Game");await heading("Intern dashboard");await start("nd-014");await click("Accounts");await click("Reset credentials");await page.locator('.identity-feedback[data-feedback="changed"]').waitFor();
 const normalState=await state(normal),normalSnapshot=await saved(normal);assert.equal(normalState.mode,"campaign");assert.equal(normalState.balance,200);assert.equal(normalState.operations.state.identity.accounts.find(a=>a.id==="owner").credentialVersion,1);
 await page.locator(".nsdc-more summary").click();await click("Main menu");await click("Developer Mode");await click("New sandbox");await heading("Developer dashboard");assert.equal(await saved(normal),normalSnapshot);
 await start("nd-014",true);let initial=await state(developer);assert.equal(initial.mode,"developer");assert.equal(initial.balance,200);assert.equal(initial.operations.state.identity.sessions.find(s=>s.id==="owner-laptop").active,true);
 await click("Sessions");await click("Revoke · Managed laptop");await page.locator('[data-session-id="owner-laptop"]').getByText("Revoked",{exact:true}).waitFor();
 const receiptRegion=page.getByRole("region",{name:"Harmful change feedback"});await receiptRegion.getByText("Recorded harmful change · Normal campaign penalty: $15 · No deduction in Developer Mode",{exact:true}).waitFor();
 const harmed=await state(developer),receipt=harmed.ledger.find(t=>t.id.includes("/harm/"));
 assert.equal(harmed.balance,initial.balance);assert.equal(receipt.amount,0);assert.equal(receipt.consequence.jobId,"nd-014");assert.equal(receipt.consequence.attempt,initial.attempt);assert.equal(receipt.consequence.normalPenalty,15);assert.equal(receipt.consequence.chargedAmount,0);assert.equal(receipt.consequence.hypothetical,true);assert.ok(receipt.consequence.affected.includes("Verified devices retain access"));
 const event=JSON.parse(await saved(developer)).events.at(-1);assert.equal(event.payload.action.type,"revokeSession");assert.equal(event.payload.action.sessionId,"owner-laptop");
 await shot("developer-hypothetical-harm",".nsdc-harm");
 await click("Restore owner access · Managed laptop");await page.locator('.identity-feedback[data-feedback="rejected"]').waitFor();assert.equal((await state(developer)).ledger.length,harmed.ledger.length);
 await click("Accounts");await click("Reset credentials");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");await click("Sessions");await click("Restore owner access · Managed laptop");await page.locator('[data-session-id="owner-laptop"]').getByText("Active",{exact:true}).waitFor();await click("Revoke · Tablet browser");await page.locator('[data-session-id="tablet"]').getByText("Revoked",{exact:true}).waitFor();
 const repaired=await state(developer);assert.equal(repaired.balance,initial.balance);assert.deepEqual(repaired.ledger,harmed.ledger);await shot("developer-repaired-access",".identity-panel");
 await verify();await click("File service report");await page.locator(".ns-db-score").getByText("Exceptional",{exact:true}).waitFor();assert.equal((await state(developer)).result.delta,0);await click("Return to dashboard");await start("nd-014",true);
 const repeat=await state(developer);assert.ok(repeat.attempt>initial.attempt);assert.equal(repeat.operations.state.identity.accounts[0].credentialVersion,0);
 await click("Sessions");await click("Revoke · Managed laptop");await receiptRegion.waitFor();await click("Restart assignment");await page.waitForFunction(async({developer,attempt})=>{const {restore}=await import("/src/save.ts");const s=restore(JSON.parse(localStorage.getItem(developer)));return s.attempt===attempt+1&&s.operations.revision===0},{developer,attempt:repeat.attempt});
 assert.equal(await receiptRegion.count(),0);const restarted=await state(developer);assert.equal(restarted.operations.state.identity.sessions.find(s=>s.id==="owner-laptop").active,true);assert.equal(restarted.balance,200);await app("Identity desk");await shot("developer-restarted-identity",".identity-panel");
 await solve();await verify();await click("File service report");await page.locator(".ns-db-score").getByText("Exceptional",{exact:true}).waitFor();assert.equal((await state(developer)).result.delta,0);await click("Return to dashboard");await start("side-account-recovery",true);
 await click("Accounts");await page.getByLabel("Inspect account").selectOption("clerk");await page.getByText("Disabled",{exact:true}).first().waitFor();await shot("developer-side-identity",".identity-panel");
 await click("Exit Developer Mode");await btn("Continue Game").waitFor();assert.equal(await saved(normal),normalSnapshot);assert.ok(await saved(developer));await click("Continue Game");await app("Identity desk");await click("Accounts");assert.equal((await state(normal)).operations.state.identity.accounts[0].credentialVersion,1);assert.equal(await saved(normal),normalSnapshot);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log("PASS RD7 real Developer Mode identity: 13 choices, accepted revocation, hypothetical $15 receipt with zero charge, rejection, repair, verification and zero settlement, repeat, fresh restart, side identity, exit with unchanged normal save.");
}catch(e){if(page){console.error((await page.locator("body").innerText()).slice(-8000));await page.screenshot({path:dir+"/failure.png",fullPage:true}).catch(()=>{});}throw e;}
finally{await browser?.close();server.kill()}
