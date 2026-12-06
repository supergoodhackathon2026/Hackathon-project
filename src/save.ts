import { policyForEnvelope, policyFor, type EconomyVersion, type CampaignMode } from "./economy/policy";
import { maxClockStep } from "./assistants";
import { initial, job, transition, transitionHistorical, type Action } from "./game";
// Keep the storage slot so existing installations can resume their v1 campaign.
// The envelope, not the historical key suffix, defines the actual schema.
export const key = "night-shift.campaign.v1";
export const developerKey = "night-shift.developer.v1";
export const storageKey=(mode:CampaignMode)=>mode==="developer"?developerKey:key;
type Journal = { experience?:"operations-v1"; id: string; events: Action[]; legacyWorkThrough?: number; activeTimeMs?:number };
export type Campaign = Journal & ({version:2;economyVersion?:1;rulesVersion?:never}|{version:3;economyVersion:2;rulesVersion?:never}|{version:4;economyVersion:3;rulesVersion:2}|{version:5;economyVersion:4;rulesVersion:2;scenarioVersion:1|2;mode:CampaignMode});
export const campaignScenarioVersion=(c:Campaign):1|2=>c.version===5?c.scenarioVersion:1;
export const campaignMode=(c:Campaign):CampaignMode=>c.version===5?c.mode:"campaign";
export const validActiveTime=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
export function sameProgress(a:Campaign|null,b:Campaign|null){if(!a||!b)return a===b;const {activeTimeMs:_a,...x}=a,{activeTimeMs:_b,...y}=b;return JSON.stringify(x)===JSON.stringify(y);}
type LegacyCampaign = { version: 1; id: string; events: Action[] };
export function newCampaign(economyVersion:EconomyVersion=2,mode:CampaignMode="campaign",scenarioVersion:1|2=1): Campaign {
  policyFor(economyVersion);
  if(scenarioVersion!==1&&!(scenarioVersion===2&&economyVersion===4))throw Error("Unsupported scenario version");
  if(mode==="developer"&&economyVersion!==4)throw Error("Developer mode requires economy v4");
  const common:Journal={experience:"operations-v1",id:crypto.randomUUID(),events:[],legacyWorkThrough:0};
  return economyVersion===4?{...common,version:5,economyVersion:4,rulesVersion:2,scenarioVersion,mode,...(mode==="campaign"?{activeTimeMs:0}:{})}:economyVersion===3?{...common,version:4,economyVersion:3,rulesVersion:2}:economyVersion===2?{...common,version:3,economyVersion:2}:{...common,version:2};
}
export function migrate(value: unknown): Campaign {
  const c = value as Campaign | LegacyCampaign;
  if (!c || (c.version !== 1 && c.version !== 2 && c.version !== 3 && c.version !== 4 && c.version !== 5) ||
      typeof c.id !== "string" || !c.id || !Array.isArray(c.events))
    throw Error("Unsupported save");
  policyForEnvelope(c);
  if((c.version===1&&Object.hasOwn(c,"activeTimeMs"))||("activeTimeMs" in c&&(!validActiveTime(c.activeTimeMs)||(c.version===5&&c.mode==="developer"))))throw Error("Invalid active campaign time");
  if(c.version===3||c.version===4||c.version===5){
    if(c.experience!=="operations-v1" || c.legacyWorkThrough!==0)throw Error("Invalid revised campaign envelope");
    return c;
  }
  if (c.version === 2) {
    if (c.legacyWorkThrough !== undefined) {
      if (!Number.isSafeInteger(c.legacyWorkThrough) || c.legacyWorkThrough < 0 || c.legacyWorkThrough > c.events.length)
        throw Error("Invalid historical replay boundary");
      return c;
    }
    const advanced = c.events.findIndex(a => a?.type === "start" && ["university-061","ai-073"].includes(a.jobId ?? ""));
    return { ...c, legacyWorkThrough: advanced < 0 ? c.events.length : advanced };
  }
  // V1 contained only Northline. Never reinterpret its events as another job.
  return { version: 2, id: c.id, legacyWorkThrough: c.events.length, events: c.events.map(action => {
    if (!action || typeof action !== "object" || "jobId" in action)
      throw Error("Invalid legacy action");
    return { ...action, jobId: job.id };
  }) };
}
export function restore(value: unknown) {
  const c = migrate(value);
  return c.events.reduce((state, action, index) => {
    const next = index < (c.legacyWorkThrough ?? 0) ? transitionHistorical(state, action) : transition(state, action);
    if (next === state) throw Error("Invalid saved action");
    return next;
  }, initial(policyForEnvelope(c).version,campaignMode(c),campaignScenarioVersion(c)));
}
export function readCampaign(mode:CampaignMode="campaign"): { campaign: Campaign | null; warning: string } {
  try {
    const raw = localStorage.getItem(storageKey(mode));
    if (raw === null) return { campaign: null, warning: "" };
    const campaign = migrate(JSON.parse(raw));
    if(campaignMode(campaign)!==mode)throw Error("Wrong save mode");
    restore(campaign);
    return { campaign, warning: "" };
  } catch {
    return { campaign: null, warning:
      "Local save unavailable or unreadable. Start a new campaign to continue." };
  }
}

// Retain purchase and settlement boundaries. Replace the trailing progress
// window between them so journal growth follows completed jobs, not UI ticks.
export function recordAction(campaign: Campaign, state: ReturnType<typeof initial>, action: Action): Campaign {
  if(campaignScenarioVersion(campaign)!==(state.scenarioVersion??1)||campaignMode(campaign)!==(state.mode??"campaign")||policyForEnvelope(campaign).version!==(state.economyVersion??1))throw Error("Mismatched economy journal");
  const next = transition(state, action);
  if (next === state) return campaign;
  campaign = migrate(campaign);
  const last = campaign.events.at(-1);
  if (campaign.events.length > (campaign.legacyWorkThrough ?? 0) && action.type === "work" && last?.type === "work" && last.to === action.from &&
      action.to - last.from <= maxClockStep && next.ledger === state.ledger) {
    return { ...campaign, events: [...campaign.events.slice(0, -1), { ...action, from: last.from }] };
  }
  return { ...campaign, events: [...campaign.events, action] };
}
