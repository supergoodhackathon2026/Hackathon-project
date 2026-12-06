import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.NETWORK_PLAYWRIGHT_MODULE?pathToFileURL(process.env.NETWORK_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4185";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","4185","--strictPort"],{stdio:"inherit"});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(origin+"/network-preview.html")).ok)break}catch{} if(i===99)throw Error("Network fixture unavailable");await new Promise(r=>setTimeout(r,100))}
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:900}});
 const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin+"/network-preview.html");
 const inventory=page.getByRole("button",{name:"Inspect Inventory server",exact:true});
 await inventory.waitFor();await inventory.focus();await page.keyboard.press("Enter");
 assert.equal(await inventory.getAttribute("aria-pressed"),"true");
 await page.getByRole("region",{name:"Network inspector"}).getByRole("heading",{name:"Inventory server",exact:true}).waitFor();
 await page.getByRole("region",{name:"Connection inventory"}).getByRole("button",{name:/^Inventory access link/}).click();
 await page.getByRole("region",{name:"Network inspector"}).getByRole("heading",{name:"Inventory access link"}).waitFor();
 await page.getByRole("region",{name:"Network inspector"}).getByRole("button",{name:"Business switch",exact:true}).click();
 assert.equal(await page.getByRole("button",{name:"Inspect Business switch",exact:true}).getAttribute("aria-pressed"),"true");
 await page.getByRole("button",{name:"Clear selection",exact:true}).click();
 await page.getByText("Inspected devices: 2/7 · Connections: 1/6",{exact:true}).waitFor();
 await context.setOffline(true);
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.locator(".ns-topology").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 const scroll=page.locator(".ns-map-scroll");assert.ok(await scroll.evaluate(e=>e.scrollWidth>e.clientWidth));
 const guest=page.getByRole("button",{name:"Inspect Guest laptop",exact:true});await guest.focus();await page.keyboard.press("Enter");
 await page.getByRole("region",{name:"Network inspector"}).getByRole("heading",{name:"Guest laptop"}).waitFor();
 assert.deepEqual(errors,[]);
 console.log("Network topology browser verification passed: keyboard selection, connection inspection, counts, narrow scrolling and offline interaction.");
}finally{await browser?.close();server.kill()}
