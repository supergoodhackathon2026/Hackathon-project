// Test-only exact mount for the optional completion actions. RD3 owns production navigation.
import {readFile,writeFile} from "node:fs/promises";
if(!process.argv.includes("--test-only"))throw Error("Run only in a disposable CI checkout");
const path="src/main.tsx";
let source=await readFile(path,"utf8");
const old='{training&&<TrainingRoute restart={training.restart} onExit={()=>setTraining(null)}/>}';
const next='{training&&<TrainingRoute restart={training.restart} onExit={()=>setTraining(null)} careerLabel={campaign?"Continue career":"Begin career"} onBeginCareer={()=>{setTraining(null);if(campaign)setScreen(state?.status==="active"?"case":"dashboard");else restart();}} onReturnToMenu={()=>{setTraining(null);setScreen("menu");}}/>}';
if(source.split(old).length!==2)throw Error("Expected exact integrated training mount");
await writeFile(path,source.replace(old,next));
console.log("Optional completion navigation mounted using the existing App routes; no training settlement.");
