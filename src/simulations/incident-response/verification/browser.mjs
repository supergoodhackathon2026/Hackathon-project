import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4194";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","4194","--strictPort"],{stdio:"inherit"});
const dir="rd4-browser-evidence";
await mkdir(dir,{recursive:true});
let browser;
try{
 let ready=false;
 for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
 assert.ok(ready,"Fixture server not ready");
 browser=await chromium.launch({headless:true});
 for(const [job,ids] of [["breach-047",["I3","D2"]],["university-061",["U03","U06","U08"]]]){
  const page=await browser.newPage({viewport:{width:1366,height:900}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(origin+"/src/simulations/incident-response/verification/index.html?job="+job);
  const button=name=>page.getByRole("button",{name,exact:true});
  const click=async name=>button(name).click();
  const score=()=>page.getByLabel("Fixture runtime score").innerText();
  const waitScore=async value=>page.waitForFunction(n=>document.querySelector('output[aria-label="Fixture runtime score"]')?.textContent===n,String(value));
  const screenshot=async name=>page.screenshot({path:dir+"/"+job+"-"+name+".png",fullPage:true});
  await page.getByLabel("Search records").fill("no-such-evidence");
  await page.getByText("No matching records. Clear filters or choose another view.",{exact:true}).waitFor();
  await click("Clear filters");await click("File explorer");
  await page.getByText("Transfer receipt",{exact:true}).first().waitFor();
  await click("Event logs");await page.getByLabel("Source",{exact:true}).selectOption("Identity audit");
  await page.getByLabel("Timestamp order").selectOption("newest");
  assert.ok(await page.locator(".ir-records button").count()>1);
  await click("Clear filters");
  for(const id of ids){await page.getByLabel("Search records").fill(id);await page.locator(".ir-records button").filter({hasText:id}).first().click();await click("Collect evidence");await click("Preserve snapshot");await page.locator(".ir-detail").getByText("Preserved · intact",{exact:true}).waitFor();}
  await click("Clear filters");await screenshot("evidence");
  await click("Timeline");for(const id of [...ids].reverse())await click("Append "+id);
  for(let i=0;i<ids.length;i++)for(let j=ids.length-1-i;j>0;j--){
    const current=await page.locator(".ir-chronology > li > button").allTextContents();
    const target=ids[i];const index=current.findIndex(text=>text.includes(" · "+target+" · "));
    if(index<=i)break;
    const move=button("Move "+target+" earlier");await move.focus();await page.keyboard.press("Enter");
    await page.waitForFunction(({id,index})=>document.querySelectorAll(".ir-chronology > li > button")[index-1]?.textContent?.includes(" · "+id+" · "),{id:target,index});
  }
  let order=await page.locator(".ir-chronology > li > button").allTextContents();
  assert.ok(order.every((text,i)=>text.includes(" · "+ids[i]+" · ")),JSON.stringify(order));
  await click("Remove "+ids.at(-1));await click("Append "+ids.at(-1));await screenshot("timeline");
  await click("Containment");
  const change=async(label,value)=>{await page.locator(".ir-records button").filter({hasText:label}).click();await page.getByLabel(label,{exact:true}).selectOption(value);await page.locator(".ir-detail").getByText("Current configuration:",{exact:false}).filter({hasText:value}).waitFor();};
  if(job==="breach-047"){
   await change("Remote export workstation","Isolated");await change("Session HV-29","Revoked");await change("Routing service","Isolated");
  }else{
   await click("Inspect lab fixture");await change("Lab administration console","Isolated");await change("Session C-77","Revoked");await change("Research share → external transfer","Deny");await change("Research share → institutional backup","Deny");await change("Exam platform service","Running");
  }
  await click("Verify fixture");await click("Summary");
  await page.getByText(/Needs attention/).first().waitFor();assert.notEqual(await score(),"100");
  await screenshot("mistake");
  await click("Containment");await change(job==="breach-047"?"Routing service":"Research share → institutional backup",job==="breach-047"?"Connected":"Allow");await screenshot("containment");
  await click("Verify fixture");await waitScore(100);await click("Summary");
  await page.getByText("No outstanding concerns in the supplied objective checks.",{exact:true}).waitFor();
  await screenshot("summary");await page.reload();await click("Summary");await waitScore(100);
  await page.getByText("No outstanding concerns in the supplied objective checks.",{exact:true}).waitFor();
  await page.getByText(/Final verification recorded/).waitFor();
  await page.setViewportSize({width:390,height:844});await screenshot("mobile-summary");
  assert.deepEqual(errors,[]);await page.close();console.log("PASS isolated "+job+" evidence, timeline, containment correction, reducer verification and fixture replay");
 }
}finally{await browser?.close();server.kill();}
