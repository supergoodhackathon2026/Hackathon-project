import { useEffect, useRef, useState } from "react";
import { type Action } from "./game";
import { key, newCampaign, readCampaign, restore, recordAction, type Campaign } from "./save";

import { startWorkClock } from "./workClock";

export function useCampaign(playing: boolean) {
  const [loaded] = useState(readCampaign);
  const [campaign, setCampaign] = useState(loaded.campaign);
  const current = useRef(campaign);
  const volatile = useRef(false);
  const [warning, warn] = useState(loaded.warning);
  function show(value: Campaign | null) {
    current.current = value;
    setCampaign(value);
  }
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return;
      const saved = readCampaign();
      volatile.current = false;
      show(saved.campaign);
      warn(saved.warning);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  async function update(action: Action | "reset") {
    const expectedId = campaign?.id;
    function apply(): boolean {
      const stored = readCampaign();
      const previous = volatile.current ? current.current : stored.campaign;
      if (previous?.id !== expectedId) {
        show(previous);
        warn("Campaign changed in another tab. Review the current state.");
        return false;
      }
      let next: Campaign;
      if (action === "reset") next = newCampaign();
      else {
        if (!previous) return false;
        const state = restore(previous);
        // Two visible windows can propose partially overlapping play time.
        const event = action.type === "work" && action.from < state.workTime
          ? { ...action, from: state.workTime } : action;
        next = recordAction(previous, state, event);
        if (next === previous) {
          show(previous);
          return false;
        }

      }
      try {
        localStorage.setItem(key, JSON.stringify(next));
        volatile.current = false;
        warn("");
      } catch {
        volatile.current = true;
        warn("Storage unavailable. Your campaign will last for this tab only.");
      }
      show(next);
      return true;
    }
    return navigator.locks ? await navigator.locks.request(key, apply) : apply();
  }
  const state = campaign ? restore(campaign) : null;
  const running = playing && !!state && state.balance > 0 && state.assistants.some(worker => worker.task);
  const dispatch = useRef(update);
  useEffect(() => { dispatch.current = update; });
  useEffect(() => {
    if (!running) return;
    let stop: (() => void) | undefined;
    function visibility() {
      stop?.();
      if (document.visibilityState !== "visible" || !current.current) return;
      const start = restore(current.current).workTime;
      stop = startWorkClock(start, (from, to) => {
        if (document.visibilityState === "visible")
          void dispatch.current({ type: "work", from, to });
      });
    }
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => { stop?.(); document.removeEventListener("visibilitychange", visibility); };
  }, [running, campaign?.id]);
  return {
    campaign,
    state,
    update,
    warning,
    readCurrent:()=>current.current?{campaignId:current.current.id,state:restore(current.current)}:null,
  };
}
