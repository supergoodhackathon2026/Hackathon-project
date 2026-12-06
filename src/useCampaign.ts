import type {CampaignMode} from "./economy/policy";
import { useEffect, useRef, useState } from "react";
import { type Action } from "./game";
import { storageKey, newCampaign, readCampaign, restore, recordAction, type Campaign } from "./save";

import {parseBackup,serializeBackup,type ValidatedSave} from "./saveBackup";
import { startWorkClock } from "./workClock";

export function useCampaign(playing: boolean,mode:CampaignMode="campaign") {
  const key=storageKey(mode);
  const [loaded] = useState(()=>readCampaign(mode));
  const [campaign, setCampaign] = useState(loaded.campaign);
  const current = useRef(campaign);
  const volatile = useRef(false);
  const generation=useRef(0);
  const playingRef=useRef(playing);playingRef.current=playing;
  const [warning, warn] = useState(loaded.warning);
  function show(value: Campaign | null) {
    current.current = value;
    setCampaign(value);
  }
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return;
      generation.current++;
      const saved = readCampaign(mode);
      volatile.current = false;
      show(saved.campaign);
      warn(saved.warning);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  async function update(action: Action | "reset") {
    const expectedId = campaign?.id,expectedGeneration=generation.current;
    function apply(): boolean {
      if(generation.current!==expectedGeneration||(action!=="reset"&&action.type==="work"&&!playingRef.current))return false;
      const stored = readCampaign(mode);
      const previous = volatile.current ? current.current : stored.campaign;
      if (previous?.id !== expectedId) {
        show(previous);
        warn("Campaign changed in another tab. Review the current state.");
        return false;
      }
      let next: Campaign;
      if (action === "reset"){next = newCampaign(4,mode);generation.current++;}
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
  // Capture both the current in-memory journal and actual persisted bytes.
  // Replacing an imported journal is transactional: no volatile fallback on failure.
  function backupToken(){
    try{return {raw:localStorage.getItem(key),journal:JSON.stringify(current.current),generation:generation.current};}
    catch{throw Error("Local storage is unavailable. Import cannot safely replace progress.");}
  }
  async function importSave(candidate:ValidatedSave,expected:ReturnType<typeof backupToken>){
    const next=parseBackup(serializeBackup(candidate.campaign),mode).campaign;
    function apply(){
      const now=backupToken();
      if(now.raw!==expected.raw||now.journal!==expected.journal||now.generation!==expected.generation)throw Error("Campaign changed after preview. Select the file again before replacing progress.");
      try{localStorage.setItem(key,JSON.stringify(next));}catch{throw Error("Could not save imported progress. Your current campaign was preserved.");}
      generation.current++;volatile.current=false;show(next);warn("");
    }
    if(navigator.locks)await navigator.locks.request(key,apply);else apply();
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
    warning,backupToken,importSave,
    exportSave:()=>{if(!current.current)throw Error("No campaign to export.");return serializeBackup(current.current);},
    readCurrent:()=>current.current?{campaignId:current.current.id,state:restore(current.current)}:null,
  };
}
