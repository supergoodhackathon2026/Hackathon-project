import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4189";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port","4189","--strictPort"],{stdio:"ignore"});
const dir=process.env.SCREENSHOT_DIR||"training-evidence";
await mkdir(dir,{recursive:true});
let browser,page;
try{
 for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
 const errors=[],external=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith("data:"))external.push(r.url());});
 page.on("dialog",d=>d.accept());page.setDefaultTimeout(8000);
 const btn=name=>page.getByRole("button",{name,exact:true});
 const click=async name=>btn(name).click();
 const stage=async n=>{
 await page.waitForFunction(n=>document.querySelector(".training-guide")?.getAttribute("data-training-stage")===String(n),n);
 assert.equal(await page.locator(".training-steps li").count(),6);
 if(n<8){assert.equal(await page.locator(".training-steps li[aria-current=step]").count(),1);assert.equal(await page.locator(".training-instruction").count(),1);}
 assert.ok(await page.locator(".training-workspace [data-practice-cue]").count()<=1,"Multiple identity cues");
};
 const app=async title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const saved=()=>page.evaluate(()=>localStorage.getItem("night-shift.campaign.v1"));
 const prefs=()=>page.evaluate(()=>localStorage.getItem("night-shift.preferences.v1"));
 const mounted=process.env.TRAINING_COMPLETION_MOUNT!=="0";
 const practice=()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem("night-shift.identity.practice.v1")));
 const status=async(title,state)=>page.waitForFunction(({title,state})=>[...document.querySelectorAll(".wsd-objectives li")].some(el=>el.textContent.includes(title)&&el.getAttribute("data-verification")===state),{title,state});
 const shot=async(name,selector)=>{if(selector)await page.locator(selector).first().scrollIntoViewIfNeeded();await page.screenshot({path:dir+"/"+name+".png",animations:"disabled"});};
 await page.clock.install();await page.goto(origin);
 assert.equal(await saved(),null);
 await click("Settings & saves");await page.getByRole("checkbox",{name:"Offer interactive tutorial"}).uncheck();await click("Return to previous screen");
 assert.equal(await btn("Start tutorial").count(),0);await btn("Open beginner tutorial").waitFor();
 await click("Settings & saves");await page.getByRole("checkbox",{name:"Offer interactive tutorial"}).check();await click("Return to previous screen");
 const preferencesBefore=await prefs();
 await click("Start tutorial");await stage(1);
 await click("Skip training");await btn("New Game").waitFor();assert.equal(await saved(),null);
 assert.equal(await btn("Start tutorial").count(),0);assert.equal(await btn("Skip tutorial").count(),0);
 await click("Open beginner tutorial");await stage(1);
 await page.getByRole("navigation",{name:"Client tickets"}).getByRole("button").focus();await page.keyboard.press("Enter");await stage(2);
 await page.getByRole("heading",{name:"Business requirements",exact:true}).waitFor();await shot("01-training-ticket",".wsi-ticket");
 await click("Open practice tools");await stage(2);
 await page.getByLabel("Search records").fill("missing-record");await page.locator('[data-practice-cue="clear-filters"]').waitFor();await click("Clear filters");await page.locator('[data-practice-cue="event:G-103"]').waitFor();
 assert.equal(await page.locator(".training-workspace .edu-tool").count(),0,"practice must not consume campaign tool introductions");
 await click("Inspect event G-101");await stage(2);await page.locator('.training-message[data-feedback="exploration"]').filter({hasText:"different device"}).waitFor();
 const before=(await practice()).events.length;
 await btn("Inspect event G-103").focus();await page.keyboard.press("Enter");
 await page.getByText("No session",{exact:true}).waitFor();assert.equal(await btn("Inspect linked session").count(),0);
 await stage(2);assert.equal((await practice()).events.length,before+1);
 await click("Pause training");await btn("Resume training").waitFor();assert.equal(await saved(),null);
 await page.reload();await click("Resume training");await stage(2);
 await click("Open practice identity desk");await click("Inspect event G-104");await stage(3);await shot("02-authentication-event",".identity-event");
 await click("Sessions");await click("Inspect session · Gallery display G-12");await stage(3);
 await page.locator(".training-message").filter({hasText:"another device"}).waitFor();
 await page.locator('[data-session-id="gallery-12"].identity-selected').waitFor();
 await click("Authentication logs");await click("Inspect event G-104");
 await btn("Inspect linked session").focus();await page.keyboard.press("Enter");await stage(4);
 const session=page.locator('[data-session-id="loaner-07"].identity-selected');
 await session.waitFor();assert.equal(await session.evaluate(el=>document.activeElement===el),true);
 await shot("03-linked-session",'[data-session-id="loaner-07"]');
 // A legitimate session can be revoked by mistake; the real reducer must allow correction.
 await click("Revoke · Gallery display G-12");await stage(4);await page.locator('.training-message[data-feedback="disruption"]').filter({hasText:"Service interruption: gallery display"}).waitFor();
 await click("Revoke · Loaner kiosk K-07");await stage(5);
 const count=(await practice()).events.length;
 await click("Restore owner access · Loaner kiosk K-07");await stage(5);
 assert.equal((await practice()).events.length,count);
 await page.locator('.identity-feedback[data-feedback="rejected"]').waitFor();await page.locator('.training-message[data-feedback="rejected"]').waitFor();
 await click("Open practice verification");await click("Verify practice configuration");await stage(5);
 await status("Retired loaner has no access","verified");await status("Gallery display access available","attention");await page.locator('.training-message[data-feedback="verification-failed"]').waitFor();
 await page.locator(".training-instruction").filter({hasText:"Gallery display G-12 is disconnected"}).waitFor();
 await shot("04a-failed-check-guidance",".training-guide");
 await click("Open practice identity desk");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("old-vendor");
 await click("Sessions");const blockedCount=(await practice()).events.length;await click("Restore owner access · Gallery display G-12");
 assert.equal((await practice()).events.length,blockedCount);await page.locator(".training-message").filter({hasText:"Recovery channel is not owner-approved"}).waitFor();
 await click("Recovery");await page.locator('[data-practice-cue="recovery:exhibit"]').waitFor();await shot("04b-recovery-prerequisite",".identity-panel");
 await page.getByLabel("Recovery channel").selectOption("coordinator");await click("Sessions");await click("Restore owner access · Gallery display G-12");await stage(5);
 await status("Retired loaner has no access","verified");
 await click("Open practice verification");await click("Verify practice configuration");await stage(6);
 await status("Gallery display access available","verified");await shot("04-successful-verification",".training-verification");
 await app("Practice identity desk");await click("Accounts");await page.getByLabel("Inspect account").selectOption("booking");await click("Disable account");await stage(6);
 await page.locator('[data-practice-cue="account-toggle:booking"]').waitFor();await click("Enable account");await click("Sessions");await click("Restore owner access · Booking desk B-03");await stage(6);
 await page.locator(".training-instruction").filter({hasText:"Re-run the checks"}).waitFor();
 await click("Open practice verification");await click("Verify practice configuration");await stage(6);
 await click("Start recovery exercise");await stage(6);
 await status("Retired loaner has no access","verified");await status("Booking desk access available","invalidated");await shot("05-recovery-exercise",".training-verification");
 await click("Open practice identity desk");await click("Accounts");await page.getByLabel("Inspect account").selectOption("booking");
 await click("Enable account");await stage(6);await click("Sessions");await click("Restore owner access · Booking desk B-03");await stage(7);
 await status("Booking desk access available","invalidated");await status("Retired loaner has no access","verified");
 await click("Revoke · Booking desk B-03");await stage(7);await page.locator(".training-instruction").filter({hasText:"Booking desk B-03 is disconnected"}).waitFor();
 await click("Restore owner access · Booking desk B-03");await stage(7);
 // Narrow layout: verify that the actual browser controls are reachable without body overflow.
 await page.setViewportSize({width:390,height:844});
 await click("Open practice verification");await stage(7);
 assert.equal(await btn("Submit practice report").isDisabled(),true);
 await btn("Verify practice configuration").focus();await page.keyboard.press("Enter");
 await status("Booking desk access available","verified");
 await shot("06-narrow-practice-verification",".training-verification");
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"narrow viewport overflows");
 await btn("Submit practice report").focus();await page.keyboard.press("Enter");await stage(8);
 await page.getByRole("heading",{name:"Practice report accepted",exact:true}).waitFor();await shot("07-practice-completion",".training-result");
 assert.equal(await saved(),null);assert.equal(await prefs(),preferencesBefore,"training changed shared guidance preferences");assert.equal((await practice()).events.filter(e=>e.type==="submit").length,1);
 await page.getByRole("heading",{name:"Skills you practiced",exact:true}).waitFor();
 await click(mounted?"Return to menu":"Return to game");await btn("New Game").waitFor();
 assert.equal(await btn("Skip tutorial").count(),0);assert.equal(await btn("Start tutorial").count(),0);
 await page.setViewportSize({width:1366,height:768});
 await click("Replay training");await stage(1);await click("Restart training");await stage(1);assert.equal((await practice()).events.length,0);
 const completeClean=async()=>{
  await stage(1);await page.getByRole("navigation",{name:"Client tickets"}).getByRole("button").click();await stage(2);
  await click("Open practice tools");await click("Inspect event G-103");await click("Inspect event G-104");await stage(3);
  await click("Inspect linked session");await stage(4);await click("Revoke · Loaner kiosk K-07");await stage(5);
  await click("Open practice verification");await click("Verify practice configuration");await stage(6);await click("Start recovery exercise");
  await click("Open practice identity desk");await click("Accounts");await page.getByLabel("Inspect account").selectOption("booking");await click("Enable account");await click("Sessions");await click("Restore owner access · Booking desk B-03");await stage(7);
  await click("Open practice verification");await click("Verify practice configuration");await click("Submit practice report");await stage(8);
 };
 if(mounted){await completeClean();assert.equal(await saved(),null);await click("Begin career");}else{await click("Skip training");await click("New Game");}
 await page.getByRole("heading",{name:"Intern dashboard",exact:true}).waitFor();
 const fresh=await saved();assert.ok(fresh);assert.equal(JSON.parse(fresh).version,5);
 await click(mounted?"Replay training":"Open beginner tutorial");await stage(1);await click("Pause training");
 assert.deepEqual(JSON.parse(await saved()).events,JSON.parse(fresh).events);
 // Complete real Northline using unchanged controls, then hire an assistant.
 await click("Open career map");await page.locator('[data-job="nd-014"]').getByRole("button",{name:"Choose assignment",exact:true}).click();
 if(process.env.BEGINNER_GUIDANCE_MOUNT==="1"){
  const help=page.locator(".beginner-ticket-guide");await help.waitFor();assert.equal(await help.count(),1,"Expected one shared ticket guide");await help.getByText("Read the client record",{exact:true}).first().waitFor();
  await shot("08-paid-client-guidance",".beginner-ticket-guide");
  await help.locator("summary").click();assert.equal(await help.getAttribute("open"),null);await help.locator("summary").click();
 }
 await app("Identity desk");if(process.env.BEGINNER_GUIDANCE_MOUNT==="1"){await page.locator(".beginner-ticket-guide").getByText("Compare the reported sign-in with authentication records, recognized devices and active sessions. Consider the account owner\'s continuing access.",{exact:true}).waitFor();await shot("09-paid-investigation-guidance",".beginner-ticket-guide");}
 await click("Accounts");await click("Reset credentials");
 await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");
 await click("Sessions");await click("Revoke · Tablet browser");
 await app("Verify & file");if(process.env.BEGINNER_GUIDANCE_MOUNT==="1")await page.locator(".beginner-ticket-guide").getByText("Run the free checks. Confirm security and the services the client needs.",{exact:true}).waitFor();await click("Verify configuration");if(process.env.BEGINNER_GUIDANCE_MOUNT==="1"){const help=page.locator(".beginner-ticket-guide");await help.getByText("Review the current results before filing. Unresolved checks may affect the outcome.",{exact:true}).waitFor();assert.equal(await help.locator("li[aria-current=step]").innerText(),"Submit the ticket");await shot("10-paid-submission-guidance",".beginner-ticket-guide");}await click("File service report");
 await page.locator(".ns-db-score").getByText("Exceptional",{exact:true}).waitFor();await click("Return to dashboard");
 // Earn the actual approved hire price through three completed assignments.
 await page.getByText("Assistants (0 hired)",{exact:true}).click();assert.ok(await btn("Hire Kit Rowan").isDisabled());await page.getByText("Assistants (0 hired)",{exact:true}).click();
 const openPaid=async id=>{await click("Open career map");await page.locator('[data-job="'+id+'"]').getByRole("button",{name:"Choose assignment",exact:true}).click();};
 const finishPaid=async()=>{await app("Verify & file");await click("Verify configuration");await click("File service report");await page.locator(".ns-db-score").getByText("Exceptional",{exact:true}).waitFor();await click("Return to dashboard");};
 await openPaid("network-021");await app("Network map");await click("Inspect Guest access point");await app("Firewall console");await page.getByLabel("Guest access port",{exact:false}).selectOption("Guest VLAN");await page.getByRole("combobox",{name:"Guest → inventory",exact:true}).selectOption("Deny");await finishPaid();
 await openPaid("personal-033");await app("Identity desk");await click("Sessions");await click("Revoke · Tablet browser");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");await app("Application grants");await page.getByLabel("Mailbox authentication",{exact:false}).selectOption("Passkey");await page.getByLabel("DocSort Demo",{exact:false}).selectOption("Revoked");await finishPaid();
 await page.getByRole("heading",{name:"Junior dashboard",exact:true}).waitFor();
 await page.getByText("Assistants (0 hired)",{exact:true}).click();await click("Hire Kit Rowan");await click("Confirm hire");
 await page.getByText("Assistants (1 hired)",{exact:true}).waitFor();
 // Enter from the active dashboard, not the already-paused main menu.
 await click("Open beginner tutorial");await stage(1);
 const withAssistant=await saved();
 assert.ok(JSON.parse(withAssistant).events.some(e=>e.type==="hire"));
 await page.clock.runFor(70000);
 assert.equal(await saved(),withAssistant,"campaign journal (including assistant work, career, ledger and plaque events) changed in practice");
 if(mounted){await completeClean();assert.equal(await saved(),withAssistant);await click("Continue career");}else await click("Pause training");
 await page.getByRole("heading",{name:"Junior dashboard",exact:true}).waitFor();
 assert.deepEqual(JSON.parse(await saved()).events.filter(e=>e.type!=="work"),JSON.parse(withAssistant).events.filter(e=>e.type!=="work"));
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log("PASS refined training: actual settings, wrong-device investigation, dynamic repair prerequisites, pre-fault and final-stage mistakes, all seven interaction-driven stages, pause/resume/reload, skip/restart/replay, keyboard, narrow viewport, practice report and zero campaign journal changes including 70 seconds with hired assistant");
 if(mounted)console.log("PASS completion navigation: Return to menu without campaign creation, explicit Begin career, and Continue career without resetting existing campaign");
}catch(error){if(page){console.error((await page.locator("body").innerText())?.slice(-5000));await page.screenshot({path:dir+"/failure.png"}).catch(()=>{});}throw error;}
finally{await browser?.close();server.kill();}
