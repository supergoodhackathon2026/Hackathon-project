import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
export function evidenceFlowAudit({page,app,button,click,state,saved,progress,dir,phase}){
 const observations=[],seen=new Set();
 const vault=()=>page.getByRole("region",{name:"Evidence workstation"});
 const detail=()=>vault().getByRole("article",{name:"Record details"});
 const rows=()=>vault().getByRole("group",{name:"Matching evidence"});
 const query=()=>vault().getByLabel("Search records");
 const wait=async(fn,label)=>{for(let i=0;i<150;i++){if(await fn())return;await page.waitForTimeout(30);}throw Error("Accepted state not observed: "+label)};
 const noCharge=async(before,label)=>{const after=await state();assert.equal(after.balance,before.balance,label+" balance");assert.deepEqual(after.ledger,before.ledger,label+" ledger");};
 const readonly=async(before,label)=>assert.deepEqual(progress(await saved()),progress(before),label);
 const metrics=async(label)=>{
  const data=await page.evaluate(()=>{
   const box=el=>{if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom}};
   const info=el=>el?{...box(el),scrollTop:el.scrollTop,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth}:null;
   const root=document.querySelector(".ir-vault"),timeline=document.querySelector(".ir-timeline");
   const buttons=[...document.querySelectorAll(".ir-vault button,.ir-timeline button")];
   const find=name=>buttons.find(b=>b.textContent.trim()===name);
   return {viewport:[innerWidth,innerHeight],pageY:scrollY,workspace:info(document.querySelector(".wsd-workspace")),vault:info(root),list:info(root?.querySelector(".ir-records")),detail:info(root?.querySelector(".ir-detail")),body:info(root?.querySelector(".ir-inspector-body")),selected:box(root?.querySelector(".ir-records [aria-pressed=true]")),collect:box(find("Collect evidence")),preserve:box(find("Preserve snapshot")),heading:box(root?.querySelector(".ir-detail-heading")),timeline:info(timeline),chronology:info(timeline?.querySelector(".ir-chronology")),focused:document.activeElement?.getAttribute("aria-label")||document.activeElement?.textContent?.trim().slice(0,80)};
  });
  observations.push({label,...data});
  return data;
 };
 const capture=async(name,target)=>{
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){
   await page.setViewportSize({width,height});if(target)await target.scrollIntoViewIfNeeded();
   const m=await metrics(name+"-"+width);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" page overflow "+width);
   if(m.vault){assert.ok(m.vault.width>0,name+" vault width");if(phase==="after")assert.ok(m.vault.scrollWidth<=m.vault.clientWidth+2,name+" vault overflow");}
   if(m.timeline){assert.ok(m.timeline.width>0&&m.timeline.height>0,name+" visible chronology");}
   await page.screenshot({path:dir+"/flow-"+name+"-"+width+"x"+height+".png",fullPage:true,animations:"disabled"});
  }
  await page.setViewportSize({width:1366,height:900});
 };
 let recordStart=null;
 return {
  async openRecord(id){
   const s=await state(),job=s.activeJobId,first=!seen.has(job),before=await saved();
   recordStart={job,id,first,before,ledger:s.ledger,balance:s.balance};
   if(first){
    seen.add(job);await app("Desktop");const original=page.locator("#original-records .hd-original button").first();await original.waitFor();
    if(await original.getAttribute("aria-expanded")!=="true")await original.click();
    assert.equal(await original.getAttribute("aria-expanded"),"true");await readonly(before,job+" read-only Desktop original");
   }
   await app("Evidence vault");
  },
  async select(id,row){
   await query().fill(id);await row.focus();await page.keyboard.press("Enter");assert.equal(await row.getAttribute("aria-pressed"),"true");
   await readonly(recordStart.before,recordStart.job+" inspection/search/selection");
   const start=await metrics(recordStart.job+"-"+id+"-before-collect");
   if(phase==="after"&&start.heading&&start.collect){
    assert.ok(start.collect.y>=start.heading.y,"Action must follow selected heading");
    assert.ok(start.collect.y-start.heading.bottom<120,"Collection action must be near selected heading");
   }
  },
  async collect(id){
   const b=button("Collect evidence"),s=await state();
   if(await b.isEnabled()){
    await b.click();await wait(async()=>((await state()).operations.state.evidence.collected.includes(id)),id+" collected");
    await detail().getByText("Collected · not preserved",{exact:true}).waitFor();
    await noCharge(s,id+" collection");await metrics(recordStart.job+"-"+id+"-after-collect");
   }
   if(recordStart.first&&recordStart.job==="breach-047"){
    // Actual removal/recollection is harmless and does not modify original source records.
    const before=await state();await click("Remove from collection");
    await wait(async()=>!(await state()).operations.state.evidence.collected.includes(id),id+" removed");
    await noCharge(before,id+" remove");await click("Collect evidence");
    await wait(async()=>((await state()).operations.state.evidence.collected.includes(id)),id+" recollected");
    await noCharge(before,id+" recollect");
   }
  },
  async preserve(id){
   const s=await state();await metrics(recordStart.job+"-"+id+"-before-preserve");
   await click("Preserve snapshot");await wait(async()=>((await state()).operations.state.evidence.preserved.some(x=>x.id===id)),id+" preserved");
   await detail().getByText("Preserved · intact",{exact:true}).waitFor();assert.ok(await button("Remove from collection").isDisabled());await noCharge(s,id+" preservation");
   await metrics(recordStart.job+"-"+id+"-after-preserve");
   if(!recordStart.first)return;
   const before=await saved();const row=rows().getByRole("button",{name:new RegExp(" · "+id+" · ")});
   assert.equal(await row.getAttribute("aria-pressed"),"true");
   await capture(recordStart.job+"-vault-preserved",detail());
   await vault().getByLabel("Timestamp order").selectOption("newest");
   await vault().getByRole("button",{name:"Preserved evidence",exact:true}).click();
   assert.equal(await row.getAttribute("aria-pressed"),"true");
   await app("Desktop");const original=page.locator("#original-records .hd-original button").first();
   const expanded=await original.getAttribute("aria-expanded");await app("Evidence vault");
   const restored={expanded,query:await query().inputValue(),order:await vault().getByLabel("Timestamp order").inputValue(),preservedView:await vault().getByRole("button",{name:"Preserved evidence",exact:true}).getAttribute("aria-pressed"),selected:await rows().getByRole("button",{name:new RegExp(" · "+id+" · ")}).count()?await rows().getByRole("button",{name:new RegExp(" · "+id+" · ")}).getAttribute("aria-pressed"):null};
   observations.push({label:recordStart.job+"-return-context",...restored});
   if(phase==="after"){assert.deepEqual(restored,{expanded:"true",query:id,order:"newest",preservedView:"true",selected:"true"},"valid inspection context survives tool switch");
    await query().fill("__rd4_no_such_record__");await detail().getByText(/outside the current view or filters/).waitFor();assert.equal(await button("Collect evidence").count(),0,"no silent actionable substitution");await query().fill(id);assert.equal(await row.getAttribute("aria-pressed"),"true");
   }
   await vault().getByRole("button",{name:"Original records",exact:true}).click();await vault().getByLabel("Timestamp order").selectOption("oldest");await query().fill(id);await row.click();
   await readonly(before,recordStart.job+" context navigation");
   if(recordStart.job==="breach-047"){
    // Exercise the real local scroll surface with its full record inventory.
    await query().fill("");await page.setViewportSize({width:390,height:844});
    const list=rows();await list.scrollIntoViewIfNeeded();
    const extent=await list.evaluate(el=>el.scrollHeight-el.clientHeight);
    if(extent>5){
     await list.hover();await page.mouse.wheel(0,Math.min(150,extent));await wait(async()=>await list.evaluate(el=>el.scrollTop)>0,"local record scrolling");
     const top=await list.evaluate(el=>el.scrollTop);const journal=await saved();
     await app("Desktop");await app("Evidence vault");
     const returned=await list.evaluate(el=>el.scrollTop);observations.push({label:"breach-047-local-list-return",top,returned,extent});
     if(phase==="after")assert.ok(Math.abs(top-returned)<=2,"local record list scroll restored");
     await readonly(journal,"scroll and navigation read-only");
    }
    await page.setViewportSize({width:1366,height:900});await query().fill(id);await row.click();
   }
  },
  async timeline(ids){
   const job=(await state()).activeJobId,original=await state();
   const chronology=page.getByRole("region",{name:"Incident timeline"});
   await chronology.locator('[data-record-id="'+ids[0]+'"] > button').focus();await page.keyboard.press("Enter");
   await chronology.getByRole("article",{name:"Selected timeline record"}).waitFor();
   await capture(job+"-chronology",chronology.locator('[data-record-id="'+ids[0]+'"]'));
   await app("Verify & file");await click("Verify configuration");await wait(async()=>((await state()).operations.state.verified),"current chronology verification");
   await app("Response console");
   const earlier=chronology.getByRole("button",{name:"Move "+ids[1]+" earlier",exact:true});await earlier.focus();await page.keyboard.press("Enter");
   const wrong=[ids[1],ids[0],...ids.slice(2)];
   await wait(async()=>JSON.stringify((await state()).operations.state.timeline)===JSON.stringify(wrong),"wrong chronology accepted");
   await wait(async()=>await chronology.getByRole("button",{name:"Move "+ids[0]+" earlier",exact:true}).isEnabled(),"reorder idle");
   assert.equal((await state()).operations.state.verified,false);
   const check=await page.evaluate(async key=>{const {restore}=await import("/src/save.ts");const {objectiveVerification}=await import("/src/operations/runtime.ts");return objectiveVerification(restore(JSON.parse(localStorage.getItem(key))).operations).find(c=>/Chronology matches/.test(c.title))?.status;},(await saved()).mode==="developer"?"night-shift.developer.v1":"night-shift.campaign.v1");
   assert.equal(check,"invalidated","previously confirmed chronology invalidated");await noCharge(original,"chronology correction");
   await metrics(job+"-wrong-chronology");await capture(job+"-wrong-order",chronology.locator('[data-record-id="'+ids[1]+'"]'));
   const repair=chronology.getByRole("button",{name:"Move "+ids[0]+" earlier",exact:true});await repair.focus();await page.keyboard.press("Enter");
   await wait(async()=>JSON.stringify((await state()).operations.state.timeline)===JSON.stringify(ids),"repaired chronology");
   await wait(async()=>await chronology.getByRole("button",{name:"Move "+ids[1]+" earlier",exact:true}).isEnabled(),"repair idle");
   assert.equal((await state()).operations.state.verified,false);await noCharge(original,"repaired chronology");
   const order=await chronology.locator("[data-record-id]").evaluateAll(els=>els.map(el=>el.dataset.recordId));assert.deepEqual(order,ids);
   await metrics(job+"-repaired-chronology");await capture(job+"-repaired-order",chronology.locator('[data-record-id="'+ids[0]+'"]'));
  },
  async report(){
   const s=await state();if(!seen.has(s.activeJobId))return;const report=page.getByRole("article",{name:"Job debrief"});await report.waitFor();
   await capture(s.activeJobId+"-filed-report",report.getByRole("heading",{name:"Lessons learned",exact:true}));
  },
  async finish(){
   await writeFile(dir+"/flow-observations.json",JSON.stringify({phase,observations},null,2));
   for(const m of observations.filter(o=>o.label.endsWith("-before-collect"))){const next=observations.find(o=>o.label===m.label.replace("-before-collect","-after-collect"));console.log("FLOW_METRIC",phase,m.label,JSON.stringify({actionGap:m.collect&&m.heading?Math.round(m.collect.y-m.heading.bottom):null,actionYChange:next?.collect&&m.collect?Math.round(next.collect.y-m.collect.y):null,workspaceScrollChange:next?.workspace&&m.workspace?next.workspace.scrollTop-m.workspace.scrollTop:null,pageScrollChange:next?next.pageY-m.pageY:null}));}
   for(const m of observations.filter(o=>o.label.endsWith("-return-context")||o.label.endsWith("-local-list-return")))console.log("FLOW_CONTEXT",phase,JSON.stringify(m));
  }
 };
}
