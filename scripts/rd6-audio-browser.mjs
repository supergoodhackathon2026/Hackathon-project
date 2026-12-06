import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4196",dir="audio-evidence";
await mkdir(dir,{recursive:true});
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port","4196","--strictPort"],{stdio:"ignore"});
let browser,page;
try{
 for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true});
 page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
 const errors=[],external=[],evidence=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith("data:"))external.push(r.url());});page.on("dialog",d=>d.accept());
 // Observe native Web Audio scheduling; do not replace the AudioContext or synthesize test-only game state.
 await page.addInitScript(()=>{
  window.__rd6Audio=[];
  const create=AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator=function(...args){
   const oscillator=create.apply(this,args),start=oscillator.start;
   oscillator.start=function(...params){window.__rd6Audio.push({frequency:oscillator.frequency.value,time:params[0]??0,contextState:oscillator.context.state});return start.apply(this,params);};
   return oscillator;
  };
 });
 const btn=name=>page.getByRole("button",{name,exact:true}),click=name=>btn(name).click();
 const app=title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const heading=name=>page.getByRole("heading",{name,exact:true}).first().waitFor();
 const sounds=()=>page.evaluate(()=>window.__rd6Audio);
 const prefs=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("night-shift.preferences.v1")));
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("night-shift.campaign.v1")));
 const hasSequence=async(before,frequencies,label)=>{
  await page.waitForFunction(({before,frequencies})=>{const list=window.__rd6Audio.slice(before);return list.some((_,i)=>frequencies.every((f,j)=>Math.abs((list[i+j]?.frequency??0)-f)<.03&&list[i+j]?.contextState==="running"));},{before,frequencies});
  evidence.push({label,events:(await sounds()).slice(before)});
 };
 const soundPanel=()=>page.getByText("Workstation sound",{exact:true}).click();
 const mute=page.getByRole("checkbox",{name:"Master mute"});
 await page.goto(origin);assert.deepEqual(await sounds(),[]);await click("New Game");await heading("Intern dashboard");
 assert.deepEqual(await sounds(),[]);await soundPanel();assert.equal(await mute.isChecked(),true);
 await mute.uncheck();await hasSequence(0,[620],"explicit unmute preview");await soundPanel();
 await click("Office management");await click("Cosmetic catalogue");let before=(await sounds()).length;
 await page.locator(".office-cosmetic").filter({hasText:"Carbon black"}).getByRole("button",{name:"Buy · $550",exact:true}).click();
 await hasSequence(before,[659.25,880,1046.5],"actual purchased cosmetic achievement");
 await page.locator(".nsr-notice:visible").waitFor();await click("Return to workstation");
 await soundPanel();await mute.check();assert.equal((await prefs()).audio.muted,true);await soundPanel();
 before=(await sounds()).length;await click("Open job");await app("Identity desk");await app("Verify & file");await click("Verify configuration");
 await page.locator(".operation-verification [data-verification=verified]").first().waitFor();assert.equal((await sounds()).length,before);
 evidence.push({label:"muted selection and verification",newOscillators:0});
 await soundPanel();await mute.uncheck();await soundPanel();
 // Allow the deliberately short selection cue and its throttle window to end.
 await page.waitForTimeout(300);before=(await sounds()).length;await app("Identity desk");await hasSequence(before,[620],"application selection");
 await click("Accounts");await click("Reset credentials");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");await click("Sessions");await click("Revoke · Tablet browser");
 await app("Verify & file");before=(await sounds()).length;await click("Verify configuration");
 await page.getByRole("button",{name:"File service report",exact:true}).waitFor();await hasSequence(before,[523.25,783.99],"successful authoritative verification");
 before=(await sounds()).length;await click("File service report");await page.locator(".ns-db-score").getByText("Exceptional",{exact:true}).waitFor();await hasSequence(before,[392,523.25,659.25],"actual assignment completion takes priority");
 await click("Return to dashboard");const journal=await saved();
 // Completed campaign reload is quiet; preferences persist, and another gesture is required to unlock the new context.
 await page.reload();assert.deepEqual(await sounds(),[]);await click("Continue Game");await heading("Intern dashboard");assert.deepEqual(await sounds(),[]);assert.equal(await page.locator(".nsr-notice:visible").count(),0);assert.equal((await prefs()).audio.muted,false);assert.deepEqual(await saved(),journal);
 await soundPanel();const slider=page.getByRole("slider",{name:"Sound-effect volume",exact:true});await slider.focus();await page.keyboard.press("Home");assert.equal((await prefs()).audio.effectVolume,0);
 await soundPanel();before=(await sounds()).length;await click("Open job");await app("Network map");await app("Firewall console");assert.equal((await sounds()).length,before);
 evidence.push({label:"zero effect volume",newOscillators:0});
 await page.screenshot({path:dir+"/muted-effects.png"});assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 await writeFile(dir+"/audio-events.json",JSON.stringify({evidence,errors,external},null,2));
 console.log("PASS native Web Audio scheduling on user gesture, actual selection/verification/completion/achievement, mute, zero effects, quiet reload and persisted audio preferences");
}finally{await browser?.close();server.kill();}
