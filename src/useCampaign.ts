import type {CampaignMode} from "./economy/policy";
import { useEffect, useRef, useState } from "react";
import { type Action } from "./game";
import {executeAssistantAssignment} from "./puzzle/execute-assistant";
import type {DelegationAction} from "./puzzle/delegation";
import { storageKey, newCampaign, readCampaign, restore, recordAction, sameProgress, type Campaign } from "./save";

import {parseBackup,serializeBackup,type ValidatedSave} from "./saveBackup";
import {startActiveClock} from "./activeClock";
import { startWorkClock } from "./workClock";

export function useCampaign(playing: boolean,mode:CampaignMode="campaign",active=false) {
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
      const saved = readCampaign(mode);
      if(!sameProgress(current.current,saved.campaign))generation.current++;
      volatile.current = false;
      show(saved.campaign);
      warn(saved.warning);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  async function update(action: Action | "reset",executeAssignment=false) {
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
      if (action === "reset"){next = newCampaign(4,mode,2);generation.current++;}
      else {
        if (!previous) return false;
        const state = restore(previous);
        // Two visible windows can propose partially overlapping play time.
        const event = action.type === "work" && action.from < state.workTime
          ? { ...action, from: state.workTime } : action;
        next = executeAssignment && (event.type==="assignAssistantTask"||event.type==="completeAssistantTask")
          ? executeAssistantAssignment(previous,state,event) : recordAction(previous, state, event);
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
  function matchingToken(a:ReturnType<typeof backupToken>,b:ReturnType<typeof backupToken>){
    if(a.generation!==b.generation)return false;
    try{return sameProgress(JSON.parse(a.journal),JSON.parse(b.journal))&&sameProgress(a.raw===null?null:JSON.parse(a.raw),b.raw===null?null:JSON.parse(b.raw));}catch{return false;}
  }
  async function importSave(candidate:ValidatedSave,expected:ReturnType<typeof backupToken>){
    const next=parseBackup(serializeBackup(candidate.campaign),mode).campaign;
    function apply(){
      const now=backupToken();
      if(!matchingToken(now,expected))throw Error("Campaign changed after preview. Select the file again before replacing progress.");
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
  useEffect(()=>{
    if(mode!=="campaign"||!active||!campaign||!state||state.balance<=0||!navigator.locks)return;
    const id=campaign.id;let alive=true;
    const stop=startActiveClock(key+"/active-time",delta=>{
      void navigator.locks.request(key,()=>{
        if(!alive)return;
        const previous=volatile.current?current.current:readCampaign(mode).campaign;
        if(!previous||previous.id!==id||restore(previous).balance<=0)return;
        const total=(previous.activeTimeMs??0)+delta;
        if(!Number.isSafeInteger(total))return;
        const next={...previous,activeTimeMs:total};
        try{localStorage.setItem(key,JSON.stringify(next));volatile.current=false;show(next);}catch{/* Timing is best effort; do not overwrite progress on failure. */}
      });
    });
    return ()=>{alive=false;stop();};
  },[mode,active,campaign?.id,state?.balance===0]);
  return {
    campaign,
    state,
    update,
    executeAssistantTask:(action:DelegationAction)=>update(action,true),
    warning,backupToken,importSave,
    exportSave:()=>{if(!current.current)throw Error("No campaign to export.");return serializeBackup(current.current);},
    readCurrent:()=>current.current?{campaignId:current.current.id,state:restore(current.current)}:null,
  };
}
