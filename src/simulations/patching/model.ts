export interface Patch { id: string; version: string; approved: boolean; note: string }
export interface Device { id: string; name: string; software: string; version: string; vulnerability: string; required: string | null; patches: Patch[] }
export interface Hint { text: string; cost: number }
export interface JobConfig { devices: Device[]; hints: Hint[]; reward: number; penalty: number }
export interface Progress { inspected: string[]; installed: Record<string,string>; verified: string[]; mistakes: number; hints: number; submitted: boolean; feedback: string }
export type Action = { type: 'inspect' | 'verify'; device: string } | { type: 'patch'; device: string; patch: string } | { type: 'hint' | 'submit' }
export interface Completion { complete: boolean; secured: number; total: number; score: number; reward: number; hintCost: number }
const stable = (version: string): Patch => ({id:'stable',version,approved:true,note:'Approved security release'})
const beta: Patch = {id:'beta',version:'Preview',approved:false,note:'Unapproved preview; compatibility risk'}
export const job: JobConfig = {
 devices:[
 {id:'desk',name:'Reception PC',software:'LedgerDesk',version:'2.1',vulnerability:'2.1 permits unauthorized document access; fixed in 2.2.',required:'stable',patches:[stable('2.2'),beta]},
 {id:'server',name:'Inventory server',software:'StockHub',version:'4.0',vulnerability:'4.0 has an authentication flaw; fixed in 4.1.',required:'stable',patches:[stable('4.1'),beta]},
 {id:'office',name:'Manager laptop',software:'MailDesk',version:'3.2',vulnerability:'No known vulnerability in installed version. Optional feature update only.',required:null,patches:[{id:'feature',version:'3.3',approved:true,note:'Feature-only release'},beta]}
 ],
 hints:[{text:'Compare installed versions with the security advisories.',cost:10},{text:'Only deploy approved security releases, not feature updates.',cost:20},{text:'Reception and inventory need remediation; the manager laptop is already secure.',cost:30},{text:'Install stable 2.2 on Reception and stable 4.1 on Inventory. Leave Manager unchanged. Verify all three.',cost:40}],
 reward:300,penalty:25
}
export function initialState(): Progress {return {inspected:[],installed:{},verified:[],mistakes:0,hints:0,submitted:false,feedback:'Inspect each device.'}}
export function secured(d:Device,s:Progress):boolean {return d.required===null ? !s.installed[d.id] : s.installed[d.id]===d.required}
export function evaluate(c:JobConfig,s:Progress):Completion {
 const count=c.devices.filter(d=>secured(d,s)&&s.verified.includes(d.id)).length;
 const complete=count===c.devices.length;
 return {complete,secured:count,total:c.devices.length,score:Math.max(0,Math.round(100*count/c.devices.length)-10*s.mistakes),reward:complete?Math.max(0,c.reward-c.penalty*s.mistakes):0,hintCost:c.hints.slice(0,s.hints).reduce((a,h)=>a+h.cost,0)}
}
export function act(c:JobConfig,s:Progress,a:Action):Progress {
 if(s.submitted)return s;
 if(a.type==='hint'){const h=c.hints[s.hints];return h?{...s,hints:s.hints+1,feedback:h.text}:{...s,feedback:'No hints remaining.'}}
 if(a.type==='submit'){return evaluate(c,s).complete?{...s,submitted:true,feedback:'All devices verified. Job complete.'}:{...s,feedback:'Remediate and verify every device first.'}}
 if(!('device' in a))return s;
 const d=c.devices.find(x=>x.id===a.device);if(!d)return {...s,feedback:'Unknown device.'};
 if(a.type==='inspect')return {...s,inspected:[...new Set([...s.inspected,d.id])],feedback:d.vulnerability};
 if(!s.inspected.includes(d.id))return {...s,feedback:'Inspect this device first.'};
 if(a.type==='verify')return secured(d,s)?{...s,verified:[...new Set([...s.verified,d.id])],feedback:'Verification passed.'}:{...s,feedback:'Verification failed: security update required.'};
 if(a.type!=='patch')return s;
 const p=d.patches.find(x=>x.id===a.patch);
 if(!p||!p.approved||p.id!==d.required)return {...s,mistakes:s.mistakes+1,feedback:'Deployment rejected: unnecessary, unknown or incompatible patch. Penalty recorded.'};
 if(s.installed[d.id]===p.id)return {...s,feedback:'Patch already installed.'};
 return {...s,installed:{...s.installed,[d.id]:p.id},verified:s.verified.filter(x=>x!==d.id),feedback:'Installation successful. Verify device.'};
}
