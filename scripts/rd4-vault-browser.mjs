import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const root=resolve(process.argv[2]??"."), phase=process.argv[3]??"after",out=resolve("rd4-vault-screenshots",phase),origin="http://127.0.0.1:"+(phase==="before"?4198:4208),key="night-shift.campaign.v1";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port",new URL(origin).port,"--strictPort"],{cwd:root,stdio:"inherit"});
let browser,page;
try{
 await mkdir(out,{recursive:true});let ready=false;for(let i=0;i<120;i++){try{if((await fetch(origin)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}assert.ok(ready);
 browser=await chromium.launch({headless:true});
 page=await browser.newPage({viewport:{width:1366,height:900},reducedMotion:"reduce"});page.setDefaultTimeout(15000);page.on("dialog",d=>d.accept());
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const button=name=>page.getByRole("button",{name,exact:true});const click=name=>button(name).click();
 const app=title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const capture=async name=>{for(const [width,height] of [[1366,900],[390,844]]){await page.setViewportSize({width,height});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:out+"/"+name+"-"+width+".png",fullPage:true,animations:"disabled"});if(phase==="after")assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" overflow "+width)}await page.setViewportSize({width:1366,height:900})};
 await page.goto(origin);await click("New Game");await page.getByRole("heading",{name:"Intern dashboard"}).waitFor();
 await click("Open career map");await page.locator('[data-job="side-account-recovery"]').getByRole("button",{name:"Choose assignment",exact:true}).click();
 await app("Client records");const original=await saved();const originalGroup=page.locator(".edu-ticket-evidence");await originalGroup.locator(":scope > summary").click();const detail=originalGroup.locator("details").filter({has:page.locator("summary").filter({hasText:"Manager confirmation"})});await detail.locator("summary").click();assert.ok(await detail.evaluate(el=>el.open));assert.deepEqual(await saved(),original,"Opening original record must not collect evidence");
 await capture("original-record");
 await app("Evidence vault");const vault=page.getByRole("region",{name:"Evidence workstation"});await vault.waitFor();assert.equal(await vault.count(),1);
 await vault.getByLabel("Search records").fill("OR2");await vault.getByRole("group",{name:"Matching evidence"}).getByRole("button",{name:/ · OR2 · /}).click();assert.deepEqual(await saved(),original,"Selection must not change journal");
 await vault.getByLabel("Search records").fill("");await capture("vault-original");await vault.getByLabel("Search records").fill("OR2");
 const eventsBefore=(await saved()).events.length;await vault.getByRole("button",{name:"Collect evidence",exact:true}).click();
 await vault.getByRole("article",{name:"Record details"}).getByText("Collected · not preserved",{exact:true}).waitFor();
 assert.equal((await saved()).events.length,eventsBefore+1);
 if(phase==="after"){await vault.getByText("Collected OR2",{exact:true}).waitFor();await vault.getByRole("button",{name:"Evidence collection",exact:true}).click();assert.equal(await vault.getByRole("group",{name:"Matching evidence"}).getByRole("button").count(),1);}
 await capture("vault-collected");
 await vault.getByRole("button",{name:"Preserve snapshot",exact:true}).click();
 await vault.getByRole("article",{name:"Record details"}).getByText("Preserved · intact",{exact:true}).waitFor();
 assert.equal((await saved()).events.length,eventsBefore+2);assert.ok(await vault.getByRole("button",{name:"Remove from collection",exact:true}).isDisabled());
 if(phase==="after"){await vault.getByText("Preserved OR2",{exact:true}).waitFor();await vault.getByRole("button",{name:"Preserved evidence",exact:true}).click();assert.equal(await vault.getByRole("group",{name:"Matching evidence"}).getByRole("button").count(),1);const before=await saved();await vault.getByRole("button",{name:"File explorer",exact:true}).click();assert.equal(await vault.getByRole("group",{name:"Matching evidence"}).getByRole("button").count(),0);await vault.getByRole("button",{name:"Event logs",exact:true}).click();assert.equal(await vault.getByRole("group",{name:"Matching evidence"}).getByRole("button").count(),1);assert.deepEqual(await saved(),before);}
 await capture("vault-preserved");assert.deepEqual(errors,[]);console.log("PASS "+phase+" actual application original record, vault selection, collect, preserve and protected snapshot");
}catch(error){if(page){console.error("VAULT FAILURE",phase,(await page.locator("body").innerText().catch(()=>"")).slice(0,3000));await page.screenshot({path:out+"/failure.png",fullPage:true}).catch(()=>{});}throw error;}finally{await browser?.close();if(server.exitCode===null){const exited=new Promise(resolve=>server.once("exit",resolve));server.kill();await exited;}}
