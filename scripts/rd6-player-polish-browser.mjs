import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdir,readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.OFFICE_PLAYWRIGHT_MODULE?pathToFileURL(process.env.OFFICE_PLAYWRIGHT_MODULE).href:"playwright");
const origin="http://127.0.0.1:4189";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port","4189","--strictPort"],{stdio:"ignore"});
const dir=process.env.SCREENSHOT_DIR || "visual-evidence";
await mkdir(dir,{recursive:true});
let browser, page;
try{
 for(let i=0;i<100;i++){try{if((await fetch(origin)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
 const errors=[],external=[],completedRequests=[];
 page.on("requestfinished",request=>{if(request.url().startsWith(origin))completedRequests.push(request.sizes().then(size=>({url:request.url(),bytes:size.responseBodySize})).catch(()=>null));});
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
 const assertStatus=async(title,status)=>await page.waitForFunction(({title,status})=>Array.from(document.querySelectorAll('.wsd-objectives li')).some(el=>el.textContent.includes(title)&&el.getAttribute('data-verification')===status),{title,status});
 const panelStatus=async(title,status)=>await page.waitForFunction(({title,status})=>Array.from(document.querySelectorAll('.operation-verification li')).some(el=>el.textContent.includes(title)&&el.getAttribute('data-verification')===status),{title,status});
 const file=async reward=>{await verify();await click("File service report");await page.locator(".ns-db-score").getByText("Exceptional",{exact:true}).waitFor();await visible(page.locator(".ns-db-score").getByText("100/100",{exact:true}));await visible(page.locator(".ns-db-finance > div:first-child").getByText("$"+reward.toLocaleString("en-US"),{exact:true}));if(reward===300){await capture("results",".ws-scene");await capture("educational-report",".ns-debrief");}await click("Return to dashboard");};
 const balance=async value=>visible(page.locator(".mastRight").filter({hasText:"$"+value.toLocaleString("en-US")}));
 const acceptSummit=async reward=>{const offer=page.locator(".contract-offer").filter({hasText:"Summit Assurance Group"});assert.equal(await offer.locator(".contract-terms dd").last().innerText(),"$"+reward.toLocaleString("en-US"));await offer.getByRole("button",{name:"Accept offer",exact:true}).click();};
 const saved=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem("night-shift.campaign.v1")));
 const baseline=process.env.VISUAL_BASELINE==="1";
 const collection=()=>page.locator(".nsr-collection");
 const showCollection=async()=>{if(await collection().getAttribute("open")===null)await collection().locator("summary").click();};
 const closeCollection=async()=>{if(await collection().getAttribute("open")!==null)await collection().locator("summary").click();};
 const status=async(id,unlocked)=>await page.waitForFunction(({id,unlocked})=>document.querySelector('[data-achievement="'+id+'"]')?.getAttribute("data-unlocked")===String(unlocked),{id,unlocked});
 const notice=()=>page.locator(".nsr-notice:visible");
 const dismiss=async()=>{if(await notice().count())await notice().getByRole("button",{name:"Dismiss achievement notification"}).click();};
 const compareNonClock=async before=>assert.deepEqual((await saved()).events.filter(e=>e.type!=="work"),before.events.filter(e=>e.type!=="work"));
 const sizes=[[1920,1080],[1366,768],[1280,720],[390,844]];
 const geometry=[];
 async function capture(name,selector){
   for(const [width,height] of sizes){
     await page.setViewportSize({width,height});
     if(selector)await page.locator(selector).scrollIntoViewIfNeeded();
     else await page.evaluate(()=>window.scrollTo(0,0));
     const toolSelectors={identity:".identity-desk","personal-identity":".identity-desk",network:".ns-topology","campus-network":".ns-topology","incident-response":".ir-evidence","timeline-breach-case":".ir-timeline","timeline-university-case":".ir-timeline",patching:".ns-patch-console",administration:".ns-system-admin"};
     if(toolSelectors[name]){
       const tool=page.locator(toolSelectors[name]).first();
       await tool.waitFor({state:"visible"});
       assert.ok(await tool.evaluate(el=>el.getBoundingClientRect().height>100),"Collapsed tool "+name+" at "+width);
     }
     const data=await page.evaluate(async()=>{
       const rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}};
       const clipping=e=>{const b=e.getBoundingClientRect();let top=b.top,left=b.left,right=b.right,bottom=b.bottom;const ancestors=[];for(let p=e.parentElement;p;p=p.parentElement){const c=getComputedStyle(p),r=p.getBoundingClientRect();if(/hidden|clip|auto|scroll/.test(c.overflowY)){top=Math.max(top,r.top+p.clientTop);bottom=Math.min(bottom,r.top+p.clientTop+p.clientHeight);ancestors.push({className:p.className,overflowY:c.overflowY,top:r.top,bottom:r.bottom});}if(/hidden|clip|auto|scroll/.test(c.overflowX)){left=Math.max(left,r.left+p.clientLeft);right=Math.min(right,r.left+p.clientLeft+p.clientWidth);}}return {visibleFraction:Math.max(0,right-left)*Math.max(0,bottom-top)/(b.width*b.height),ancestors};};
       const visible=s=>[...document.querySelectorAll(s)].find(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0);
       const result={viewport:[innerWidth,innerHeight],documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight};
       for(const s of ['.office-monitor','.office-floor','.office-wall','.office-chair','.ws-monitor','.ws-screen','.wsv-office-decor','.ws-views','.mast']){const el=visible(s);if(el)result[s]={...rect(el),...clipping(el)};}
       const screen=visible('.ws-screen');if(screen){const b=screen.getBoundingClientRect();result.screenHits=[.15,.5,.85].flatMap(x=>[.15,.5,.85].map(y=>{const hit=document.elementFromPoint(b.left+b.width*x,b.top+b.height*y);return !!hit&&screen.contains(hit);}));}
       result.plaqueLabels=[...document.querySelectorAll('.office-plaque')].filter(e=>e.getBoundingClientRect().width>0).map(e=>{const p=e.getBoundingClientRect(),title=e.querySelector('strong'),t=title.getBoundingClientRect();return {title:title.textContent,fits:t.top>=p.top-1&&t.bottom<=p.bottom+1&&t.left>=p.left-1&&t.right<=p.right+1&&title.scrollHeight<=title.clientHeight+1};});
       const art=visible('.office-scene')??visible('.ws-scene');if(art){const key=art.classList.contains('office-scene')?'--room-art':'--ws-room-art';const value=getComputedStyle(art).getPropertyValue(key).trim();const m=value.match(/^url\((.*)\)$/s);if(m){const img=new Image();img.src=m[1].trim().replace(/^['\"]|['\"]$/g,'');try{await img.decode();result.roomImage={width:img.naturalWidth,height:img.naturalHeight,loaded:true};}catch{result.roomImage={loaded:false};}}}
       
       if(art){const wide=art.classList.contains('office-scene');const props=wide?['--hf-display-atlas','--hf-tower-atlas','--hf-chair-atlas','--fp-decor-art','--fp-plaque-art']:['--hf-tower-atlas','--hf-display-atlas','--ws-keyboard-art','--ws-mouse-art','--hf-stand-art','--ws-desk-material','--fp-decor-art','--fp-plaque-art'];result.fidelityAssets=await Promise.all(props.map(async key=>{const value=getComputedStyle(art).getPropertyValue(key).trim();const m=value.match(/^url\((.*)\)$/s);if(!m)return {key,loaded:false};const img=new Image();img.src=m[1].trim().replace(/^['\"]|['\"]$/g,'');try{await img.decode();return {key,width:img.naturalWidth,height:img.naturalHeight,loaded:true};}catch{return {key,loaded:false};}}));}
       if(art?.classList.contains('ws-scene')){const tower=art.querySelector('.ws-computer');const style=getComputedStyle(tower);const sheet=getComputedStyle(art).getPropertyValue('--hf-tower-atlas').trim();const position=art.dataset.computer==='retro'?'100%':art.dataset.computer==='neon'?'50%':'0%';const normalized=value=>{const match=value.trim().match(/^url\((.*)\)$/s);if(!match)return null;try{return new URL(match[1].trim().replace(/^['\"]|['\"]$/g,''),document.baseURI).href;}catch{return null;}};const actual=normalized(style.backgroundImage),expectedSheet=normalized(sheet);result.towerArtwork={applied:!!actual&&!!expectedSheet&&actual===expectedSheet,position:style.backgroundPositionX,expected:position};}
       const shop=visible('.office-cosmetic-grid');if(shop){result.shopArtwork=[...shop.querySelectorAll('.office-swatch>span')].map(e=>getComputedStyle(e).backgroundImage!=='none');result.shopStates=[...shop.querySelectorAll('.office-cosmetic')].map(e=>({status:e.dataset.ownership,label:e.querySelector('.office-item-status')?.textContent,button:e.querySelector('button')?.textContent}));}
       if(art){const wide=art.classList.contains('office-scene');const d=art.dataset.decoration;const target=wide?art.querySelector('.office-decor'):art.querySelector(d==='lamp'?'.ws-lamp':d==='books'?'.ws-reference-stack':'.ws-plant');if(target){const style=getComputedStyle(target);const value=getComputedStyle(art).getPropertyValue('--fp-decor-art');const url=v=>{const m=v.trim().match(/^url\((.*)\)$/s);return m?new URL(m[1].trim().replace(/^['\"]|['\"]$/g,''),document.baseURI).href:null;};const cell=d==='lamp'||d==='decor-lamp'?'50%':d==='books'||d==='decor-books'?'100%':'0%';result.decorArtwork={applied:!!url(style.backgroundImage)&&url(style.backgroundImage)===url(value),position:style.backgroundPositionX,expected:cell};}}

       const menu=visible('.menu');if(menu){const actions=[...menu.querySelectorAll('button')].filter(e=>e.getClientRects().length);result.menuActions=actions.map(e=>({label:e.textContent.trim(),bottom:e.getBoundingClientRect().bottom,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}));}
       return result;
     });
     const requests=(await Promise.all(completedRequests)).filter(Boolean);data.localResponses={count:requests.length,bodyBytes:requests.reduce((n,r)=>n+r.bytes,0)};
     geometry.push({name,width,height,...data});
     if(!baseline){assert.ok(data.documentWidth<=width+1,'document overflow '+name+' '+width);
       if(data.menuActions&&width>=900){assert.ok(data.menuActions.every(a=>a.bottom<=height+1&&a.width>0&&a.height>=34),'Menu action below viewport '+JSON.stringify(data.menuActions));}
       if(['office','upgraded-office','plaques','premium-office'].includes(name)){assert.ok(data['.office-monitor']?.visibleFraction>.98,JSON.stringify(data));const monitor=data['.office-monitor'],chair=data['.office-chair'];assert.ok(chair.y>=monitor.y+monitor.height*.78-1,'Chair overlaps screen: '+JSON.stringify(data));}
       if(name==='plaques'||name==='premium-office'){assert.ok(data.plaqueLabels?.length>0,JSON.stringify(data));assert.ok(data.plaqueLabels.every(p=>p.fits),'Plaque title exceeds frame: '+JSON.stringify(data.plaqueLabels));}
       if(data.roomImage){assert.equal(data.roomImage.loaded,true,JSON.stringify(data));assert.deepEqual([data.roomImage.width,data.roomImage.height],[960,640]);}
       if(data.fidelityAssets){assert.ok(data.fidelityAssets.every(a=>a.loaded),JSON.stringify(data.fidelityAssets));}
       if(data.towerArtwork){assert.ok(data.towerArtwork.applied,JSON.stringify(data.towerArtwork));assert.equal(data.towerArtwork.position,data.towerArtwork.expected);}
       if(name.startsWith('shop')){assert.ok(data.shopArtwork?.length===3&&data.shopArtwork.every(Boolean),JSON.stringify(data));assert.equal(data.shopStates.filter(s=>s.status==='equipped').length,1);assert.ok(data.shopStates.every(s=>s.status&&s.label&&s.button));}
       if(data.decorArtwork){assert.ok(data.decorArtwork.applied,JSON.stringify(data.decorArtwork));assert.equal(data.decorArtwork.position,data.decorArtwork.expected);}
       if(['dashboard','normal','identity','network','expanded','verification','premium-seated','incident-response','administration','results','personal-identity','patching','campus-network','timeline-breach-case','timeline-university-case'].includes(name)){assert.ok(data['.ws-monitor']?.visibleFraction>.98,JSON.stringify(data));assert.ok(data.screenHits?.every(Boolean),JSON.stringify(data));}}
     await page.screenshot({path:dir+'/'+name+'-'+width+'x'+height+'.png',animations:'disabled'});
     console.log('VISUAL '+JSON.stringify({name,width,height,office:data['.office-monitor']?.visibleFraction,screen:data['.ws-monitor']?.visibleFraction,hit:data.screenHits,roomImage:data.roomImage,responses:data.localResponses,documentWidth:data.documentWidth}));
   }
   await page.setViewportSize({width:1366,height:768});
 }
 await page.clock.install();await page.goto(origin);await capture('menu');
 assert.equal(await btn("Continue Game").isDisabled(),true);assert.equal(await btn("Practice & statistics").isDisabled(),true);
 await click("Start tutorial");await visible(page.locator(".training-workspace"));await capture("training",".training-workspace");await click("Pause training");
 assert.equal(await saved(),null);await click("Knowledge library");await visible(page.locator(".edu-library"));await page.getByRole("searchbox").fill("MFA");await capture("library",".edu-library");await click("Return to tool");
 await click("Settings & saves");await heading("Settings & saves");assert.equal(await btn("Export Save").isDisabled(),true);await capture("settings-menu",".player-settings");await click("Return to previous screen");assert.equal(await saved(),null);
 await click("New Game");await heading("Intern dashboard");await balance(1000);assert.equal((await saved()).economyVersion,2);
 await capture('dashboard','.ws-scene');
 const freshJournal=await saved();await showCollection();
 assert.equal(await collection().locator("[data-unlocked=false]").count(),13);
 assert.equal(await collection().locator("progress[aria-label='Achievements earned']").getAttribute("value"),"0");
 await collection().getByRole("button",{name:"Earned",exact:true}).focus();await page.keyboard.press("Enter");assert.equal(await collection().locator("[data-achievement]").count(),0);
 await collection().getByRole("button",{name:"Locked",exact:true}).click();assert.equal(await collection().locator("[data-achievement]").count(),13);
 await collection().getByRole("button",{name:"All",exact:true}).click();
 await capture("achievements-locked",".nsr-collection");
 await closeCollection();assert.deepEqual(await saved(),freshJournal);assert.equal(await notice().count(),0);
 console.log("PASS fresh thirteen locked achievements, filters and keyboard, journal unchanged");
 await capture('normal','.ws-scene');
 await click("Office management");await capture('office','.office-monitor');await click("Return to workstation");
 await page.getByText("Workstation sound",{exact:true}).click();
 const mute=page.getByRole("checkbox",{name:"Master mute"});
 assert.equal(await mute.isChecked(),true);
 await mute.uncheck();await page.getByRole("slider",{name:"Master volume",exact:true}).focus();await page.keyboard.press("ArrowRight");await mute.check();
 await capture("sound-settings",".nsr-settings");assert.equal(await page.evaluate(()=>matchMedia("(prefers-reduced-motion: reduce)").matches),true);
 await page.getByText("Workstation sound",{exact:true}).click();
 const pBefore=await saved();await click("Settings & saves");await heading("Settings & saves");await capture("settings",".player-settings");await click("Return to previous screen");assert.deepEqual(await saved(),pBefore);
 await click("Practice & statistics");await visible(page.locator(".ns-practice-center"));await capture("practice-locked",".ns-practice-center");await click("Campaign statistics");await capture("statistics-fresh",".ns-practice-center");await click("Exit practice");assert.deepEqual(await saved(),pBefore);
 // Purchase and equip a cosmetic through the wider office.
 await click("Office management");await click("Cosmetic catalogue");await capture("shop",".office-cosmetic-grid");
 for(const category of ["Monitor","Computer","Chair","Wall","Decor"]){await page.locator(".office-item-tabs").getByRole("button",{name:category,exact:true}).click();await capture("shop-"+category.toLowerCase(),".office-cosmetic-grid");}
 await page.locator(".office-item-tabs").getByRole("button",{name:"Desk",exact:true}).click();
 await page.locator(".office-cosmetic").filter({hasText:"Carbon black"}).getByRole("button",{name:"Buy · $550",exact:true}).click();
 await visible(notice());assert.match(await notice().innerText(),/Office Upgrade/);
 await capture("achievement-notice",".nsr-notice:visible");
 await notice().getByRole("button",{name:"Dismiss achievement notification"}).focus();await page.keyboard.press("Enter");await notice().waitFor({state:"detached"});assert.equal(await page.locator(".wsv-toolbar button[aria-pressed=true]").evaluate(el=>document.activeElement===el),true);
 await click("My office");await capture("upgraded-office",".office-monitor");await click("Return to workstation");assert.equal(await page.locator(".ws-scene").getAttribute("data-desk"),"carbon");
 await balance(450);
 await showCollection();await status("office-upgrade",true);await status("first-assignment",false);
 assert.equal(await collection().locator("[data-unlocked=true]").count(),1);
 await closeCollection();assert.equal(await notice().count(),0);
 await open();await app("Identity desk");
 for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){
   await page.setViewportSize({width,height});await page.locator(".ws-scene").scrollIntoViewIfNeeded();
   await app("Client records");await app("Identity desk");
   await btn("Authentication logs").focus();await page.keyboard.press("Enter");
   await page.locator(".ws-screen").evaluate(el=>el.scrollTop=0);
   await page.screenshot({path:dir+"/identity-"+width+".png"});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"page overflow at "+width);
 }
 await capture("identity",".ws-scene");await page.setViewportSize({width:1366,height:768});await click("Expand computer");await capture("expanded",".ws-scene");
 const managed="Verified devices retain access", rotated="Exposed credential rotated", recovery="Owner controls account recovery";
 await assertStatus(managed,"unverified");
 await verify();await assertStatus(managed,"verified");await panelStatus(managed,"verified");
 await app("Identity desk");await click("Accounts");await click("Reset credentials");
 await assertStatus(managed,"verified");await assertStatus(rotated,"attention");
 await app("Verify & file");await panelStatus(managed,"verified");assert.equal(await btn("File service report").count(),0);
 await verify();await assertStatus(rotated,"verified");
 await app("Identity desk");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");
 await assertStatus(managed,"verified");await assertStatus(rotated,"verified");await assertStatus(recovery,"attention");
 await verify();await assertStatus(recovery,"verified");
 await app("Client records");await assertStatus(rotated,"verified");
 await click("Office management");await click("Return to workstation");
 await assertStatus(managed,"verified");await assertStatus(recovery,"verified");
 await page.reload();await click("Continue Game");await assertStatus(rotated,"verified");await assertStatus(recovery,"verified");
 await app("Identity desk");await click("Accounts");await click("Disable account");
 await assertStatus(managed,"invalidated");await assertStatus(rotated,"verified");await assertStatus(recovery,"invalidated");
 await app("Verify & file");await panelStatus(managed,"invalidated");assert.equal(await btn("File service report").count(),0);
 await capture("verification",".ws-scene");
 await verify();await visible(page.getByText("Needs attention · Verified devices retain access",{exact:true}));
 await app("Identity desk");await click("Accounts");await click("Enable account");await click("Reset credentials");
 await click("Recovery");await assertStatus(recovery,"attention");await click("Sessions");await click("Restore owner access · Managed laptop");
 await assertStatus(managed,"attention");await verify();await assertStatus(managed,"verified");await assertStatus(rotated,"verified");await assertStatus(recovery,"verified");
 const historyBeforeRepeat=await saved();await click("Verify configuration");await visible(page.getByText("Checks still current.",{exact:true}));assert.equal((await saved()).events.filter(e=>e.type==="operate").length,historyBeforeRepeat.events.filter(e=>e.type==="operate").length);
 console.log("PASS persistent verification across actions, application switches, office, reload and invalidation");
 await app("Supervisor hints");await page.getByRole("button",{name:/^Buy hint/}).click();await visible(page.getByText(/^Hint 1 ·/));
 await click("Office management");await click("Return to workstation");await page.reload();await click("Continue Game");
 await app("Supervisor hints");await visible(page.getByText(/^Hint 1 ·/));
 await file(300);await balance(730);
 await visible(notice());assert.match(await notice().innerText(),/First Assignment/);assert.match(await notice().innerText(),/Precision Work/);
 await showCollection();await status("first-assignment",true);await status("precision-work",true);await status("independent-analyst",false);
 assert.equal(await collection().locator("[data-unlocked=true]").count(),3);
 await capture("achievements-first-job",".nsr-collection");
 await closeCollection();await page.clock.runFor(9000);await notice().waitFor({state:"detached"});
 const beforeReload=await saved();await page.reload();await click("Continue Game");await heading("Intern dashboard");
 await showCollection();await status("first-assignment",true);await status("office-upgrade",true);await closeCollection();assert.equal(await notice().count(),0);assert.deepEqual(await saved(),beforeReload);
 await click("Main menu");await capture("menu-resume",".menu");await click("Practice & statistics");await visible(page.locator(".ns-practice-center"));await capture("practice-eligible",".ns-practice-center");await click("Campaign statistics");await capture("statistics",".ns-practice-center");await click("Exit practice");await click("Continue Game");assert.deepEqual(await saved(),beforeReload);
 console.log("PASS paid/precision/paid-hint distinction, automatic dismissal, reload silent and save unchanged");
 await page.getByText("Assistants (0 hired)",{exact:true}).click();await visible(page.getByText("$500 once · 65s per beginner assignment",{exact:true}));await click("Hire Kit Rowan");await click("Confirm hire");await balance(230);await visible(notice());assert.match(await notice().innerText(),/First Hire/);await dismiss();
 console.log("PASS 1 Northline: loss/recovery of legitimate access, hint, reload, office and payout");
 await open();await app("Network map");await capture("network",".ws-scene");await app("Network map");
 await visible(page.locator(".ns-topology .ns-map"));
 assert.ok(await page.locator(".ns-topology").evaluate(el=>el.getBoundingClientRect().height>200),"Network surface must not collapse in live monitor");
 await click("Inspect Guest access point");
 await app("Firewall console");await choose("Guest access port","Guest VLAN");await choose("Guest → inventory","Deny");
 await choose("Staff → inventory","Deny");await verify();await visible(page.getByText("Needs attention · Staff inventory probe delivered",{exact:true}));
 await app("Firewall console");await choose("Staff → inventory","Allow");await file(420);await heading("Junior dashboard");await balance(650);
 await visible(notice());assert.match(await notice().innerText(),/Junior Analyst/);
 await showCollection();await status("junior-analyst",true);await status("network-defender",true);await status("independent-analyst",true);
 await status("senior-analyst",false);
 assert.equal(await collection().locator("[data-unlocked=true]").count(),7);
 await capture("achievements-junior",".nsr-collection");await closeCollection();await dismiss();
 await click("Office management");await click("Plaque collection");await click("Place on wall");
 const plaque=page.getByRole("button",{name:"Intern completion plaque, drag or use arrow keys to move"});
 const left=await plaque.evaluate(el=>el.style.left);await plaque.focus();await page.keyboard.press("ArrowRight");
 await page.waitForFunction(before=>document.querySelector(".office-plaque")?.style.left!==before,left);
 await click("Remove from wall");await page.locator(".office-plaque").waitFor({state:"detached"});assert.equal(await page.locator(".office-plaque").count(),0);
 await click("Plaque collection");await click("Place on wall");await capture("plaques",".office-monitor");await click("Return to workstation");
 assert.ok(await page.locator(".ws-plaque").count()>0);console.log("PASS 2 network: corrected firewall, Junior promotion, placed plaque");
 // Use the premium quote when eligible; verify the accepted terms on the result.
 const premium=page.locator(".contract-offer").filter({has:page.getByRole("button",{name:"Accept offer",exact:true,disabled:false})}).first();assert.equal(await premium.locator(".contract-terms dd").last().innerText(),"$620");await premium.getByRole("button",{name:"Accept offer",exact:true}).click();
 await app("Identity desk");await capture("personal-identity",".ws-scene");await click("Sessions");await click("Revoke · Tablet browser");await click("Recovery");await page.getByLabel("Recovery channel").selectOption("backup");
 await app("Application grants");await choose("Mailbox authentication","Passkey");await choose("DocSort Demo","Revoked");
 await page.clock.runFor(66000);await file(620);console.log("PASS 3 personal: competing contract, corrected grants and concurrent employee time");
 const archive=async (f,ids)=>{
   const data=JSON.parse(await readFile(new URL("../src/"+f,import.meta.url),"utf8"));
   await app("Evidence vault");
   for(const id of ids){const title=data.records.find(r=>r.id===id).title;await page.locator(".ir-records button").filter({hasText:title}).click();await click("Collect evidence");await click("Preserve snapshot");}
   await app("Response console");for(const id of ids)await click("Append "+id);
   await capture("timeline-"+f.replace(".json",""),".ws-scene");
 };
 await acceptSummit(929);await app("Evidence vault");await capture("incident-response",".ws-scene");await archive("breach-case.json",["I3","D2"]);await page.getByRole("region",{name:"Incident containment"}).locator(".ir-records button").filter({hasText:"Remote export workstation"}).click();await choose("Remote export workstation","Isolated");await page.getByRole("region",{name:"Incident containment"}).locator(".ir-records button").filter({hasText:"Session HV-29"}).click();await choose("Session HV-29","Revoked");await file(929);console.log("PASS 4 breach: preserved records, chronological reconstruction and containment");
 await acceptSummit(1114);await capture("patching",".ws-scene");await click("Inspect device");await click("Deploy 2.2");await click("Verify security");await click("Inventory server — Pending");await click("Inspect device");await click("Deploy 4.1");await click("Verify security");await click("Manager laptop — Pending");await click("Inspect device");await click("Verify security");await click("Submit job");await page.locator(".ns-db-score").getByText("Exceptional",{exact:true}).waitFor();await visible(page.locator(".ns-db-score").getByText("100/100",{exact:true}));await visible(page.locator(".ns-db-finance > div:first-child").getByText("$1,114",{exact:true}));await click("Return to dashboard");await heading("Senior Analyst dashboard");await showCollection();await status("senior-analyst",true);await status("patch-specialist",true);await status("incident-responder",true);await closeCollection();await dismiss();console.log("PASS 5 patching and Senior Analyst promotion");
 await acceptSummit(1481);await app("Network map");await capture("campus-network",".ws-scene");await click("Inspect Lab administration console");await archive("university-case.json",["U03","U06","U08"]);await choose("Lab administration console","Isolated");await page.getByRole("region",{name:"Incident containment"}).locator(".ir-records button").filter({hasText:"Session C-77"}).click();await choose("Session C-77","Revoked");await choose("Research share → external transfer","Deny");await choose("Exam platform service","Running");await file(1481);console.log("PASS 6 campus: isolation, research policy, restored exams");
 await acceptSummit(1915);await app("Process manager");await capture("administration",".ws-scene");await page.locator(".ns-system-processes button").filter({hasText:"Outbound worker"}).click();await click("Suspend process");
 await app("Policy console");await click("Revoke external-send");await click("Human review");await click("Quarantine pending items");await file(1915);
 await heading("Campaign complete");await visible(page.getByText("Senior Analyst completion",{exact:true}).first());
 const history=await saved();assert.ok(history.events.some(e=>e.type==="work"&&e.to>=65));assert.equal(history.events.filter(e=>e.type==="submit").length,6);
 await visible(notice());assert.match(await notice().innerText(),/Career Complete/);
 await showCollection();assert.equal(await collection().locator("[data-unlocked=true]").count(),13);await status("career-complete",true);
 assert.equal(await collection().locator("[data-achievement='career-complete'] progress").getAttribute("value"),"7");
 const beforeRecognition=await saved();await collection().getByRole("button",{name:"Earned",exact:true}).click();assert.equal(await collection().locator("[data-achievement]").count(),13);
 await capture("achievements-complete",".nsr-collection");await collection().getByRole("button",{name:"Locked",exact:true}).click();assert.equal(await collection().locator("[data-achievement]").count(),0);
 await collection().getByRole("button",{name:"All",exact:true}).click();await closeCollection();await dismiss();await compareNonClock(beforeRecognition);
 await capture("victory",".campaign-victory");assert.match(await page.locator(".nsr-victory").innerText(),/13 \/ 13/);
 const finalJournal=await saved();await page.reload();await click("Continue Game");await heading("Campaign complete");assert.equal(await notice().count(),0);await compareNonClock(finalJournal);
 await showCollection();assert.equal(await collection().locator("[data-unlocked=true]").count(),13);await closeCollection();
 console.log("PASS all thirteen earned, completion summary, filters, reload silent, no recognition events");console.log("PASS 7 automation, required policies, victory and assistant work");
 await click("Return to office");await click("Plaque collection");
 for(const title of ["Intern completion","Junior completion","Senior Analyst completion"])await visible(page.getByText(title,{exact:true}).first());
 {
   // Fund all six premium purchases with actual active-time assistant work.
   // Keep the real revised prices and journal; no balance injection or repricing.
   const workBefore=Math.max(...(await saved()).events.filter(e=>e.type==="work").map(e=>e.to));
   for(let i=0;i<7;i++){
     await page.clock.runFor(66000);
     await page.waitForFunction(target=>JSON.parse(localStorage.getItem("night-shift.campaign.v1")).events.some(e=>e.type==="work"&&e.to>=target),workBefore+(i+1)*65);
   }
   await click("Cosmetic catalogue");
   for(const [category,name,price] of [["Desk","Arctic white",1850],["Monitor","Ultrawide",2200],["Computer","Retro beige",600],["Chair","Executive leather",1700],["Wall","Quiet sage",350],["Decor","Architect lamp",180]]){
     await page.locator(".office-item-tabs").getByRole("button",{name:category,exact:true}).click();
     const card=page.locator(".office-cosmetic").filter({has:page.getByRole("heading",{name,exact:true})});
     await card.getByRole("button",{name:"Buy · $"+price,exact:true}).click();
     await card.getByRole("button",{name:"Equipped",exact:true}).waitFor();
   }
   await click("My office");
   const office=page.locator(".office-scene");
   for(const [key,value] of [["desk","desk-white"],["monitor","monitor-ultrawide"],["computer","computer-retro"],["chair","chair-leather"],["wall","wall-sage"],["decoration","decor-lamp"]])assert.equal(await office.getAttribute("data-"+key),value);
   await capture("premium-office",".office-monitor");
   await click("Dashboard");await heading("Campaign complete");await click("Return to workstation");
   for(const [key,value] of [["desk","white"],["monitor","ultrawide"],["computer","retro"],["chair","leather"],["wall","sage"],["decoration","lamp"]])assert.equal(await page.locator(".ws-scene").getAttribute("data-"+key),value);
   await capture("premium-seated",".ws-scene");
   console.log("PASS six actual cosmetic purchases, distinct equipped IDs and premium room rendering");
 }
 // Separate fresh campaign through the actual restart path.
 await click("Restart");await click("Restart campaign");await heading("Intern dashboard");await open();
 for(let i=0;i<12;i++){await verify();await click("File service report");if(i<11){await page.locator(".ns-db-score").getByText("Failed",{exact:true}).waitFor();await click("Retry job");}}
 await heading("Bankruptcy");await capture("bankruptcy");await page.reload();await heading("Bankruptcy");await click("Restart campaign");await click("Restart campaign");await heading("Intern dashboard");
 assert.equal((await saved()).events.length,0);await showCollection();assert.equal(await collection().locator("[data-unlocked=false]").count(),13);await closeCollection();assert.equal(await notice().count(),0);
 // Valid historical v1 journal built from the original authored case; never inject achievement data.
 const oldCase=JSON.parse(await readFile(new URL("../src/access-case.json",import.meta.url),"utf8"));
 const historical={version:1,id:"recognition-historical",events:[{type:"start"},...oldCase.questions.map(q=>({type:"answer",id:q.id,value:q.answer})),...oldCase.citations.map(id=>({type:"pin",id,pinned:true})),{type:"submit",attempt:1}]};
 await page.evaluate(value=>localStorage.setItem("night-shift.campaign.v1",JSON.stringify(value)),historical);
 await page.reload();await click("Continue Game");await heading("Intern dashboard");await balance(1400);
 await showCollection();assert.equal(await collection().locator("[data-unlocked=true]").count(),3);await status("independent-analyst",true);await status("office-upgrade",false);assert.equal(await notice().count(),0);
 await capture("achievements-historical",".nsr-collection");assert.deepEqual(await saved(),historical);await closeCollection();
 console.log("PASS historical v1 compatibility, derived earned state, quiet load and unchanged original journal");
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 await import("node:fs/promises").then(fs=>fs.writeFile(dir+"/geometry.json",JSON.stringify({geometry,errors,external},null,2)));console.log("PASS bankruptcy, terminal reload and restart; no external runtime requests or page errors");
}catch(error){console.error((await page?.locator("body").innerText())?.slice(-3400));throw error;}finally{await browser?.close();server.kill();}
