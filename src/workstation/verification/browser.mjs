import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.WORKSTATION_PLAYWRIGHT_MODULE).href);
const origin='http://127.0.0.1:4188';
const url=origin+'/src/workstation/scene/preview.html';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--config','src/workstation/verification/vite.config.mjs','--host','127.0.0.1','--port','4188','--strictPort'],{stdio:'inherit'});
let browser;
const out='workstation-artifacts';
await mkdir(out,{recursive:true});
const findings=[];
try {
  for(let i=0;i<120;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===119)throw Error('Preview unavailable');await new Promise(r=>setTimeout(r,250));}
  browser=await chromium.launch({headless:true});
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[390,844]]){
    const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
    const page=await context.newPage();
    const errors=[],external=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith('data:'))external.push(r.url());});
    const btn=name=>page.getByRole('button',{name,exact:true});
    const screen=page.getByRole('region',{name:'Computer display'});
    const notes=page.getByLabel('Investigation notes');
    const shot=async (name,target)=>{await screen.evaluate(el=>{el.scrollTop=0;el.scrollLeft=0;});await page.locator('.wsd-workspace').evaluate(el=>{el.scrollTop=0;el.scrollLeft=0;});if(target&&width<850)await target.scrollIntoViewIfNeeded();await page.screenshot({path:out+'/'+width+'x'+height+'-'+name+'.png',animations:'disabled'});};
    await page.goto(url);await notes.waitFor();
    assert.ok(await screen.isVisible());
    assert.ok(await page.getByRole('button',{name:/Network topology/}).isDisabled());
    const geometry=await page.evaluate(()=>{const s=document.querySelector('.ws-scene'),m=document.querySelector('.ws-monitor'),a=document.querySelector('.ws-screen');const r=e=>{const b=e.getBoundingClientRect();return {width:b.width,height:b.height,x:b.x,y:b.y}};return {scene:r(s),frame:r(m),screen:r(a),bodyWidth:document.documentElement.scrollWidth,viewport:innerWidth};});
    assert.ok(geometry.bodyWidth<=width+1,JSON.stringify(geometry));
    assert.ok(geometry.screen.width>0&&geometry.screen.height>0);
    assert.ok(geometry.frame.width*geometry.frame.height/(geometry.scene.width*geometry.scene.height)>.74);
    if(width<=540){const nav=await page.locator('.wsd-nav').boundingBox();assert.ok(nav&&nav.height<=212,'Mobile launcher must not consume the display');}
    if(width>=1280){assert.equal(await page.locator('.wsd-workspace').evaluate(el=>getComputedStyle(el).overflowY),'auto');}
    if(width>=1280)assert.equal(await page.locator('.ws-plaque:visible').count(),2);
    assert.ok(await page.locator('.ws-keyboard').evaluate(el=>getComputedStyle(el).pointerEvents==='none'));
    assert.ok(await page.locator('.ws-mouse').evaluate(el=>getComputedStyle(el).pointerEvents==='none'));
    await shot('starter');
    await notes.fill('Retain this fixture evidence');
    await btn('Verify fixture').click();
    await page.getByText('Fixture notes verified.',{exact:true}).waitFor();
    await page.getByRole('button',{name:/Account manager/}).click();
    await btn('Mark reviewed').click();
    await page.getByRole('button',{name:/Authentication logs/}).click();
    assert.equal(await notes.inputValue(),'Retain this fixture evidence');
    await page.getByRole('button',{name:/Desktop Client inbox/}).click();
    await page.getByRole('heading',{name:'Client communications'}).waitFor();
    await shot('desktop');
    await btn('Open fixture assignment').click();
    await btn('Office management').focus();await page.keyboard.press('Enter');
    await page.getByRole('heading',{name:'Office management fixture'}).waitFor();
    await page.getByLabel('Workspace').selectOption('improved');
    await btn('Resume active fixture job').click();
    assert.equal(await notes.inputValue(),'Retain this fixture evidence');
    await page.locator('.ws-scene[data-desk="carbon"]').waitFor();
    await shot('improved');
    await btn('Office management').click();await page.getByLabel('Workspace').selectOption('premium');
    await page.getByLabel('Show fixture plaques').uncheck();
    await btn('Resume active fixture job').click();
    assert.equal(await page.locator('.ws-plaque').count(),0);
    await page.locator('.ws-scene[data-desk="white"]').waitFor();
    await shot('premium');
    await btn('Office management').click();await page.getByLabel('Show fixture plaques').check();await btn('Move fixture plaque').click();
    await btn('Resume active fixture job').click();
    assert.equal(await page.locator('.ws-wall-rail-right .ws-plaque').count(),2);
    if(width>=1280){const boxes=await page.locator('.ws-wall-rail-right .ws-plaque').evaluateAll(nodes=>nodes.map(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom};}).sort((a,b)=>a.top-b.top));assert.ok(boxes[0].bottom<=boxes[1].top+1,JSON.stringify(boxes));await shot('placed-plaques');}
    for(const [app,label] of [['Connection map','Connection map preview'],['Firewall rule table','Example firewall rules'],['Evidence timeline','Example incident timeline'],['Process and permissions','Example processes and permissions']]){
      await page.getByRole('button',{name:new RegExp(app)}).click();
      const target=page.getByLabel(label,{exact:true});await target.waitFor({state:'visible'});
      if(width===1280||width===390)await shot(app.toLowerCase().replaceAll(' ','-'),target);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    }
    await page.getByRole('button',{name:/Authentication logs/}).click();assert.equal(await notes.inputValue(),'Retain this fixture evidence');
    await btn('Expand computer').click();
    await page.locator('.ws-scene[data-expanded="true"]').waitFor();
    assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Expand computer');
    assert.equal(await page.locator('.ws-keyboard').evaluate(el=>getComputedStyle(el).display),'none');
    assert.equal(await page.locator('.wsv-computer').evaluate(el=>getComputedStyle(el).animationName),'none');
    await notes.click();assert.equal(await notes.inputValue(),'Retain this fixture evidence');
    assert.ok(await notes.evaluate(el=>{const b=el.getBoundingClientRect();return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===el;}));
    await shot('expanded');
    await context.setOffline(true);
    await btn('Return to desk view').click();
    await notes.fill('Offline evidence');
    await btn('Verify fixture').click();
    await page.getByText('Fixture notes verified.',{exact:true}).waitFor();
    assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
    const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>({name:e.name,transferSize:e.transferSize,decodedBodySize:e.decodedBodySize})));
    const frameRatio=geometry.frame.width*geometry.frame.height/(geometry.scene.width*geometry.scene.height);
    const screenRatio=geometry.screen.width*geometry.screen.height/(geometry.scene.width*geometry.scene.height);
    findings.push({width,height,geometry,frameRatio,screenRatio,resources,external,errors,offlineAfterLoad:true,fixtureStatePreserved:true,reducedMotion:true});
    console.log('Workstation measurements',JSON.stringify({width,height,frameRatio,screenRatio,resourceCount:resources.length,transferredBytes:resources.reduce((sum,r)=>sum+r.transferSize,0)}));
    await context.close();
    console.log('Verified workstation viewport',width,height);
  }
}finally{await writeFile(out+'/measurements.json',JSON.stringify(findings,null,2));await browser?.close();server.kill();}
