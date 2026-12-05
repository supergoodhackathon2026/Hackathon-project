import { initial, transition, type Action } from "./game";
export const key = "night-shift.campaign.v1";
export type Campaign = { version: 1; id: string; events: Action[] };
export function newCampaign(): Campaign {
  return { version: 1, id: crypto.randomUUID(), events: [] };
}
export function restore(c: Campaign) {
  if (
    !c ||
    c.version !== 1 ||
    typeof c.id !== "string" ||
    !Array.isArray(c.events)
  )
    throw Error("Unsupported save");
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
    const campaign = JSON.parse(raw) as Campaign;
    restore(campaign);
    return { campaign, warning: "" };
  } catch {
    return {
      campaign: null,
      warning:
        "Local save unavailable or unreadable. Start a new campaign to continue.",
    };
  }
}
