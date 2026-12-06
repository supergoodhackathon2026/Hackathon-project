// CI-only preview in disposable working checkout. Never commit or deploy this registry.
import {readFile,writeFile} from "node:fs/promises";
const root="src/operations/side-jobs/";
const path=root+"index.ts";
let registry=await readFile(path,"utf8");
for(const [name,variant,file] of [["basicConnectivity","basicConnectivityV2","basic-connectivity"],["networkOutage","networkOutageV2","network-outage"],["appDependency","appDependencyV2","app-dependency"]]){
 const from='import {'+name+'} from "./'+file+'";';
 if(!registry.includes(from))throw Error("Unexpected historical registry import: "+name);
 registry=registry.replace(from,'import {'+variant+' as '+name+'} from "./v2-'+file+'";');
}
await writeFile(path,registry);
let browser=await readFile(root+"verification/browser.mjs","utf8");
function swap(old,next){if(!browser.includes(old))throw Error("Missing browser case: "+old);browser=browser.replace(old,next);}
swap('dir="rd4-side-screenshots"','dir="rd4-v2-preview-screenshots"');
swap('await device("Reception workstation","R7");await record("MP2");await configure("Reception access port","Office");','await device("Label workstation","L4 access link");await record("MV22");await configure("L4 administrative link","Enabled");');
swap('await device("Diagnostics console","Diagnostics uplink");await record("RC2");await record("RC3");await configure("Diagnostics → archive","Allow");await change("Archive service","Running");','await device("Reserve circuit router","Reserve circuit");await app("Network map");await click("Inspect Primary circuit router");await record("RV21");await record("RV23");await configure("Remote outbound route","Reserve");assert.ok(await score()<100,"Return path must also be corrected");await change("Gateway return route","Reserve");');
swap('await record("LM2");await record("LM3");await process("Retired public export","Suspend");await configure("Retired export permission","Denied");await change("Catalogue service identity","Catalogue read");await change("Archive synchronization identity","Archive write");await process("Credential broker","Restore");','await record("LV22");await process("Image index","Restore");assert.ok(await score()<100,"Report grant must also be corrected");await configure("Condition report identity","Reports write");');
for(const [a,b] of [['"Print queue service","Stopped"','"Label queue service","Stopped"'],['"Print queue service","Running"','"Label queue service","Running"'],['"Diagnostics → scheduling","Deny"','"Gateway return route","Primary"'],['"Diagnostics → scheduling","Allow"','"Gateway return route","Reserve"'],['process("Credential broker","Suspend")','process("Service identity store","Suspend")'],['process("Credential broker","Restore")','process("Service identity store","Restore")']])swap(a,b);
await writeFile(root+"verification/browser-v2-preview.mjs",browser);
let fixtures=await readFile(root+"test-fixtures.ts","utf8");
function testSwap(old,next){if(!fixtures.includes(old))throw Error("Missing preview fixture case: "+old);fixtures=fixtures.replace(old,next);}
testSwap('device("reception"),link("r7"),...evidence("MP2"),setting("port","Office")','device("label-station"),link("l4"),...evidence("MV22"),setting("link","Enabled")');
testSwap('device("diagnostics"),link("diagnostics-uplink"),...evidence("RC2"),...evidence("RC3"),setting("archive","Allow"),setting("archiveService","Running")','device("primary-router"),device("reserve-router"),link("reserve-core"),...evidence("RV21"),...evidence("RV23"),setting("outbound","Reserve"),setting("returnRoute","Reserve")');
testSwap('...evidence("LM2"),...evidence("LM3"),proc("export","suspend"),setting("export","Denied"),setting("catalogue","Catalogue read"),setting("archive","Archive write"),proc("broker","restore")','...evidence("LV22"),proc("image-index","restore"),setting("reportGrant","Reports write")');
for(const [a,b] of [['setting("print","Stopped"),setting("print","Running")','setting("queue","Stopped"),setting("queue","Running")'],['setting("schedule","Deny"),setting("schedule","Allow")','setting("returnRoute","Primary"),setting("returnRoute","Reserve")'],['proc("broker","suspend"),proc("broker","restore")','proc("identity-store","suspend"),proc("identity-store","restore")']])testSwap(a,b);
await writeFile(root+"test-fixtures.ts",fixtures);
let tests=await readFile(root+"side-jobs.test.ts","utf8");
function replaceTest(old,next){if(!tests.includes(old))throw Error("Missing preview test case: "+old);tests=tests.replace(old,next);}
replaceTest('it("detects retired public export reopening even before other services recover",()=>{\n  const s=begin("side-app-dependency",1),op=proc("broker","restore"),next=perform(s,op);\n  expect(sideHarm(s,next,op).map(x=>x.id)).toContain("side-app-dependency/export-boundary");','it("detects excessive inventory grant and dependent lookup loss",()=>{\n  const s=begin("side-app-dependency",1),op=setting("lookupGrant","Inventory write"),next=perform(s,op);\n  expect(sideHarm(s,next,op).map(x=>x.id)).toContain("side-app-dependency/lookup-scope");');
await writeFile(root+"side-jobs-v2-preview.test.ts",tests);
console.log("Explicit disposable v2 preview registry installed; canonical committed source unchanged.");
