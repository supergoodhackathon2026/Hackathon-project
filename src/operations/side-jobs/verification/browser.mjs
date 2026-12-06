import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4196",dir="rd4-side-screenshots";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","4196","--strictPort"],{stdio:"inherit"});
let browser;
const ids=["side-account-recovery","side-basic-connectivity","side-folder-permissions","side-service-configuration","side-network-outage","side-app-dependency"];
try{
 await mkdir(dir,{recursive:true});let ready=false;
 for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready);
 browser=await chromium.launch({headless:true});
 const failures=[];
 for(const id of ids){
  const page=await browser.newPage({viewport:{width:1366,height:900}});page.setDefaultTimeout(7000);
  const errors=[],external=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",request=>{if(!request.url().startsWith(origin+"/")&&!request.url().startsWith("data:"))external.push(request.url());});
  const button=name=>page.getByRole("button",{name,exact:true});
  const click=async name=>button(name).click();
  const app=async name=>page.getByRole("navigation",{name:"Applications"}).getByRole("button",{name,exact:true}).click();
  // Nested select labels may include option text in the accessible name. Scope to the actual control.
  const change=async(label,value)=>{const control=page.getByRole("combobox",{name:new RegExp("^"+label)});await control.waitFor();assert.equal(await control.count(),1,"Unique control: "+label);await control.selectOption(value);assert.equal(await control.inputValue(),value,"Accepted control: "+label);};
  const score=async()=>Number(await page.getByLabel("Fixture score").innerText());
  const harms=async()=>Number(await page.getByLabel("Fixture harmful operations").innerText());
  const capture=async name=>page.screenshot({path:dir+"/"+id+"-"+name+".png",fullPage:true});
  const record=async(id)=>{await app("Evidence vault");await page.getByLabel("Search records").fill(id);const row=page.getByRole("group",{name:"Matching evidence"}).getByRole("button").filter({hasText:id});await row.click();const collect=button("Collect evidence");if(await collect.isEnabled())await collect.click();await click("Preserve snapshot");};
  const process=async(name,verb)=>{await app("Process manager");await page.getByLabel("Process list").getByRole("button").filter({hasText:name}).click();await click(verb+" process");};
  const device=async(name,link)=>{await app("Network map");await click("Device list");await click("Inspect "+name);await page.getByLabel("Network inspector").getByRole("button",{name:new RegExp("^"+link+" ·")}).click();};
  const configure=async(label,value)=>{await app("Configuration console");await change(label,value);};
  const verify=async()=>{await app("Verify & file");await click("Verify configuration");};
  try{
  await page.goto(origin+"/src/operations/side-jobs/verification/index.html?job="+id);
  await page.getByRole("heading",{level:1}).waitFor();const initialScore=await score();assert.ok(initialScore<100);await capture("initial-ticket");
  await app("Documentation");await page.getByRole("heading",{name:"Relevant documentation"}).waitFor();await page.locator(".side-tool details summary").first().click();await capture("documentation");
  await app("Client records");const task=page.getByRole("heading",{name:"Assistant task fixture"}).locator("..").getByRole("button").first();const assistantRevision=Number(await page.getByLabel("Fixture revision").innerText());await task.click();assert.equal(Number(await page.getByLabel("Fixture revision").innerText()),assistantRevision+1);assert.equal(await harms(),0);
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
  await capture("remediation");await verify();assert.equal(await score(),100,id+" remediation");
  const before=await harms();
  if(id==="side-account-recovery"){
   await app("Identity desk");await click("Accounts");await change("Inspect account","supervisor");await click("Sessions");await page.locator('[data-session-id="supervisor-terminal"]').getByRole("button",{name:/Revoke/}).click();
  }else if(id==="side-basic-connectivity")await configure("Print queue service","Stopped");
  else if(id==="side-folder-permissions")await configure("External reviewer · project drawings","Edit");
  else if(id==="side-service-configuration")await process("Audit collector","Suspend");
  else if(id==="side-network-outage")await configure("Diagnostics → scheduling","Deny");
  else await process("Credential broker","Suspend");
  assert.equal(await harms(),before+1);await verify();assert.ok(await score()<100);await click("Review verified report");await page.getByRole("heading",{name:"Unresolved requirements"}).waitFor();await capture("mistake-report");
  if(id==="side-account-recovery"){
   await app("Identity desk");await click("Accounts");await change("Inspect account","supervisor");await click("Sessions");await page.locator('[data-session-id="supervisor-terminal"]').getByRole("button",{name:/Restore/}).click();
  }else if(id==="side-basic-connectivity")await configure("Print queue service","Running");
  else if(id==="side-folder-permissions")await configure("External reviewer · project drawings","Read");
  else if(id==="side-service-configuration")await process("Audit collector","Restore");
  else if(id==="side-network-outage")await configure("Diagnostics → scheduling","Allow");
  else await process("Credential broker","Restore");
  assert.equal(await harms(),before+1);await verify();assert.equal(await score(),100);await click("Review verified report");await page.getByText("All filed checks passed.",{exact:true}).waitFor();await page.getByText(/^Recovered before filing:/).first().waitFor();await capture("success-report");
  const revision=await page.getByLabel("Fixture revision").innerText();await page.reload();await app("Verify & file");assert.equal(await score(),100);assert.equal(await page.getByLabel("Fixture revision").innerText(),revision);assert.equal(await harms(),before+1);
  await click("Review verified report");await page.setViewportSize({width:390,height:844});await capture("mobile-report");assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Mobile report overflow");
  await page.goto(origin+"/src/operations/side-jobs/verification/index.html?job="+id+"&attempt=99");await page.getByRole("heading",{level:1}).waitFor();assert.equal(await score(),initialScore);assert.equal(await page.getByLabel("Fixture revision").innerText(),"0");assert.equal(await page.getByLabel("Fixture attempt").innerText(),"99");assert.equal(await harms(),0);await app("Verify & file");assert.ok(await button("Verify configuration").isEnabled());assert.ok(await button("Review verified report").isDisabled());assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log("PASS "+id+" actual tools, assistant action, remediation, harm, recovery, report, reload");
  }catch(e){failures.push(id+": "+String(e));console.error("FAIL "+id,e);await capture("failure").catch(()=>{});console.error((await page.locator("body").innerText().catch(()=>"")).slice(0,4000));}finally{await page.close();}
 }
 assert.deepEqual(failures,[],"All six browser cases must pass");
}finally{await browser?.close();server.kill();}
