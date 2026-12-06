// Apply only in a disposable CI checkout. RD3 owns production navigation.
import {readFile,writeFile} from "node:fs/promises";
if(!process.argv.includes("--test-only"))throw Error("Run only in a disposable CI checkout");
const path="src/main.tsx";
let source=await readFile(path,"utf8");
function replace(a,b){if(source.split(a).length!==2)throw Error("Missing unique baseline mount: "+a);source=source.replace(a,b);}
replace('import { useState } from "react";','import { useState } from "react";\nimport {TrainingEntryContext,TrainingEntry,TrainingRoute} from "./simulations/training/TrainingRoute";');
replace('  const { state, campaign, update, warning, readCurrent } = useCampaign(screen !== "menu");','  const [training,setTraining]=useState<{restart:boolean}|null>(null);\n  const { state, campaign, update, warning, readCurrent } = useCampaign(screen !== "menu" && !training);');
replace('  return (\n    <>','  if(training)return <main><TrainingRoute restart={training.restart} onExit={()=>setTraining(null)} /></main>;\n  return (\n    <TrainingEntryContext.Provider value={restart=>setTraining({restart:!!restart})}>');
replace('    </>\n  );\n}\ncreateRoot','    </TrainingEntryContext.Provider>\n  );\n}\ncreateRoot');
replace('              </div>\n            </section>\n            <aside className="dossier">','              </div>\n              <TrainingEntry/>\n            </section>\n            <aside className="dossier">');
replace('                </header>\n                <dl className="stats">','                </header>\n                <TrainingEntry/>\n                <dl className="stats">');
await writeFile(path,source);
// Existing hands-on campaign's old instructional wizard assertions are replaced
// by the new dedicated browser test; keep all real job/career assertions.
const browserPath="scripts/hands-on-browser.mjs";
let browser=await readFile(browserPath,"utf8");
const begin=browser.indexOf(' // Optional introductory guide:');
const end=browser.indexOf(' const inbox=',begin);
if(begin<0||end<0)throw Error("Missing historical tutorial test block");
browser=browser.slice(0,begin)+` // The interactive training has separate actual-route browser verification.
 const tutorial=page.getByRole("region",{name:"Optional beginner tutorial"});
 await visible(tutorial);
 const tutorialMounted=true;
 if(await btn("Skip tutorial").count())await click("Skip tutorial");
`+browser.slice(end);
browser=browser.replace('await visible(btn("Open beginner tutorial"));assert.equal(await btn("Start tutorial").count(),0);','await visible(page.getByRole("region",{name:"Optional beginner tutorial"}));assert.equal(await btn("Start tutorial").count(),0);');
await writeFile(browserPath,browser);
console.log("Mounted isolated practice route; campaign work clock suspended while training is active.");
