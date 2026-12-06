import type {SideJobId} from "../puzzle/rules";
// Values are selected once per campaign, never globally switched during replay.
export const jobIds = ["nd-014","network-021","personal-033","breach-047","patching-052","university-061","ai-073"] as const;
export type JobId = typeof jobIds[number];
export type EconomyVersion = 1 | 2 | 3 | 4;
export type CampaignMode = "campaign" | "developer";
export type JobPrices = Readonly<{reward:number; hints:readonly [number,number,number,number]; operationsHints?:readonly [number,number,number]; partialRate:number; failureRate:number; patchPenalty?:number}>;
export type EmployeePrices = Readonly<{cost:number;seconds:number}>;
export type CompanyPrices = Readonly<{baseBps:number;bonusBpsPerReputation:number}>;
export type EconomyPolicy = Readonly<{
 version:EconomyVersion; startingBalance:number; jobs:Readonly<Record<JobId,JobPrices> & Partial<Record<SideJobId,JobPrices>>>;
 cosmetics:Readonly<Record<string,number>>; employees:Readonly<Record<"kit"|"dev",EmployeePrices>>;
 assistantRewardFraction:number; difficultyFactors:Readonly<Record<string,number>>;
 companies:Readonly<Record<"fieldstone"|"silverline"|"summit",CompanyPrices>>;
}>;
const job=(reward:number,hints:JobPrices["hints"],operationsHints?:JobPrices["operationsHints"],patchPenalty?:number):JobPrices=>({reward,hints,operationsHints,partialRate:.35,failureRate:.30,patchPenalty});
const factors=Object.freeze({Beginner:1,Developing:1.25});
function freeze<T>(value:T):T {
 if(value!==null && typeof value==="object"){for(const child of Object.values(value))freeze(child);Object.freeze(value)}
 return value;
}
export const historicalPolicy:EconomyPolicy=freeze({
 version:1,startingBalance:1000,
 jobs:{
 "nd-014":job(400,[25,40,65,100],[25,40,65]),
 "network-021":job(550,[35,60,90,130],[35,60,90]),
 "personal-033":job(800,[50,85,125,180],[50,85,125]),
 "breach-047":job(1100,[70,110,160,230],[70,110,160]),
 "patching-052":job(1200,[80,120,160,200],undefined,120),
 "university-061":job(1600,[110,160,240,320],[110,160,240]),
 "ai-073":job(2100,[140,210,300,400],[140,210,300]),
 },
 cosmetics:{"desk-oak":80,"desk-carbon":120,"desk-white":150,"computer-classic":60,"computer-neon":110,"computer-retro":130,"monitor-studio":70,"monitor-ultrawide":140,"monitor-amber":125,"chair-mesh":65,"chair-leather":135,"chair-violet":115,"wall-slate":90,"wall-sage":100,"wall-midnight":145,"decor-plants":35,"decor-lamp":55,"decor-books":40},
 employees:{kit:{cost:250,seconds:60},dev:{cost:600,seconds:40}},assistantRewardFraction:.10,difficultyFactors:factors,
 companies:{fieldstone:{baseBps:10500,bonusBpsPerReputation:20},silverline:{baseBps:11500,bonusBpsPerReputation:30},summit:{baseBps:12500,bonusBpsPerReputation:40}}
});
export const revisedPolicy:EconomyPolicy=freeze({
 version:2,startingBalance:1000,
 jobs:{
 "nd-014":job(300,[20,40,70,110],[20,45,110]),
 "network-021":job(420,[30,55,90,145],[30,65,145]),
 "personal-033":job(600,[40,75,120,190],[40,85,190]),
 "breach-047":job(800,[55,100,155,250],[55,115,250]),
 "patching-052":job(950,[65,120,185,290],undefined,95),
 "university-061":job(1250,[80,145,220,350],[80,165,350]),
 "ai-073":job(1600,[100,180,270,430],[100,205,430]),
 },
 cosmetics:{"desk-oak":80,"desk-carbon":550,"desk-white":1850,"computer-classic":60,"computer-neon":850,"computer-retro":600,"monitor-studio":70,"monitor-ultrawide":2200,"monitor-amber":750,"chair-mesh":65,"chair-leather":1700,"chair-violet":500,"wall-slate":90,"wall-sage":350,"wall-midnight":1400,"decor-plants":35,"decor-lamp":180,"decor-books":120},
 employees:{kit:{cost:500,seconds:65},dev:{cost:850,seconds:45}},assistantRewardFraction:.11,difficultyFactors:factors,
 companies:{fieldstone:{baseBps:10250,bonusBpsPerReputation:5},silverline:{baseBps:10750,bonusBpsPerReputation:10},summit:{baseBps:11250,bonusBpsPerReputation:15}}
});
// Puzzle economy is separate; the historical objects above are immutable.
const puzzlePrice=(p:JobPrices):JobPrices=>({...p,failureRate:.15});
export const puzzlePolicy:EconomyPolicy=freeze({
 ...revisedPolicy,version:3,
 jobs:{
  ...Object.fromEntries(jobIds.map(id=>[id,puzzlePrice(revisedPolicy.jobs[id])])) as Record<JobId,JobPrices>,
  "patching-052":{...puzzlePrice(revisedPolicy.jobs["patching-052"]),patchPenalty:0},
  "side-account-recovery":puzzlePrice(job(260,[15,30,55,85],[15,35,85])),
  "side-basic-connectivity":puzzlePrice(job(320,[20,40,70,110],[20,50,110])),
  "side-folder-permissions":puzzlePrice(job(460,[30,60,95,150],[30,70,150])),
  "side-service-configuration":{...puzzlePrice(job(700,[45,85,135,215],[45,95,215])),patchPenalty:0},
  "side-network-outage":puzzlePrice(job(1000,[65,120,185,290],[65,140,290])),
  "side-app-dependency":puzzlePrice(job(1250,[80,145,220,350],[80,165,350])),
 },
 employees:{kit:{cost:180,seconds:65},dev:{cost:350,seconds:45}},
 assistantRewardFraction:0
});
// Owner-approved prices; all previous policy objects stay immutable.
const helpDeskPrice=(p:JobPrices,intern=false):JobPrices=>({...p,failureRate:.10,...(intern?{hints:[10,20,35,55] as const,operationsHints:[10,25,55] as const}:{})});
export const helpDeskPolicy:EconomyPolicy=freeze({
 ...puzzlePolicy,version:4,startingBalance:200,
 jobs:Object.fromEntries(Object.entries(puzzlePolicy.jobs).map(([id,p])=>[id,helpDeskPrice(p!,["nd-014","network-021","side-account-recovery","side-basic-connectivity"].includes(id))])) as EconomyPolicy["jobs"],
 employees:{kit:{cost:1000,seconds:65},dev:{cost:2000,seconds:45}}
});
export function policyFor(version:unknown):EconomyPolicy {
 if(version===1)return historicalPolicy;
 if(version===2)return revisedPolicy;
 if(version===3)return puzzlePolicy;
 if(version===4)return helpDeskPolicy;
 throw Error("Unsupported economy policy");
}
// RD3: keep legacy envelopes v1/v2; use v3 with mandatory economyVersion:2
// for new campaigns. Older builds reject v3 rather than silently misprice it.
export function policyForEnvelope(value:unknown):EconomyPolicy {
 if(!value||typeof value!=="object")throw Error("Invalid economy envelope");
 const e=value as {version?:unknown;economyVersion?:unknown;rulesVersion?:unknown;scenarioVersion?:unknown;mode?:unknown};
 if(e.version===5&&e.economyVersion===4&&e.rulesVersion===2&&(e.scenarioVersion===1||e.scenarioVersion===2)&&(e.mode==="campaign"||e.mode==="developer"))return helpDeskPolicy;
 if(e.mode!==undefined||e.scenarioVersion!==undefined)throw Error("Unsupported campaign mode/scenario envelope");
 if(e.version===4&&e.economyVersion===3&&e.rulesVersion===2)return puzzlePolicy;
 if(e.rulesVersion!==undefined)throw Error("Unsupported campaign rules envelope");
 if((e.version===1||e.version===2)&&(e.economyVersion===undefined||e.economyVersion===1))return historicalPolicy;
 if(e.version===3&&e.economyVersion===2)return revisedPolicy;
 throw Error("Unsupported economy envelope");
}
export function pricesFor(policy:EconomyPolicy,id:string):JobPrices {
 if(!Object.prototype.hasOwnProperty.call(policy.jobs,id))throw Error("Unknown job price: "+id);
 const entry=policy.jobs[id as JobId|SideJobId];
 if(!entry)throw Error("Unknown job price: "+id);
 return entry;
}
export function priceOfHint(policy:EconomyPolicy,id:string,index:number,operations:boolean):number {
 const p=pricesFor(policy,id);
 const prices=operations?p.operationsHints:p.hints;
 if(!prices||!Number.isInteger(index)||index<0||index>=prices.length)throw Error("Invalid hint index");
 return prices[index];
}
