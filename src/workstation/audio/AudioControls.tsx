import { useEffect, useRef, useState } from 'react';
import { createWorkstationAudio, normalizeAudioSettings, SOUND_LABELS, type AudioSettings, type WorkstationAudio, type WorkstationSound } from './workstationAudio';
import './audio.css';
/** Controlled settings. Parent owns persistence if desired; this panel never stores it. */
export function AudioControls({settings,onChange}:{settings:AudioSettings;onChange:(settings:AudioSettings)=>void}){
 const s=normalizeAudioSettings(settings);
 return <fieldset className="wsi-audio"><legend>Audio settings</legend>
  <label><input type="checkbox" checked={s.muted} onChange={e=>onChange({...s,muted:e.target.checked})}/> Master mute</label>
  <label>Master volume <input aria-label="Master volume" type="range" min="0" max="100" value={Math.round(s.masterVolume*100)} onChange={e=>onChange({...s,masterVolume:Number(e.target.value)/100})}/><output>{Math.round(s.masterVolume*100)}%</output></label>
  <label>Sound-effect volume <input aria-label="Sound-effect volume" type="range" min="0" max="100" value={Math.round(s.effectVolume*100)} onChange={e=>onChange({...s,effectVolume:Number(e.target.value)/100})}/><output>{Math.round(s.effectVolume*100)}%</output></label>
  <label><input type="checkbox" checked={s.ambientEnabled} onChange={e=>onChange({...s,ambientEnabled:e.target.checked})}/> Ambient audio</label>
 </fieldset>;
}
/** Preview only. Explicit user gesture unlocks browser audio; errors remain nonblocking. */
export function AudioPreview({settings,onChange}:{settings:AudioSettings;onChange:(settings:AudioSettings)=>void}){
 const engine=useRef<WorkstationAudio|null>(null),[status,setStatus]=useState('Audio not initialized');
 useEffect(()=>{engine.current?.setSettings(settings)},[settings]);
 useEffect(()=>()=>{engine.current?.dispose();engine.current=null},[]);
 async function enable(){if(!engine.current)engine.current=createWorkstationAudio(settings);const ready=await engine.current.unlock();setStatus(ready?'Audio ready':'Audio unavailable — gameplay unaffected');}
 function play(sound:WorkstationSound){setStatus(engine.current?.play(sound)?'Playing '+SOUND_LABELS[sound]:'Sound not played — enable audio and unmute');}
 return <section className="wsi-audio-preview" aria-label="Sound design preview"><h2>Local sound design</h2><p>Demonstration only. Sounds are synthesized locally; nothing plays until enabled by you.</p><AudioControls settings={settings} onChange={onChange}/><button type="button" onClick={()=>void enable()}>Enable preview audio</button><p role="status">{status}</p><div className="wsi-sound-buttons">{(Object.keys(SOUND_LABELS) as WorkstationSound[]).map(sound=><button type="button" key={sound} onClick={()=>play(sound)}>{SOUND_LABELS[sound]}</button>)}</div></section>;
}
