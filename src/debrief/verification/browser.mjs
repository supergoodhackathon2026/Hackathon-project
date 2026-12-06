import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4195",dir="rd4-debrief-screenshots";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","4195","--strictPort"],{stdio:"inherit"});
let browser;
try{
 await mkdir(dir,{recursive:true});
 let ready=false;
 for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
 assert.ok(ready,"Fixture server unavailable");
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin+"/src/debrief/verification/index.html");
 const choose=page.getByLabel("Filed report"),report=page.getByRole("article",{name:"Job debrief"});
 await report.waitFor();
 const ids=await choose.locator("option").evaluateAll(options=>options.map(o=>o.value));
 const actual=[];
 const saved=await page.evaluate(()=>sessionStorage.getItem("rd4-debrief-test-journals"));
 const ledger=await page.getByLabel("Fixture ledger").textContent();
 assert.ok(saved&&ledger);
 for(const id of ids){
  await choose.selectOption(id);
  const before=await page.getByLabel("Fixture result").innerText(),result=JSON.parse(before);
  assert.ok((await report.innerText()).includes(result.tier));
  await report.getByRole("heading",{name:"Improve next time"}).waitFor();
  assert.equal(await page.getByLabel("Fixture ledger").textContent(),ledger);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem("rd4-debrief-test-journals")),saved);
  await report.locator("summary").focus();await page.keyboard.press("Enter");
  assert.ok(await report.locator("details").evaluate(el=>el.open));
  assert.equal(await page.getByLabel("Fixture result").innerText(),before);
  await page.keyboard.press("Enter");
  assert.ok(!(await report.locator("details").evaluate(el=>el.open)));
  if(id==="failed-nd-014")await report.getByText("Unresolved at submission",{exact:true}).first().waitFor();
  if(id==="nd-014")await report.getByText("Recovered before submission",{exact:true}).first().waitFor();
  if(id==="historical-partial")assert.equal(result.tier,"Partial");
  if(id==="missing-history")await report.getByText(/Detailed action history unavailable/).waitFor();
  await report.screenshot({path:dir+"/"+id+".png"});
  actual.push({id,score:result.score,tier:result.tier,settlement:result.delta});
 }
 await choose.selectOption("breach-047");
 const before=await page.getByLabel("Fixture result").innerText();
 await page.reload();await choose.selectOption("breach-047");
 assert.equal(await page.getByLabel("Fixture result").innerText(),before);
 assert.equal(await page.getByLabel("Fixture ledger").textContent(),ledger);
 assert.equal(await page.evaluate(()=>sessionStorage.getItem("rd4-debrief-test-journals")),saved);
 await page.setViewportSize({width:390,height:844});
 const geometry=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll("body *")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.tagName+"."+e.className).slice(0,15)}));
 assert.ok(geometry.scroll<=geometry.width+1,"Mobile horizontal overflow: "+JSON.stringify(geometry));
 await report.screenshot({path:dir+"/mobile-breach.png"});
 assert.equal(await page.getByLabel("Fixture result").innerText(),before);
 assert.deepEqual(errors,[]);
 console.log("ACTUAL REPORTS "+JSON.stringify(actual));
 console.log("PASS read-only report selection, keyboard details, reload and mobile capture");
}finally{await browser?.close();server.kill();}
