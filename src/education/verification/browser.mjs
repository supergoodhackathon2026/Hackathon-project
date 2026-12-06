import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4194";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","4194","--strictPort"],{stdio:"ignore"});
const dir=process.env.SCREENSHOT_DIR||"knowledge-evidence";await mkdir(dir,{recursive:true});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin+"/src/education/verification/index.html");
 const select=page.getByLabel("Assignment",{exact:true});const ids=await select.locator("option").allTextContents();assert.equal(ids.length,13);
 for(const id of ids){
  await select.selectOption(id);
  const record=page.getByRole("region",{name:"Client record",exact:true});
  for(const title of ["Reported problem","Client background","Known circumstances","Relevant observations","Business requirements","Services that must remain available","General assignment goal"])await record.getByRole("heading",{name:title,exact:true}).waitFor();
  assert.ok(await record.evaluate(e=>e.scrollWidth<=e.clientWidth+1),id+" record overflow");
  const tool=page.getByLabel("Tool",{exact:true});await tool.selectOption({index:1});
  await page.getByText("Documentation for this tool",{exact:true}).click();
  await page.getByLabel("Active tool filter").fill("keep "+id);
  await page.getByRole("button",{name:"Browse relevant documentation",exact:true}).click();
  const library=page.getByRole("region",{name:"Cybersecurity knowledge library"});
  assert.equal(await library.getByRole("checkbox",{name:"Relevant reading only"}).isChecked(),true);
  const buttons=library.locator(".edu-concept-group button");assert.ok([4,5].includes(await buttons.count()),id+" star count");
  await buttons.first().focus();await page.keyboard.press("Enter");
  await library.getByText("Relevant reading — not a solution",{exact:false}).waitFor();
  assert.ok(await library.evaluate(e=>e.scrollWidth<=e.clientWidth+1),id+" library overflow");
  if(id.startsWith("side-"))await page.screenshot({path:dir+"/"+id+"-record-reference.png",fullPage:true,animations:"disabled"});
  await library.getByRole("button",{name:"Return to tool",exact:true}).click();
  assert.equal(await page.getByLabel("Active tool filter").inputValue(),"keep "+id);
  console.log("PASS controlled record and reference: "+id);
 }
 await select.selectOption("nd-014");
 await page.getByRole("button",{name:"Browse relevant documentation",exact:true}).click();
 const library=page.getByRole("region",{name:"Cybersecurity knowledge library"});
 await library.getByRole("checkbox",{name:"Relevant reading only"}).uncheck();
 await library.getByText("25 of 44 concepts unlocked",{exact:false}).waitFor();
 const storageBefore=await page.evaluate(()=>JSON.stringify(localStorage));
 await page.getByLabel("Verification mode").selectOption("developer");
 await library.getByText("44 of 44 concepts unlocked",{exact:false}).waitFor();
 await library.getByText("Developer Mode · all knowledge available",{exact:false}).waitFor();
 await library.getByRole("searchbox",{name:"Search concepts"}).fill("approval gates");
 await library.getByRole("button",{name:/Approval gates/}).first().click();
 await library.getByRole("heading",{name:"Approval gates",exact:true}).waitFor();
 await page.screenshot({path:dir+"/developer-knowledge.png",fullPage:true,animations:"disabled"});
 await page.getByLabel("Verification mode").selectOption("campaign");
 await library.getByText("25 of 44 concepts unlocked",{exact:false}).waitFor();
 await library.getByText("No matching concepts.",{exact:false}).waitFor();
 assert.equal(await library.getByRole("heading",{name:"Approval gates",exact:true}).count(),0);
 assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),storageBefore);
 console.log("PASS controlled mode projection: Developer Mode all-access, return to normal relocks advanced content, no persisted unlocks");
 assert.deepEqual(errors,[]);
 console.log("PASS 13 actual client record/reference components at narrow viewport (isolated fixture, not integrated side gameplay)");
}finally{await browser?.close();server.kill()}
