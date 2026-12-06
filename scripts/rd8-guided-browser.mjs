import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href);
const mode=process.argv[2]??"2",baseline=mode==="baseline",audit=mode==="audit"||baseline,version=mode==="1"?1:2;
const dir=process.env.SCREENSHOT_DIR??"rd8-guided-"+mode,origin="http://127.0.0.1:4197",normal="night-shift.campaign.v1",dev="night-shift.developer.v1",prefs="night-shift.preferences.v1";
await mkdir(dir,{recursive:true});
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","4197","--strictPort"],{stdio:"inherit"});
let browser,page;
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}assert.ok(ready);
 browser=await chromium.launch({headless:true});page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
 page.setDefaultTimeout(15000);page.on("dialog",d=>d.accept());const errors=[],external=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith("data:")&&!r.url().startsWith("blob:"))external.push(r.url())});
 const btn=name=>page.getByRole("button",{name,exact:true}),click=name=>btn(name).first().click();
 const app=async title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const heading=name=>page.getByRole("heading",{name,exact:true}).first().waitFor();
 const raw=key=>page.evaluate(k=>localStorage.getItem(k),key);
 const state=key=>page.evaluate(async k=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(k)))},key);
 const guide=()=>page.getByRole("region",{name:"Guided Testing",exact:true});
 const highlight=()=>page.locator('[data-rd8-highlight="true"]');
 const capture=async(name,selector)=>{
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){
   await page.setViewportSize({width,height});
   if(selector)await page.locator(selector).first().scrollIntoViewIfNeeded();
   await page.screenshot({path:dir+"/"+name+"-"+width+"x"+height+".png",animations:"disabled",fullPage:true});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" overflow "+width);
  }await page.setViewportSize({width:1366,height:768});
 };
 async function open(id){await click("Open career map");await heading("Career map");assert.equal(await page.locator(".nsdc-job").count(),13);await page.locator('[data-job="'+id+'"]').getByRole("button",{name:"Choose assignment",exact:true}).click();}
 await page.goto(origin);await click("New Game");await heading("Intern dashboard");
 if(!audit){
  await open("nd-014");assert.equal(await guide().count(),0);assert.equal(await highlight().count(),0);await app("Identity desk");assert.equal(await guide().count(),0);assert.equal(await page.getByText(/Next useful action:/).count(),0);
 }
 const more=page.locator(".nsdc-more");if(await more.count()&&!(await more.evaluate(e=>e.open)))await more.locator("summary").click();await click("Main menu");await heading("Help Desk.");
 const normalBefore=await raw(normal),prefsBefore=await raw(prefs);
 await click("Developer Mode");await click("New sandbox");await heading("Developer dashboard");
 if(version===1){const legacy={...JSON.parse(await raw(dev)),scenarioVersion:1};await click("Settings & saves");await page.getByLabel("Import Save",{exact:true}).setInputFiles({name:"developer-v1.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(legacy))});await click("Confirm import and replace");await click("Continue sandbox");await heading("Developer dashboard");}
 assert.equal(JSON.parse(await raw(dev)).scenarioVersion,version);
 if(audit){
  await open("nd-014");if(!baseline){await guide().getByRole("checkbox").uncheck();assert.equal(await highlight().count(),0);}
  await app("Identity desk");await page.getByLabel("Account filter").selectOption("owner");await click("Inspect event remote");await page.getByRole("article",{name:"Selected authentication event"}).waitFor();
  await click("Inspect linked account");await click("Reset credentials");await page.locator('.identity-feedback[data-feedback="changed"]').waitFor();
  await click("Authentication logs");assert.equal(await page.getByLabel("Account filter").inputValue(),"owner");
  await capture("identity-before-tool-switch",".identity-desk");
  await page.setViewportSize({width:390,height:844});
  const table=page.locator(".identity-table-wrap");await table.scrollIntoViewIfNeeded();const tableBefore=await table.evaluate(e=>{e.scrollLeft=Math.min(120,e.scrollWidth-e.clientWidth);return e.scrollLeft;});assert.ok(tableBefore>0,"Expected real horizontal identity record scroll at narrow viewport");
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await app("Verify & file");await app("Identity desk");
  const filter=await page.getByLabel("Account filter").inputValue(),selected=await page.getByRole("article",{name:"Selected authentication event"}).count();
  if(!baseline)await page.waitForFunction(before=>Math.abs((document.querySelector(".identity-table-wrap")?.scrollLeft??0)-before)<=2,tableBefore);
  const tableAfter=await table.evaluate(e=>e.scrollLeft);
  console.log("IDENTITY_AUDIT",JSON.stringify({baseline,filter,selected,scrollAxis:"horizontal identity record table",scrollBefore:tableBefore,scrollAfter:tableAfter,extraClicksToRecover:(filter==="owner"?0:1)+(selected?0:1)}));
  if(!baseline){assert.equal(filter,"owner");assert.equal(selected,1);assert.ok(Math.abs(tableAfter-tableBefore)<=2);}
  await page.setViewportSize({width:1366,height:768});
  await capture("identity-after-tool-switch",".identity-desk");
  await click("Accounts");await page.getByLabel("Inspect account").selectOption("support");await page.locator("details").filter({has:page.getByText("Account owner notes",{exact:true})}).last().locator("summary").click();
  await click("Sessions");await click("Revoke · Help desk workstation");await page.locator('[data-session-id="desk"]').getByText("Revoked",{exact:true}).waitFor();assert.equal(await page.getByLabel("Inspect account").inputValue(),"support");
  await click("Restore owner access · Help desk workstation");await page.locator('[data-session-id="desk"]').getByText("Active",{exact:true}).waitFor();await app("Verify & file");await app("Identity desk");
  if(!baseline){assert.equal(await page.getByLabel("Inspect account").inputValue(),"support");await page.locator('[data-session-id="desk"]').getByText("Active",{exact:true}).waitFor();await click("Accounts");assert.equal(await page.locator("details").filter({has:page.getByText("Account owner notes",{exact:true})}).last().getAttribute("open"),null);}
  console.log("PASS actual identity accepted actions retain selection; tool-return context audited");
  // Finish the real Northline route, then independently audit personal and legitimate account recovery.
  await click("Accounts");await page.getByLabel("Inspect account").selectOption("owner");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");await click("Sessions");await click("Revoke · Tablet browser");
  async function file(){await app("Verify & file");await click("Verify configuration");await click("File service report");await page.locator(".ns-db-score").getByText("Exceptional",{exact:true}).waitFor();await click("Return to dashboard");}
  await file();
  await open("personal-033");if(!baseline)assert.equal(await guide().getByRole("checkbox").isChecked(),false);
  await app("Identity desk");await page.getByLabel("Account filter").selectOption("owner");await click("Inspect event remote");await click("Inspect linked account");
  await app("Application grants");await page.getByLabel("Mailbox authentication",{exact:false}).selectOption("Passkey");await app("Identity desk");
  const personalView=await page.locator(".identity-nav button[aria-pressed=true]").innerText();
  const personalAccount=await page.getByLabel("Inspect account").count()?await page.getByLabel("Inspect account").inputValue():null;
  console.log("IDENTITY_WORKFLOW",JSON.stringify({id:"personal-033",baseline,view:personalView,account:personalAccount,extraViewChanges:personalView==="Accounts"?0:1}));
  if(!baseline){assert.equal(personalView,"Accounts");assert.equal(personalAccount,"owner");}
  await click("Accounts");await page.getByLabel("Inspect account").selectOption("owner");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");await click("Sessions");await click("Revoke · Tablet browser");await app("Application grants");await page.getByLabel("DocSort Demo",{exact:false}).selectOption("Revoked");
  await capture("personal-grants",".identity-access");await file();
  await open("side-account-recovery");await app("Identity desk");await page.getByLabel("Account filter").selectOption("clerk");await click("Inspect event OA1");await click("Inspect linked account");await click("Enable account");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("verified");
  await app("Evidence vault");await page.getByLabel("Search records").fill("OR2");await page.getByRole("group",{name:"Matching evidence"}).getByRole("button").filter({hasText:"OR2"}).click();await click("Collect evidence");await click("Preserve snapshot");
  await app("Identity desk");const recoveryView=await page.locator(".identity-nav button[aria-pressed=true]").innerText(),recoveryAccount=await page.getByLabel("Inspect account").count()?await page.getByLabel("Inspect account").inputValue():null;
  console.log("IDENTITY_WORKFLOW",JSON.stringify({id:"side-account-recovery",baseline,view:recoveryView,account:recoveryAccount,extraViewChanges:recoveryView==="Recovery"?0:1}));
  if(!baseline){assert.equal(recoveryView,"Recovery");assert.equal(recoveryAccount,"clerk");}
  await click("Sessions");await page.getByLabel("Inspect account").selectOption("clerk");await click("Restore owner access · Assigned payroll terminal");await capture("legitimate-recovery",".identity-desk");await file();
 }else{
  const ids=["nd-014","network-021","personal-033","breach-047","patching-052","university-061","ai-073","side-account-recovery","side-basic-connectivity","side-folder-permissions","side-service-configuration","side-network-outage","side-app-dependency"];
  const signature=()=>page.evaluate(()=>{const e=document.querySelector('[data-rd8-highlight=true]'),p=document.querySelector('.rd8-guided [data-next-task]');return e&&p?JSON.stringify([e.dataset.guideKey??e.getAttribute("aria-label"),p.getAttribute("data-next-task"),p.getAttribute("data-next-value"),p.getAttribute("data-next-account")]):null;});
  async function advance(){
   await highlight().waitFor();assert.equal(await highlight().count(),1);
   const prior=await signature(),info=JSON.parse(prior),el=highlight();const tag=await el.evaluate(e=>e.tagName);
   console.log("GUIDE",info.join(" | "));
   if(tag==="SELECT"){const value=info[0]==="identity-account"?info[3]:info[2];assert.ok(value,"Missing highlighted selection value "+prior);await el.selectOption(value);}
   else{await el.click();}
   await page.waitForFunction(prior=>{const e=document.querySelector('[data-rd8-highlight=true]'),p=document.querySelector('.rd8-guided [data-next-task]');if(!document.querySelector('.rd8-guided'))return true;if(!e||!p)return false;return JSON.stringify([e.dataset.guideKey??e.getAttribute("aria-label"),p.getAttribute("data-next-task"),p.getAttribute("data-next-value"),p.getAttribute("data-next-account")])!==prior},prior);
  }
  for(const id of ids){
   await open(id);await guide().waitFor();await highlight().waitFor();assert.equal(await highlight().getAttribute("data-guide-key"),"read-record");
   const before=await state(dev);assert.equal(before.balance,200);const attempt=before.attempt;
   await click("Restart assignment");await page.waitForFunction(async({dev,attempt})=>{const {restore}=await import("/src/save.ts");return restore(JSON.parse(localStorage.getItem(dev))).attempt===attempt+1},{dev,attempt});
   await highlight().waitFor();assert.equal(await highlight().getAttribute("data-guide-key"),"read-record");
   if(id==="nd-014"){
    const journal=await raw(dev);await guide().getByRole("checkbox").uncheck();await page.waitForFunction(()=>!document.querySelector('[data-rd8-highlight=true]'));assert.equal(await raw(dev),journal);
    await guide().getByRole("checkbox").check();await highlight().waitFor();await guide().getByRole("button",{name:"Focus highlighted control"}).focus();await page.keyboard.press("Enter");assert.equal(await highlight().evaluate(e=>document.activeElement===e),true);await page.keyboard.press("Enter");
    await highlight().waitFor();
   }else await advance();
   await advance();await capture(id+"-actual-guide",'[data-rd8-highlight=true]');
   let harmed=false,steps=0;
   while(await guide().count()&&steps++<100){
    if(id==="nd-014"&&!harmed&&(await state(dev)).operations?.state.verified){
     await app("Identity desk");await click("Sessions");await page.getByLabel("Inspect account").selectOption("owner");await click("Revoke · Managed laptop");await page.locator('[data-session-id="owner-laptop"]').getByText("Revoked",{exact:true}).waitFor();const s=await state(dev);assert.equal(s.balance,200);assert.equal(s.operations.state.verified,false);assert.equal(s.ledger.at(-1).consequence.chargedAmount,0);harmed=true;await capture("identity-mistake-correction",'[data-rd8-highlight=true]');
    }
    await advance();
   }
   assert.ok(steps<100,"guided loop exceeded bound "+id);
   await page.locator(".ns-db-score").getByText("Exceptional",{exact:true}).waitFor();
   const filed=await state(dev);assert.equal(filed.activeJobId,id);assert.equal(filed.balance,200);assert.equal(filed.result.delta,0);assert.equal(filed.result.score,100);
   console.log("PASS_GUIDED_ROUTE",JSON.stringify({id,version,steps,attempt:filed.attempt,score:filed.result.score}));await click("Return to dashboard");
  }
 }
 await click("Exit Developer Mode");await heading("Help Desk.");assert.equal(await raw(normal),normalBefore);assert.equal(await raw(prefs),prefsBefore);assert.equal(JSON.parse(await raw(dev)).activeTimeMs,undefined);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log("PASS normal save/preferences isolated; scenario",version);
}catch(e){if(page){console.error((await page.locator("body").innerText()).slice(-10000));await page.screenshot({path:dir+"/failure.png",fullPage:true}).catch(()=>{});}throw e;}
finally{await browser?.close();server.kill()}
