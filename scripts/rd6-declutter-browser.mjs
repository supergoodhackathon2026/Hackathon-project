import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const baseline=process.env.VISUAL_BASELINE==="1",dir=process.env.SCREENSHOT_DIR||"declutter-evidence";
const origin="http://127.0.0.1:4198";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port","4198","--strictPort"],{stdio:"ignore"});
await mkdir(dir,{recursive:true});let browser,page;
try{
 for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,args:["--no-proxy-server"]});
 page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
 page.setDefaultTimeout(9000);page.on("dialog",d=>d.accept());
 const errors=[],external=[],geometry=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith("data:")&&!r.url().startsWith("blob:"))external.push(r.url());});
 const btn=name=>page.getByRole("button",{name,exact:true}),click=name=>btn(name).first().click();
 const heading=name=>page.getByRole("heading",{name,exact:true}).first().waitFor();
 const app=title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const progress=j=>{const {activeTimeMs,...rest}=j;return rest};
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("night-shift.campaign.v1")));
 const capture=async(name,selector)=>{
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){
   await page.setViewportSize({width,height});await page.evaluate(()=>window.scrollTo(0,0));
   if(selector)await page.locator(selector).first().scrollIntoViewIfNeeded();
   const data=await page.evaluate(()=>{
    const visible=s=>[...document.querySelectorAll(s)].find(e=>e.getClientRects().length>0);
    const measure=s=>{const e=visible(s);if(!e)return null;const r=e.getBoundingClientRect();const parent=e.closest(".ws-scene,.office-scene")?.getBoundingClientRect();return {width:r.width,height:r.height,inside:parent?r.left>=parent.left-1&&r.right<=parent.right+1&&r.top>=parent.top-1&&r.bottom<=parent.bottom+1:true};};
    const screen=visible(".ws-screen"),r=screen?.getBoundingClientRect();const hit=r&&r.width>0&&r.height>0?[.15,.5,.85].flatMap(x=>[.15,.5,.85].map(y=>{const px=r.x+r.width*x,py=r.y+r.height*y;if(px<0||px>=innerWidth||py<0||py>=innerHeight)return null;return screen.contains(document.elementFromPoint(px,py));})):null;
    const launcher=visible(".wsd-nav");return {launcherOverflow:launcher?Math.max(0,launcher.scrollWidth-launcher.clientWidth):null,documentWidth:document.documentElement.scrollWidth,monitor:measure(".ws-monitor"),screen:measure(".ws-screen"),officeMonitor:measure(".office-monitor"),hit,nav:[...document.querySelectorAll(".wsd-nav .wsd-app strong")].map(e=>e.textContent),documentationTop:!!document.querySelector(".wsd-documentation"),body:document.body.innerText.slice(0,160)};
   });
   geometry.push({name,width,height,...data});assert.ok(data.documentWidth<=width+1,name+" horizontal overflow "+width);if(!baseline&&width===390&&data.launcherOverflow!==null)assert.ok(data.launcherOverflow<=1,name+" launcher horizontal overflow");
   if(data.monitor)assert.ok(data.monitor.inside,name+" clipped monitor");
   if(data.officeMonitor)assert.ok(data.officeMonitor.inside,name+" clipped office monitor");
   if(data.hit)assert.ok(data.hit.filter(x=>x!==null).every(Boolean),name+" obstructed screen");
   await page.screenshot({path:dir+"/"+name+"-"+width+"x"+height+".png",animations:"disabled"});
  }
  await page.setViewportSize({width:1366,height:768});
 };
 await page.clock.install();await page.goto(origin);await capture("menu");
 if(!baseline){await click("Start tutorial");await page.locator(".training-workspace").waitFor();await capture("training",".training-workspace");await click("Pause training");assert.equal(await saved(),null);}
 // Explicitly imported empty v4 development journal (supported existing backup format).
 await click("Settings & saves");await heading("Settings & saves");await capture("settings",".player-settings");
 const fixture={version:4,rulesVersion:2,economyVersion:3,experience:"operations-v1",legacyWorkThrough:0,id:"rd6-declutter-browser",events:[]};
 await page.getByLabel("Import Save",{exact:true}).setInputFiles({name:"puzzle.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(fixture))});
 await heading("Review imported campaign");await click("Confirm import and replace");await click("Continue Game");await heading("Intern dashboard");assert.equal((await saved()).version,4);
 await capture("dashboard",".ws-scene");
 if(baseline){await capture("career-map-preview","[aria-label='Puzzle career map']");await page.locator(".nsr-collection summary").click();await capture("achievements",".nsr-collection");await page.locator(".nsr-collection summary").click();await click("Open job");}
 else {
  const before=await saved();await click("Open career map");await heading("Career map");assert.equal(await page.locator(".nsdc-job").count(),13);assert.equal(await page.locator('[data-job-status="unregistered"]').count(),0);assert.equal(await page.locator(".nsdc-job").getByRole("button",{name:"Choose assignment"}).count(),2);await capture("career-map",".nsdc-map");await click("Return to previous screen");assert.deepEqual(progress(await saved()),progress(before));
  await click("Achievement collection · 0/13");await heading("Achievements");assert.equal(await page.locator('[data-unlocked="false"]').count(),13);await capture("achievements",".nsdc-page");await click("Return to previous screen");assert.deepEqual(progress(await saved()),progress(before));
  await click("Open career map");await page.locator('[data-job="nd-014"]').getByRole("button",{name:"Choose assignment"}).click();
 }
 await page.locator(".ws-desktop").waitFor();await capture("active-assignment",".ws-scene");
 if(!baseline){const nav=await page.locator(".wsd-nav .wsd-app strong").allTextContents();assert.equal(nav[0],"Desktop");assert.ok(!nav.includes("Client records"));assert.equal(await page.locator(".wsd-documentation").count(),1);await page.locator(".wsd-documentation summary").click();await capture("documentation",".wsd-documentation");await page.locator(".wsd-documentation summary").click();}
 if(!baseline){const records=page.locator(".wsd-app").filter({has:page.getByText("Desktop",{exact:true})});await records.focus();await page.keyboard.press("Enter");assert.equal(await records.getAttribute("aria-current"),"page");await page.locator("#client-records").waitFor();await page.locator("#original-records").waitFor();const beforeRecords=await saved();await click("Expand All");assert.ok(await page.locator("#original-records [aria-expanded=true]").count()>0);await click("Collapse All");assert.equal(await page.locator("#original-records [aria-expanded=true]").count(),0);assert.deepEqual(progress(await saved()),progress(beforeRecords));assert.ok(await page.getByRole("region",{name:"Objective checks",exact:true}).isVisible());}else await app("Client records");await capture("client-records",".ws-scene");
 await app("Identity desk");await capture("investigation",".ws-scene");
 const journal=await saved();await click("Knowledge library");await page.locator(".edu-library").waitFor();await page.getByRole("searchbox").fill("MFA");await capture("library",".edu-library");await click("Return to tool");assert.deepEqual(progress(await saved()),progress(journal));
 const summary=baseline?page.getByText("Assistants (0 hired)",{exact:true}):page.getByText("Request Assistance (0 hired)",{exact:true});await summary.click();await click("Hire Kit Rowan");await click("Confirm hire");if(!baseline){await page.getByLabel("Choose task",{exact:true}).waitFor();await page.getByLabel("Choose task",{exact:true}).selectOption({label:"Review authentication inventory · Investigation"});}await click("Assign: Review authentication inventory");await click("Complete: Review authentication inventory");await page.getByText(/recorded sign-in events;.*active sessions/).waitFor();await capture("assistant",baseline?"details:has-text('Assistants (1 hired)')":".nsdc-assistance");await page.getByText(baseline?"Assistants (1 hired)":"Request Assistance (1 hired)",{exact:true}).click();
 await click("Accounts");await click("Disable account");if(!baseline){const harm=page.locator(".nsdc-harm");await harm.waitFor();assert.match(await harm.innerText(),/\$15 deducted/);assert.match(await harm.innerText(),/Required account disabled/);await capture("harm-feedback",".nsdc-harm");}await click("Enable account");await click("Reset credentials");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");await click("Sessions");await click("Restore owner access · Managed laptop");if(await btn("Revoke · Tablet browser").count())await click("Revoke · Tablet browser");
 await app("Verify & file");await click("Verify configuration");await page.locator(".operation-verification [data-verification=verified]").first().waitFor();await capture("verification",".ws-scene");
 await click("Office management");await capture("office",".office-monitor");await click("Return to workstation");await capture("seated",".ws-scene");await click("Expand computer");await capture("expanded",".ws-scene");await click("Return to workstation");
 await app("Verify & file");await click("File service report");await page.locator(".ns-db-score").getByText("Exceptional",{exact:true}).waitFor();await capture("report",".ws-scene");await click("Return to dashboard");
 if(!baseline){await click("Open career map");await page.locator('[data-job="nd-014"][data-job-status="completed"]').waitFor();await page.locator('[data-job="network-021"][data-job-status="available"]').waitFor();await capture("career-map-progress",".nsdc-map");assert.equal(await page.locator(".nsdc-job").getByRole("button",{name:"Choose assignment"}).count(),3);await page.locator('[data-job="nd-014"]').getByRole("button",{name:"Review paid report"}).click();await heading("Historical report review");await capture("historical-report",".ws-scene");await click("Return to dashboard");}
 if(!baseline){await page.getByText("Career & options",{exact:true}).click();await click("Achievements");await heading("Achievements");assert.ok(await page.locator("[data-unlocked=true]").count()>0);await capture("achievements-earned",".nsdc-page");await click("Return to previous screen");}
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 await writeFile(dir+"/geometry.json",JSON.stringify({baseline,geometry,errors,external},null,2));console.log("PASS real v4 import, map navigation, active tools, actual assistant receipt, harmful operation/repair, verification, office transitions and filed report; four viewport captures");
}catch(e){console.error((await page?.locator("body").innerText())?.slice(-6000));throw e;}finally{await browser?.close();server.kill();}
