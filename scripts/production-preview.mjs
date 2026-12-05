import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {preview} from "vite";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4173";
const server=await preview({preview:{host:"127.0.0.1",port:4173,strictPort:true}});
let browser;
try{
 assert.ok(server.httpServer.listening);
 browser=await chromium.launch({headless:true,args:["--no-proxy-server"]});
 const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:"reduce"});
 const page=await context.newPage(),errors=[],external=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("request",r=>{if(!r.url().startsWith(origin+"/")&&!r.url().startsWith("data:"))external.push(r.url());});
 page.on("response",r=>{if(r.url().startsWith(origin+"/")&&r.status()>=400)errors.push(r.status()+" "+r.url());});
 const click=name=>page.getByRole("button",{name,exact:true}).click();
 const app=title=>page.locator(".wsd-app").filter({has:page.getByText(title,{exact:true})}).click();
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("night-shift.campaign.v1")));
 assert.ok((await page.goto(origin))?.ok());
 await click("New Game");
 await page.getByRole("heading",{name:"Intern dashboard",exact:true}).waitFor();
 await click("Open job");
 await app("Verify & file");
 await context.setOffline(true);assert.equal(await page.evaluate(()=>navigator.onLine),false);
 await click("Verify configuration");
 await page.locator(".operation-verification [data-verification=verified]").first().waitFor();
 const before=await saved();assert.equal(before.version,3);assert.equal(before.economyVersion,2);
 assert.ok(before.events.some(e=>e.type==="operate"&&e.payload.tool==="verify"));
 await context.setOffline(false);
 assert.ok((await page.reload())?.ok());await click("Continue Game");
 await page.locator(".wsd-objectives [data-verification=verified]").first().waitFor();
 assert.deepEqual(await saved(),before);
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 console.log("PASS production preview on "+process.platform+"; local HTTP, offline verification after load, same-origin save and reload, no external requests or page errors");
}finally{
 await browser?.close();
 await new Promise((resolve,reject)=>server.httpServer.close(e=>e?reject(e):resolve()));
}
