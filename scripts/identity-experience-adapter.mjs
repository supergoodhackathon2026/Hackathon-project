// Test-only adapter mount for the exact manually tested baseline. No committed
// shared OperationsDesk edit: RD3 owns the shared presentation integration.
import {readFile,writeFile} from "node:fs/promises";
if(!process.argv.includes("--test-only"))throw Error("Use --test-only in an isolated CI checkout. RD3 owns production wiring.");
const path="src/operations/OperationsDesk.tsx";
let source=await readFile(path,"utf8");
function replace(old,next){
  if(source.split(old).length!==2)throw Error("Expected exactly one baseline adapter anchor: "+old);
  source=source.replace(old,next);
}
replace('import {IdentityDesk} from "../simulations/identity/IdentityDesk";',
'import {IdentityDesk} from "../simulations/identity/IdentityDesk";\nimport {FirstJobGuide,ApplicationAccessPanel} from "../simulations/identity/IdentityExperience";');
replace('homeContent={<ClientCommunications tickets={[ticket]} selectedId={id} onSelect={()=>{}} onOpen={()=>open(c.tools[0])} openLabel="Launch tools"/>}>',
'homeContent={<>{id==="nd-014"&&<FirstJobGuide/>}<ClientCommunications tickets={[ticket]} selectedId={id} onSelect={()=>{}} onOpen={()=>open(c.tools[0])} openLabel="Launch tools"/></>}>');
replace('    {app && c.tools.includes(app)&&!["Identity desk","Network map","Process manager","Evidence vault"].includes(app)&&<section>',
'    {app==="Application grants"&&id==="personal-033"&&<ApplicationAccessPanel fields={c.settings} settings={s.settings} feedback={s.message} disabled={pending} onChange={(key,value)=>void edit({tool:"settings",key,value})}/>}\n    {app && c.tools.includes(app)&&!["Identity desk","Network map","Process manager","Evidence vault","Application grants"].includes(app)&&<section>');
await writeFile(path,source);
console.log("Test-only identity adapters mounted in existing OperationsDesk presentation. No runtime, registry, navigation, save or economy changes.");
