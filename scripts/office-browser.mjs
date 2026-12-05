import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
const { chromium } = await import(process.env.OFFICE_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href : "playwright");
import { readFile } from "node:fs/promises";

const origin = "http://127.0.0.1:4173";
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port","4173","--strictPort"], {stdio:"inherit"});
let browser;
try {
  for (let i=0; i<100; i++) {
    try { if ((await fetch(origin)).ok) break; } catch {}
    if(i===99) throw Error("Preview did not start");
    await new Promise(r=>setTimeout(r,100));
  }
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1200,height:900}});
  const page=await context.newPage();
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const button=(name)=>page.getByRole("button",{name,exact:true});
  const click=async name=>button(name).click();
  const visible=async locator=>locator.waitFor({state:"visible"});
  const expectBalance=async expected=>visible(page.locator(".mastRight").filter({hasText:expected}));
  const equipped=async name=>visible(page.locator(".office-equipped-row").filter({hasText:name}));
  const stored=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem("night-shift.campaign.v1")));
  const waitSaved=async (type,id)=>page.waitForFunction(({type,id})=>{
    const raw=localStorage.getItem("night-shift.campaign.v1");
    return raw&&JSON.parse(raw).events.some(a=>a.type===type&&[a.cosmeticId,a.plaqueId,a.jobId].includes(id));
  },{type,id});
  async function solve(data) {
    for(const id of data.citations){
      await page.locator(".record").filter({has:page.locator("code").filter({hasText:new RegExp("^"+id+"$")})}).click();
      await click("Pin to report");
    }
    await click("Report");
    for(const q of data.questions) await page.getByLabel(q.label,{exact:true}).selectOption(q.answer);
    await click("Submit report");
    await visible(page.getByRole("heading",{name:"Exceptional",exact:true}));
    await click("Return to dashboard");
  }
  const northline=JSON.parse(await readFile(new URL("../src/access-case.json",import.meta.url),"utf8"));
  const network=JSON.parse(await readFile(new URL("../src/network-case.json",import.meta.url),"utf8"));
  await page.goto(origin);
  await click("New Game");
  await expectBalance("$1,000");
  await click("Office");
  await visible(page.getByRole("heading",{name:"Office studio"}));
  await equipped("Warm oak");
  await click("Cosmetic catalogue");
  await page.locator(".office-cosmetic").filter({hasText:"Carbon black"}).getByRole("button",{name:"Buy · $120",exact:true}).click();
  await waitSaved("buyCosmetic","desk-carbon");
  await expectBalance("$880");
  await click("My office");
  await equipped("Carbon black");
  assert.equal(await page.locator(".office-desk").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(48, 59, 66)");
  await click("Dashboard");
  await click("Open job");
  await page.locator(".record").filter({has:page.locator("code").filter({hasText:/^A3$/})}).click();
  await click("Pin to report");
  await click("Report");
  await page.getByLabel(northline.questions[0].label,{exact:true}).selectOption(northline.questions[0].answer);
  await click("Office");
  await click("Cosmetic catalogue");
  await page.locator(".office-cosmetic").filter({hasText:"Warm oak"}).getByRole("button",{name:"Equip",exact:true}).click();
  await waitSaved("equipCosmetic","desk-oak");
  await expectBalance("$880");
  await click("Resume investigation");
  await click("Report");
  assert.equal(await page.getByLabel(northline.questions[0].label,{exact:true}).inputValue(),northline.questions[0].answer);
  await visible(page.getByText("Evidence (1/2)",{exact:false}));
  await click("Evidence");
  await page.locator(".record").filter({has:page.locator("code").filter({hasText:/^A3$/})}).click();
  await click("Unpin record");
  await solve(northline);
  await expectBalance("$1,280");
  await click("Open job");
  await solve(network);
  await expectBalance("$1,830");
  await click("Office");
  await click("Plaque collection");
  await visible(page.getByText("Intern completion",{exact:true}));
  await click("Place on wall");
  const plaque=page.getByRole("button",{name:"Intern completion plaque, drag or use arrow keys to move"});
  await visible(plaque);
  const box=await plaque.boundingBox();
  const wall=await page.locator(".office-wall").boundingBox();
  assert.ok(box&&wall);
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(wall.x+wall.width*0.8,wall.y+wall.height*0.65,{steps:10});
  await page.mouse.up();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("night-shift.campaign.v1")).events.filter(a=>a.type==="placePlaque").length===2);
  const last=(await stored()).events.filter(a=>a.type==="placePlaque").at(-1);
  assert.ok(last.x>8&&last.y>12&&last.x<=86&&last.y<=82);
  const beforeReload=await plaque.evaluate(el=>[el.style.left,el.style.top]);
  await page.reload();
  await click("Continue Game");
  await click("Office");
  await equipped("Warm oak");
  await visible(plaque);
  assert.deepEqual(await plaque.evaluate(el=>[el.style.left,el.style.top]),beforeReload);
  await plaque.click();
  await click("Remove from wall");
  await waitSaved("removePlaque","career-intern");
  await click("Plaque collection");
  await visible(page.getByText("IN COLLECTION",{exact:true}));
  await click("Place on wall");
  await visible(plaque);
  assert.deepEqual(await plaque.evaluate(el=>[el.style.left,el.style.top]),beforeReload);
  await page.setViewportSize({width:390,height:844});
  const mobilePlaque=await plaque.boundingBox(),mobileWall=await page.locator(".office-wall").boundingBox();
  assert.ok(mobilePlaque.x>=mobileWall.x-1&&mobilePlaque.y>=mobileWall.y-1&&mobilePlaque.x+mobilePlaque.width<=mobileWall.x+mobileWall.width+1&&mobilePlaque.y+mobilePlaque.height<=mobileWall.y+mobileWall.height+1);
  await click("Dashboard");
  await expectBalance("$1,830");
  const events=(await stored()).events;
  assert.equal(events.filter(a=>a.type==="buyCosmetic").length,1);
  assert.deepEqual(errors,[]);
  console.log("Office browser verification passed: navigation, purchase, free equip, report preservation, career plaque, drag, reload, removal, re-placement and mobile wall bounds.");
} finally {
  await browser?.close();
  server.kill();
}
