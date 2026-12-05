import { useEffect, useRef, useState } from "react";
import { transition, type Action } from "./game";
import { key, newCampaign, readCampaign, restore, type Campaign } from "./save";

export function useCampaign() {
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
    function apply() {
      const stored = readCampaign();
      const previous = volatile.current ? current.current : stored.campaign;
      if (previous?.id !== expectedId) {
        show(previous);
        warn("Campaign changed in another tab. Review the current state.");
        return;
      }
      let next: Campaign;
      if (action === "reset") next = newCampaign();
      else {
        if (!previous) return;
        const state = restore(previous);
        if (transition(state, action) === state) {
          show(previous);
          return;
        }
        next = { ...previous, events: [...previous.events, action] };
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
    }
    if (navigator.locks) await navigator.locks.request(key, apply);
    else apply();
  }
  return {
    campaign,
    state: campaign ? restore(campaign) : null,
    update,
    warning,
  };
}
