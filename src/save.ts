import { initial, job, transition, type Action } from "./game";
// Keep the storage slot so existing installations can resume their v1 campaign.
// The envelope, not the historical key suffix, defines the actual schema.
export const key = "night-shift.campaign.v1";
export type Campaign = { version: 2; id: string; events: Action[] };
type LegacyCampaign = { version: 1; id: string; events: Action[] };
export function newCampaign(): Campaign {
  return { version: 2, id: crypto.randomUUID(), events: [] };
}
export function migrate(value: unknown): Campaign {
  const c = value as Campaign | LegacyCampaign;
  if (!c || (c.version !== 1 && c.version !== 2) ||
      typeof c.id !== "string" || !c.id || !Array.isArray(c.events))
    throw Error("Unsupported save");
  if (c.version === 2) return c;
  // V1 contained only Northline. Never reinterpret its events as another job.
  return { version: 2, id: c.id, events: c.events.map(action => {
    if (!action || typeof action !== "object" || "jobId" in action)
      throw Error("Invalid legacy action");
    return { ...action, jobId: job.id };
  }) };
}
export function restore(value: unknown) {
  const c = migrate(value);
  return c.events.reduce((state, action) => {
    const next = transition(state, action);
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
