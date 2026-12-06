import assert from "node:assert/strict";
import {spawn,execFileSync} from "node:child_process";
import {pathToFileURL} from "node:url";
const {chromium}=await import(pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href);
assert.equal(process.platform,"win32");
const browser=await chromium.launch({headless:true,args:["--no-proxy-server"]});
try{
 for(const [script,port] of [["dev",5173],["preview",4173]]){
  const origin="http://127.0.0.1:"+port;
  const child=spawn("cmd.exe",["/d","/c","npm.cmd run "+script+" -- --host 127.0.0.1 --port "+port+" --strictPort"],{stdio:"inherit",windowsHide:true});
  let error;child.on("error",e=>error=e);
  try{
   let ready=false;
   for(let i=0;i<120;i++){if(error)throw error;if(child.exitCode!==null)throw Error("npm.cmd "+script+" exited "+child.exitCode);try{if((await fetch(origin)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}
   assert.ok(ready,"Documented npm.cmd "+script+" startup");
   const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   assert.ok((await page.goto(origin))?.ok());
   await page.getByRole("button",{name:"New Game",exact:true}).click();
   await page.getByRole("heading",{name:"Intern dashboard",exact:true}).waitFor();
   await page.getByRole("region",{name:"Company contracts"}).locator(".contract-group").filter({has:page.getByRole("heading",{name:"After-hours access",exact:true})}).getByRole("button",{name:"Open job",exact:true}).click();
   await page.locator(".wsd-app").filter({has:page.getByText("Identity desk",{exact:true})}).click();
   await page.getByRole("button",{name:"Authentication logs",exact:true}).waitFor();
   const journal=await page.evaluate(()=>JSON.parse(localStorage.getItem("night-shift.campaign.v1")));
   assert.deepEqual([journal.version,journal.economyVersion,journal.rulesVersion,journal.mode],[5,4,2,"campaign"]);
   assert.equal(journal.events.find(e=>e.type==="acceptContract")?.jobId,"nd-014");
   assert.deepEqual(errors,[]);
   await page.close();
   console.log("PASS documented npm.cmd run "+script+" -- --host 127.0.0.1 --port "+port+" --strictPort: browser first-job access");
  }finally{if(child.pid&&child.exitCode===null){try{execFileSync("taskkill",["/PID",String(child.pid),"/T","/F"],{stdio:"ignore"});}catch(e){if(child.exitCode===null)throw e;}}}
 }
}finally{await browser.close();}
