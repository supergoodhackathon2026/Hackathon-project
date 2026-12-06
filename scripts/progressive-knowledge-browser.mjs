import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir,readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4189";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port","4189","--strictPort"],{stdio:"ignore"});
const dir=process.env.SCREENSHOT_DIR || "playtest-screenshots";
await mkdir(dir,{recursive:true});
let browser, page;
try{
 for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
 const errors=[],external=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith("data:"))external.push(r.url());});
 page.on("dialog",d=>d.accept());
 page.setDefaultTimeout(6000);
 const btn=name=>page.getByRole("button",{name,exact:true});
 const click=async name=>btn(name).click();
 const app=async title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const choose=async (label,value)=>{
   const control=page.getByLabel(label,{exact:true});
   await control.selectOption(value);
   await page.waitForFunction(({label,value})=>document.querySelector('select[aria-label="'+label+'"]')?.value===value &&
     !document.querySelector(".operation-controls:disabled"),{label,value});
 };
 const visible=async loc=>loc.waitFor({state:"visible"});
 const heading=name=>visible(page.getByRole("heading",{name,exact:true}).first());
 const open=async()=>click("Open job");
 const verify=async()=>{await app("Verify & file");await click("Verify configuration");};
 const assertStatus=async(title,status)=>await page.waitForFunction(({title,status})=>Array.from(document.querySelectorAll(".wsd-objectives li")).some(el=>el.textContent.includes(title)&&el.getAttribute("data-verification")===status),{title,status});
 const panelStatus=async(title,status)=>await page.waitForFunction(({title,status})=>Array.from(document.querySelectorAll(".operation-verification li")).some(el=>el.textContent.includes(title)&&el.getAttribute("data-verification")===status),{title,status});
 const file=async reward=>{await verify();await click("File service report");await visible(page.locator(".ns-db-score").getByText("Exceptional",{exact:true}));await visible(page.locator(".ns-db-score").getByText("100/100",{exact:true}));await visible(page.locator(".ns-db-finance > div:first-child").getByText("$"+reward.toLocaleString("en-US"),{exact:true}));await click("Return to dashboard");};
 const balance=async value=>visible(page.locator(".mastRight").filter({hasText:"$"+value.toLocaleString("en-US")}));
 const saved=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem("night-shift.campaign.v1")));
 const shot=async(name,selector)=>{if(selector)await page.locator(selector).first().scrollIntoViewIfNeeded();await page.screenshot({path:dir+"/"+name+".png",animations:"disabled"});};
 const startedAt=performance.now();
 await page.clock.install();await page.goto(origin);await click("New Game");await heading("Intern dashboard");await balance(1000);assert.equal((await saved()).version,3);assert.equal((await saved()).economyVersion,2);
 await page.getByText("Workstation sound",{exact:true}).click();
 const mute=page.getByRole("checkbox",{name:"Master mute"});
 assert.equal(await mute.isChecked(),true);
 await mute.uncheck();await page.getByRole("slider",{name:"Master volume",exact:true}).focus();await page.keyboard.press("ArrowRight");await mute.check();
 await page.getByText("Workstation sound",{exact:true}).click();
 // Purchase and equip a cosmetic through the wider office.
 await click("Office management");await shot("office-wide",".office-monitor");await click("Cosmetic catalogue");
 await page.locator(".office-cosmetic").filter({hasText:"Carbon black"}).getByRole("button",{name:"Buy · $550",exact:true}).click();
 await click("Return to workstation");assert.equal(await page.locator(".ws-scene").getAttribute("data-desk"),"carbon");
 await balance(450);await shot("office-seated",".ws-scene");
 await open();
 // Interactive training tested in its dedicated actual-route browser suite.
 const tutorial=page.getByRole("region",{name:"Optional beginner tutorial"});
 await visible(tutorial);
 const tutorialMounted=true;
 if(await btn("Skip tutorial").count())await click("Skip tutorial");
 const ticket=page.getByRole("region",{name:/Client Records · After-hours access/});
 await visible(ticket);
 await visible(ticket.getByRole("heading",{name:"Reported problem",exact:true}));
 await visible(ticket.getByRole("heading",{name:"Services that must remain available",exact:true}));
 await shot("client-record-northline",".edu-ticket");
 const journalBeforeDocs=(await saved()).events.filter(e=>e.type!=="work");
 await page.getByText("How to work a ticket",{exact:true}).click();
 await visible(page.getByText("Interpret relevant evidence",{exact:true}));
 assert.equal(await page.getByRole("list",{name:"Six ticket steps"}).locator("li").count(),6);
 await shot("ticket-workflow",".edu-ticket-doc");
 await page.getByText("How to work a ticket",{exact:true}).click();
 await click("Browse relevant documentation");
 const library=page.getByRole("region",{name:"Cybersecurity knowledge library"});
 await visible(library);
 assert.equal(await library.getByRole("checkbox",{name:"Relevant reading only"}).isChecked(),true);
 assert.equal(await library.locator(".edu-concept-group button").count(),5);
 await library.getByRole("combobox",{name:"Category",exact:true}).selectOption("Network security");
 assert.equal(await library.locator(".edu-concept-group button").count(),0);
 await library.getByRole("combobox",{name:"Category",exact:true}).selectOption("Identity security");
 await library.getByRole("button",{name:/Authentication.*Relevant reading/}).first().focus();
 await page.keyboard.press("Enter");await visible(library.getByText("Relevant reading — not a solution",{exact:false}));
 await shot("relevant-library",".edu-library");
 await library.getByRole("searchbox",{name:"Search concepts"}).fill("zzzz-no-match");
 await visible(library.getByText(/No matching concepts/));
 await library.getByRole("button",{name:"Clear filters",exact:true}).click();
 await page.setViewportSize({width:390,height:844});await shot("knowledge-narrow",".edu-library");
 assert.ok(await library.evaluate(e=>e.scrollWidth<=e.clientWidth+1),"library overflow");
 await page.setViewportSize({width:1366,height:768});
 await library.getByRole("button",{name:"Return to tool",exact:true}).click();
 assert.equal(await btn("Browse relevant documentation").evaluate(e=>document.activeElement===e),true);
 assert.deepEqual((await saved()).events.filter(e=>e.type!=="work"),journalBeforeDocs);
 console.log("PASS structured client record, ticket documentation, relevance, search, keyboard, narrow monitor and unchanged journal");
 await app("Identity desk");
 const logs=page.getByRole("region",{name:"Authentication log viewer"});
 await logs.getByLabel("Search records").fill("tablet");
 const beforeReference=(await saved()).events.filter(e=>e.type!=="work");
 await click("Browse relevant documentation");
 const activeLibrary=page.getByRole("region",{name:"Cybersecurity knowledge library"});
 await visible(activeLibrary);
 await activeLibrary.getByRole("button",{name:"Return to tool",exact:true}).click();
 assert.equal(await logs.getByLabel("Search records").inputValue(),"tablet");
 assert.deepEqual((await saved()).events.filter(e=>e.type!=="work"),beforeReference);
 await logs.getByLabel("Search records").fill("");
 console.log("PASS active tool search state and campaign journal preserved by documentation");

 const help=logs.locator(".identity-help");await help.locator("summary").click();
 await visible(help.getByText("Authentication and authorization",{exact:true}));
 await help.locator("summary").click();
 assert.equal(await help.getAttribute("open"),null);
 const rows=logs.locator("tbody tr");
 const eventsBeforeLogs=(await saved()).events.filter(e=>e.type==="operate").length;
 assert.equal(await rows.count(),3);
 await logs.getByLabel("Chronological order").selectOption("oldest");
 assert.deepEqual(await rows.locator("td:first-child").allTextContents(),["02:07","02:14","08:01"]);
 await logs.getByLabel("Login outcome").selectOption("denied");
 assert.equal(await rows.count(),1);
 await click("Inspect event denied");await visible(logs.getByText("No session",{exact:true}));
 assert.equal(await btn("Inspect linked session").count(),0);
 await click("Clear filters");
 await logs.getByLabel("Account filter").selectOption("owner");assert.equal(await rows.count(),2);
 await logs.getByLabel("Device filter").selectOption({label:"Tablet browser"});assert.equal(await rows.count(),1);
 await logs.getByLabel("Search records").fill("no match");assert.equal(await rows.count(),0);
 await logs.getByLabel("Search records").fill("tablet 02:14");assert.equal(await rows.count(),1);
 await btn("Inspect event remote").focus();await page.keyboard.press("Enter");
 await visible(logs.getByRole("article",{name:"Selected authentication event"}));
 await click("Inspect linked session");await visible(page.locator('[data-session-id="tablet"].identity-selected'));
 const selectedSession=page.locator('[data-session-id="tablet"].identity-selected');
 assert.equal(await selectedSession.evaluate(el=>document.activeElement===el),true);
 await click("View linked sign-in · Tablet browser");
 await visible(logs.getByRole("article",{name:"Selected authentication event"}));
 assert.equal(await logs.getByRole("article",{name:"Selected authentication event"}).evaluate(el=>document.activeElement===el),true);
 await shot("identity-event-detail",".identity-event");
 console.log("PASS linked event/session round trip and keyboard focus");
 assert.equal((await saved()).events.filter(e=>e.type==="operate").length,eventsBeforeLogs);
 console.log("PASS authentication log filters, chronology, search, event inspection and linked session; no mutations");
 for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){
   await page.setViewportSize({width,height});await page.locator(".ws-scene").scrollIntoViewIfNeeded();
   await click("Read Client Records");await app("Identity desk");
   await btn("Authentication logs").focus();await page.keyboard.press("Enter");
   await page.locator(".ws-screen").evaluate(el=>el.scrollTop=0);
   await page.screenshot({path:dir+"/identity-"+width+".png"});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"page overflow at "+width);
 }
 await page.setViewportSize({width:1366,height:768});await click("Expand computer");
 await shot("job-01-identity",".ws-scene");
 await app("Identity desk");await click("Dashboard");await click("Resume job");
 await visible(page.getByRole("heading",{name:"Identity desk",exact:true}).first());
 assert.equal(await page.locator(".wsd-app[aria-current=page]").innerText().then(t=>t.includes("Identity desk")),true);
 await page.context().setOffline(true);assert.equal(await page.evaluate(()=>navigator.onLine),false);
 // Confirm a success, work on another objective and retain the visible check.
 const managed="Verified devices retain access", rotated="Exposed credential rotated", recovery="Owner controls account recovery";
 await assertStatus(managed,"unverified");
 await verify();await assertStatus(managed,"verified");await panelStatus(managed,"verified");
 await app("Identity desk");await click("Accounts");await click("Reset credentials");
 await visible(page.locator('.identity-feedback[data-feedback="changed"]'));
 await visible(page.getByText(/Credentials rotated.*Existing sessions were not revoked/));
 await shot("identity-credential-feedback",".identity-feedback");
 await assertStatus(managed,"verified");await assertStatus(rotated,"attention");
 await app("Verify & file");await panelStatus(managed,"verified");assert.equal(await btn("File service report").count(),0);
 await verify();await assertStatus(rotated,"verified");
 // Real in-memory offline play after the initial app load; reconnect before a full reload.
 await page.context().setOffline(false);assert.equal(await page.evaluate(()=>navigator.onLine),true);
 console.log("PASS offline identity changes and free verification after application load, with preserved journal");
 // An unrelated recovery change must not reset the two confirmations.
 await app("Identity desk");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");
 await assertStatus(managed,"verified");await assertStatus(rotated,"verified");await assertStatus(recovery,"attention");
 await verify();await assertStatus(recovery,"verified");
 await click("Read Client Records");await assertStatus(rotated,"verified");
 await click("Office management");await click("Return to workstation");
 await assertStatus(managed,"verified");await assertStatus(recovery,"verified");
 await page.reload();await click("Continue Game");await assertStatus(rotated,"verified");await assertStatus(recovery,"verified");
 if(tutorialMounted){await visible(page.getByRole("region",{name:"Optional beginner tutorial"}));assert.equal(await btn("Start tutorial").count(),0);}
 await app("Identity desk");await click("Accounts");await click("Disable account");
 await visible(page.locator('.identity-feedback[data-feedback="interruption"]'));
 await shot("identity-account-interruption",".identity-feedback");
 await assertStatus(managed,"invalidated");await assertStatus(rotated,"verified");await assertStatus(recovery,"invalidated");
 await app("Verify & file");await panelStatus(managed,"invalidated");assert.equal(await btn("File service report").count(),0);
 await verify();await visible(page.getByText("Needs attention · Verified devices retain access",{exact:true}));
 console.log("PASS persistent objective confirmations across actions, applications, office, reload and actual invalidation");
 await app("Identity desk");await click("Accounts");await click("Enable account");await click("Reset credentials");
 await click("Sessions");const beforeRejected=(await saved()).events.filter(e=>e.type==="operate").length;
 await click("Restore owner access · Tablet browser");await visible(page.getByText(/No change applied: Owner confirmation/));
 await visible(page.locator('.identity-feedback[data-feedback="rejected"]'));await shot("identity-rejected-restore",".identity-feedback");
 assert.equal((await saved()).events.filter(e=>e.type==="operate").length,beforeRejected);
 await click("Recovery");await assertStatus(recovery,"attention");await click("Sessions");await click("Restore owner access · Managed laptop");
 await visible(page.locator('.identity-feedback[data-feedback="restored"]'));
 console.log("PASS confirmed action feedback: change, interruption, rejection and restored access");

 await assertStatus(managed,"attention");await verify();await assertStatus(managed,"verified");await assertStatus(rotated,"verified");await assertStatus(recovery,"verified");
 const historyBeforeRepeat=await saved();await click("Verify configuration");await visible(page.getByText("Checks still current.",{exact:true}));assert.equal((await saved()).events.filter(e=>e.type==="operate").length,historyBeforeRepeat.events.filter(e=>e.type==="operate").length);
 await app("Supervisor hints");await page.getByRole("button",{name:/^Buy hint/}).click();await visible(page.getByText(/^Hint 1 ·/));
 await click("Office management");await click("Return to workstation");await page.reload();await click("Continue Game");
 await app("Supervisor hints");await visible(page.getByText(/^Hint 1 ·/));
 await file(300);await balance(730);
 const firstFiled=await saved();
 const reviewFirst=async()=>{
   await click("Review report");await heading("Historical report review");
   const report=page.getByRole("article",{name:"Job debrief"});await visible(report);
   await visible(report.locator(".ns-db-score").getByText("Exceptional",{exact:true}));
   await visible(report.locator(".ns-db-score").getByText("100/100",{exact:true}));
   await visible(report.locator(".ns-db-finance > div:first-child").getByText("$300",{exact:true}));
   await report.getByText("Technical report and recorded actions",{exact:true}).click();
   await visible(report.getByRole("heading",{name:"Accepted journal actions"}));
   assert.deepEqual(await saved(),firstFiled,"Historical report review must not write campaign events");
   await shot("historical-report",".ns-debrief");await click("Return to dashboard");
 };
 await reviewFirst();await page.reload();await click("Continue Game");await reviewFirst();
 assert.deepEqual(await saved(),firstFiled);console.log("PASS mounted historical debrief and reload without a second settlement");
 await page.getByText("Assistants (0 hired)",{exact:true}).click();await visible(page.getByText("$500 once · 65s per beginner assignment",{exact:true}));await click("Hire Kit Rowan");await click("Confirm hire");await balance(230);
 console.log("PASS 1 Northline: loss/recovery of legitimate access, hint, reload, office and payout");
 await open();await app("Network map");await shot("job-02-network",".ws-scene");await click("Inspect Guest access point");
 await app("Firewall console");await choose("Guest access port","Guest VLAN");await choose("Guest → inventory","Deny");
 await choose("Staff → inventory","Deny");await verify();await visible(page.getByText("Needs attention · Staff inventory probe delivered",{exact:true}));
 await app("Firewall console");await choose("Staff → inventory","Allow");await assertStatus("Guest inventory probe blocked","verified");await assertStatus("Staff inventory probe delivered","attention");await file(420);await heading("Junior dashboard");await balance(650);
 await click("Office management");await click("Plaque collection");await click("Place on wall");await click("Return to workstation");
 assert.ok(await page.locator(".ws-plaque").count()>0);console.log("PASS 2 network: corrected firewall, Junior promotion, placed plaque");
 // Use the premium quote when eligible; verify the accepted terms on the result.
 const premium=page.locator(".contract-offer").filter({has:page.getByRole("button",{name:"Accept offer",exact:true,disabled:false})}).first();
 assert.equal(await premium.locator(".contract-terms dd").last().innerText(),"$620");
 await premium.getByRole("button",{name:"Accept offer",exact:true}).click();
 await app("Identity desk");await shot("job-03-personal",".ws-scene");await click("Sessions");await click("Revoke · Tablet browser");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");
 await verify();await assertStatus("Approved calendar sync works","verified");
 await app("Application grants");
 const grantPanel=page.getByRole("region",{name:"Account authentication and application access"});
 if(tutorialMounted){
   await visible(grantPanel.getByRole("heading",{name:"Connected applications",exact:true}));
   await visible(grantPanel.getByText("Mail data · contacts",{exact:true}));
 }
 await choose("Mailbox authentication","Passkey");await choose("DocSort Demo","Revoked");
 await visible(page.locator('.identity-feedback[data-feedback="interruption"]'));
 await visible(grantPanel.getByText(/application no longer has access/i));
 await app("Identity desk");await click("Security settings");
 await visible(page.getByText("See Application grants",{exact:true}));
 await app("Application grants");
 console.log("PASS permission receipt and no stale mailbox authentication display");
 await assertStatus("Approved calendar sync works","verified");
 if(tutorialMounted)await visible(grantPanel.getByText("No current application access",{exact:true}));
 await choose("Calendar Desk","Full mailbox");await assertStatus("Approved calendar sync works","invalidated");
 await visible(page.locator('.identity-feedback[data-feedback="changed"]'));
 await shot("identity-grant-scope-change",".identity-feedback");
 await choose("Calendar Desk","Calendar read");await assertStatus("Approved calendar sync works","invalidated");
 await verify();await assertStatus("Approved calendar sync works","verified");
 await assertStatus("Mailbox requires strong authentication","verified");
 await assertStatus("Retired app has no grant","verified");
 await page.reload();await click("Continue Game");await assertStatus("Approved calendar sync works","verified");
 await app("Application grants");assert.equal(await page.getByLabel("Mailbox authentication",{exact:true}).inputValue(),"Passkey");
 assert.equal(await page.getByLabel("DocSort Demo",{exact:true}).inputValue(),"Revoked");
 if(tutorialMounted)await page.screenshot({path:dir+"/personal-access-settings.png"});
 await page.clock.runFor(66000);await file(620);
 console.log("PASS personal access scope changes, invalidation/recheck, reload and original settlement");
 await page.getByText(/^Financial transactions \(/).click();await visible(page.locator(".entry").filter({hasText:"Kit Rowan · After-hours access"}).filter({hasText:"$33"}).first());console.log("PASS 3 personal: competing contract, corrected grants and concurrent employee time");
 const archive=async (f,ids)=>{
   const data=JSON.parse(await readFile(new URL("../src/"+f,import.meta.url),"utf8"));
   await app("Evidence vault");
   await page.getByLabel("Search records").fill("no-such-evidence");await visible(page.getByText("No matching records. Clear filters or choose another view.",{exact:true}));await click("Clear filters");
   for(const id of ids){const title=data.records.find(r=>r.id===id).title;await page.locator(".ir-records button").filter({hasText:title}).click();await click("Collect evidence");await click("Preserve snapshot");}
   await app("Response console");
   const chronology=".ir-chronology > li",order=()=>page.locator(chronology).evaluateAll(rows=>rows.map(row=>row.getAttribute("data-record-id")));
   const waitOrder=expected=>page.waitForFunction(expected=>JSON.stringify(Array.from(document.querySelectorAll(".ir-chronology > li")).map(row=>row.getAttribute("data-record-id")))===JSON.stringify(expected),expected);
   const reversed=[...ids].reverse(),appended=[];
   for(const id of reversed){await click("Append "+id);appended.push(id);await waitOrder([...appended]);}
   assert.deepEqual(await order(),reversed);
   await verify();await assertStatus("Chronology matches the linked incident","attention");await app("Response console");
   const before=(await saved()).events.length;
   for(let target=0;target<ids.length;target++){
     let rows=await order(),index=rows.indexOf(ids[target]);assert.ok(index>=target);
     while(index>target){
       const next=[...rows];[next[index-1],next[index]]=[next[index],next[index-1]];
       const move=btn("Move "+ids[target]+" earlier");
       await move.focus();await page.keyboard.press("Enter");
       await waitOrder(next);await visible(page.getByText("Timeline reordered. Run current verification before filing.",{exact:true}));
       rows=next;index--;
     }
   }
   assert.deepEqual(await order(),ids);
   const actions=(await saved()).events.slice(before).filter(e=>e.type==="operate");
   assert.ok(actions.length>=2&&actions.every(e=>e.payload.tool==="timeline"));
   for(let i=1;i<actions.length;i++)assert.equal(actions[i].revision,actions[i-1].revision+1);
   await verify();await assertStatus("Chronology matches the linked incident","verified");
   await page.reload();await click("Continue Game");await assertStatus("Chronology matches the linked incident","verified");await app("Response console");await waitOrder(ids);assert.deepEqual(await order(),ids);
   console.log("PASS "+f+" reversed chronology, sequential accepted revisions, verification and reload");
   await shot("timeline-"+f.replace(".json",""),".ws-scene");
 };
 await open();await app("Evidence vault");await shot("job-04-breach",".ws-scene");await archive("breach-case.json",["I3","D2"]);await page.getByRole("region",{name:"Incident containment"}).locator(".ir-records button").filter({hasText:"Remote export workstation"}).click();await choose("Remote export workstation","Isolated");await page.getByRole("region",{name:"Incident containment"}).locator(".ir-records button").filter({hasText:"Session HV-29"}).click();await choose("Session HV-29","Revoked");await page.getByRole("region",{name:"Incident containment"}).locator(".ir-records button").filter({hasText:"Routing service"}).click();await choose("Routing service","Isolated");await verify();await visible(page.getByRole("region",{name:"Incident summary"}));await visible(page.getByText(/Needs attention ·/).first());await app("Response console");await page.getByRole("region",{name:"Incident containment"}).locator(".ir-records button").filter({hasText:"Routing service"}).click();await choose("Routing service","Connected");await file(800);console.log("PASS 4 breach: preserved records, chronological reconstruction and containment");
 await open();await shot("job-05-patching",".ws-scene");await click("Inspect device");await click("Deploy 2.2");await click("Verify security");await click("Inventory server — Pending");await click("Inspect device");await click("Deploy 4.1");await click("Verify security");await click("Manager laptop — Pending");await click("Inspect device");await click("Verify security");await click("Submit job");await visible(page.locator(".ns-db-score").getByText("Exceptional",{exact:true}));await visible(page.locator(".ns-db-score").getByText("100/100",{exact:true}));await visible(page.locator(".ns-db-finance > div:first-child").getByText("$950",{exact:true}));await click("Return to dashboard");await heading("Senior Analyst dashboard");console.log("PASS 5 patching and Senior Analyst promotion");
 await open();await app("Network map");await shot("job-06-campus",".ws-scene");await click("Inspect Lab administration console");await archive("university-case.json",["U03","U06","U08"]);await choose("Lab administration console","Isolated");await page.getByRole("region",{name:"Incident containment"}).locator(".ir-records button").filter({hasText:"Session C-77"}).click();await choose("Session C-77","Revoked");await choose("Research share → external transfer","Deny");await choose("Exam platform service","Running");await file(1250);console.log("PASS 6 campus: isolation, research policy, restored exams");
 await open();await app("Process manager");await shot("job-07-automation",".ws-scene");await page.locator(".ns-system-processes button").filter({hasText:"Outbound worker"}).click();await click("Suspend process");
 await app("Policy console");await click("Revoke external-send");await click("Human review");await click("Quarantine pending items");
 await verify();await assertStatus("External delivery permission removed","verified");await assertStatus("Human approval required","verified");
 await app("Policy console");await click("Restore external-send");await assertStatus("External delivery permission removed","invalidated");await assertStatus("Human approval required","verified");
 await click("Revoke external-send");await shot("job-07-policy",".ws-scene");await file(1600);
 await heading("Campaign complete");await visible(page.getByText("Senior Analyst completion",{exact:true}).first());
 const history=await saved();assert.ok(history.events.some(e=>e.type==="work"&&e.to>=65));assert.equal(history.events.filter(e=>e.type==="submit").length,6);
 await shot("victory",".campaign-victory");
 const completedJournal=await saved();await page.reload();await click("Continue Game");await heading("Campaign complete");// A resumed assistant may add legitimate work ticks; compare all non-clock events and retain the existing completion ledger boundaries.
 assert.deepEqual((await saved()).events.filter(e=>e.type!=="work"),completedJournal.events.filter(e=>e.type!=="work"));await shot("victory-reloaded",".campaign-victory");
 console.log("MEASURED scripted campaign wall seconds: "+((performance.now()-startedAt)/1000).toFixed(2)+" (automated, not human play duration)");console.log("PASS 7 automation, required policies, victory and assistant work");
 await click("Return to office");await click("Plaque collection");
 for(const title of ["Intern completion","Junior completion","Senior Analyst completion"])await visible(page.getByText(title,{exact:true}).first());
 // Separate fresh campaign through the actual restart path.
 await click("Restart");await click("Restart campaign");await heading("Intern dashboard");await open();
 for(let i=0;i<12;i++){await verify();await click("File service report");if(i<11){await visible(page.locator(".ns-db-score").getByText("Failed",{exact:true}));await click("Retry job");}}
 await heading("Bankruptcy");await shot("bankruptcy");await page.reload();await heading("Bankruptcy");await click("Restart campaign");await click("Restart campaign");await heading("Intern dashboard");
 assert.equal((await saved()).events.length,0);
 // Active historical operations journal: use the original v2 envelope and historical prices.
 const historical={version:2,id:"historical-active-ops",experience:"operations-v1",legacyWorkThrough:0,events:[{type:"start",jobId:"nd-014",experience:"operations-v1"},{type:"operate",jobId:"nd-014",attempt:1,revision:0,moduleId:"operations",schemaVersion:1,payload:{tool:"verify"}},{type:"hint",jobId:"nd-014",index:0,revision:1}]};
 await page.evaluate(value=>localStorage.setItem("night-shift.campaign.v1",JSON.stringify(value)),historical);
 await page.reload();await click("Continue Game");await balance(975);await assertStatus("Verified devices retain access","verified");
 await app("Supervisor hints");await visible(page.getByText(/^Hint 1 ·/));await visible(btn("Buy hint · $40"));await app("Verify & file");await visible(page.getByText("Filing now deducts $120.",{exact:false}));assert.deepEqual(await saved(),historical);
 console.log("PASS active historical operations-v1 save, original hint prices and verified failure preview");assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log("PASS bankruptcy, terminal reload and restart; no external runtime requests or page errors");
 const v4={version:4,rulesVersion:2,economyVersion:3,id:"knowledge-v4",experience:"operations-v1",legacyWorkThrough:0,events:[{type:"start",jobId:"nd-014",experience:"operations-v1"}]};
 await page.evaluate(value=>localStorage.setItem("night-shift.campaign.v1",JSON.stringify(value)),v4);
 await page.reload();await click("Continue Game");await click("Browse relevant documentation");
 const progressive=page.getByRole("region",{name:"Cybersecurity knowledge library"});
 await visible(progressive.getByText("25 of 44 concepts unlocked",{exact:false}));
 await progressive.getByRole("checkbox",{name:"Relevant reading only"}).uncheck();
 await progressive.getByRole("searchbox",{name:"Search concepts"}).fill("approval gates");
 await visible(progressive.getByText(/No matching concepts/));
 await progressive.getByText("Locked material (19)",{exact:true}).click();
 await visible(progressive.getByText("Approval gates · Locked",{exact:true}));
 await shot("knowledge-v4-locked",".edu-library");
 await progressive.getByRole("button",{name:"Return to tool",exact:true}).click();
 assert.deepEqual(await saved(),v4);
 console.log("PASS real v4 active assignment, authoritative level gating, locked search and journal unchanged");
 // Canonical rules-v2 replay fixtures use the same accepted transitions as src/puzzle/integration.test.ts.
 // No legacy contract/hint/work events or guessed revisions.
 const events=[];let attempt=0,jobId="",revision=0,step=0;
 const begin=id=>{jobId=id;attempt++;revision=0;step=0;events.push({type:"start",jobId,experience:"operations-v1"})};
 const op=payload=>events.push({type:"operate",jobId,attempt,revision:revision++,moduleId:"operations",schemaVersion:1,payload});
 const setting=(key,value)=>op({tool:"settings",key,value});
 const submit=()=>{op({tool:"verify"});events.push({type:"submit",jobId,attempt,revision});};
 const identity=personal=>{op({tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});op({tool:"Identity desk",action:{type:"revokeSession",sessionId:"tablet"}});if(personal){setting("mfa","Passkey");setting("grant","Revoked")}submit()};
 const preserve=ids=>{for(const id of ids){op({tool:"Evidence vault",action:{type:"collect",id}});op({tool:"Evidence vault",action:{type:"preserve",id}});op({tool:"timeline",record:id,add:true})}};
 const patch=action=>events.push({type:"simulation",jobId,attempt,step:step++,action});
 async function inspectRank(name,count){
   const journal={...v4,id:"knowledge-v4-"+name,events:structuredClone(events)};
   await page.evaluate(value=>localStorage.setItem("night-shift.campaign.v1",JSON.stringify(value)),journal);
   await page.reload();await click("Continue Game");await click("Browse relevant documentation");
   const rankLibrary=page.getByRole("region",{name:"Cybersecurity knowledge library"});
   await visible(rankLibrary.getByText(count+" of 44 concepts unlocked",{exact:false}));
   await rankLibrary.getByRole("checkbox",{name:"Relevant reading only"}).uncheck();
   await rankLibrary.getByRole("searchbox",{name:"Search concepts"}).fill("authentication");
   await visible(rankLibrary.getByRole("button",{name:/^Authentication/}).first());
   await rankLibrary.getByRole("button",{name:"Clear filters",exact:true}).click();
   await shot("knowledge-v4-"+name,".edu-library");
   await rankLibrary.getByRole("button",{name:"Return to tool",exact:true}).click();
   assert.deepEqual(await saved(),journal);
 }
 begin("nd-014");identity(false);
 begin("network-021");op({tool:"Network map",action:{type:"inspect-device",id:"guest-ap"}});setting("vlan","Guest VLAN");setting("guest","Deny");submit();
 begin("personal-033");await inspectRank("junior",39);identity(true);
 begin("breach-047");preserve(["I3","D2"]);setting("endpoint","Isolated");setting("session","Revoked");submit();
 begin("patching-052");for(const device of ["desk","server","office"]){patch({type:"inspect",device});if(device!=="office")patch({type:"patch",device,patch:"stable"});patch({type:"verify",device});}patch({type:"submit"});
 begin("university-061");await inspectRank("senior",44);
 console.log("PASS rules-v2 Junior and Senior replay, earlier knowledge retained and journal unchanged");

 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
}catch(error){console.error((await page?.locator("body").innerText())?.slice(-3400));throw error;}finally{await browser?.close();server.kill();}
