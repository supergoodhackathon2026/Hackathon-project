import { maxClockStep } from "./assistants";
import { initial, job, transition, transitionHistorical, type Action } from "./game";
// Keep the storage slot so existing installations can resume their v1 campaign.
// The envelope, not the historical key suffix, defines the actual schema.
export const key = "night-shift.campaign.v1";
export type Campaign = { version: 2; experience?:"operations-v1"; id: string; events: Action[]; legacyWorkThrough?: number };
type LegacyCampaign = { version: 1; id: string; events: Action[] };
export function newCampaign(): Campaign {
  return { version: 2, experience:"operations-v1", id: crypto.randomUUID(), events: [], legacyWorkThrough: 0 };
}
export function migrate(value: unknown): Campaign {
  const c = value as Campaign | LegacyCampaign;
  if (!c || (c.version !== 1 && c.version !== 2) ||
      typeof c.id !== "string" || !c.id || !Array.isArray(c.events))
    throw Error("Unsupported save");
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
  }, initial());
}
export function readCampaign(): { campaign: Campaign | null; warning: string } {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return { campaign: null, warning: "" };
    const campaign = migrate(JSON.parse(raw));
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
