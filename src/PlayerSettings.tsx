import type {CampaignMode} from "./economy/policy";
import {useState,useRef,useEffect} from "react";
import {AudioControls} from "./workstation/audio/AudioControls";
import {defaults,type Preferences} from "./preferences";
import {parseBackup,MAX_SAVE_BYTES,type ValidatedSave} from "./saveBackup";
import {money,campaignComplete} from "./game";
type Token={raw:string|null;journal:string;generation:number};
export function PlayerSettings({mode="campaign",preferences,onChange,warning,hasCampaign,exportSave,backupToken,importSave,onClose,onImported}:{mode?:CampaignMode;preferences:Preferences;onChange:(p:Preferences)=>void;warning:string;hasCampaign:boolean;exportSave:()=>string;backupToken:()=>Token;importSave:(v:ValidatedSave,t:Token)=>Promise<void>;onClose:()=>void;onImported:()=>void}){
 const [preview,setPreview]=useState<{save:ValidatedSave;token:Token}|null>(null),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const file=useRef<HTMLInputElement>(null),request=useRef(0),heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{const prior=document.activeElement as HTMLElement|null;heading.current?.focus();return()=>{if(prior?.isConnected)prior.focus();};},[]);
 function download(){try{const raw=exportSave(),url=URL.createObjectURL(new Blob([raw],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=mode==="developer"?"help-desk-developer-save.json":"night-shift-save.json";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus("Save exported. Keep the JSON file somewhere safe.");}catch(e){setStatus(e instanceof Error?e.message:"Export failed.");}}
 async function read(f:File|undefined){
  const id=++request.current;setPreview(null);setStatus("");if(!f)return;
  setBusy(true);
  try{if(f.size>MAX_SAVE_BYTES)throw Error("Save exceeds the 2 MiB limit.");const token=backupToken();const save=parseBackup(await f.text(),mode);if(id===request.current)setPreview({save,token});}
  catch(e){if(id===request.current)setStatus(e instanceof Error?e.message:"Save could not be read.");}
  finally{if(id===request.current)setBusy(false);if(file.current)file.current.value="";}
 }
 async function confirm(){if(!preview||busy)return;setBusy(true);try{await importSave(preview.save,preview.token);setPreview(null);onImported();}catch(e){setStatus(e instanceof Error?e.message:"Import failed.");setPreview(null);}finally{setBusy(false);}}
 return <section className="panel player-settings" aria-label="Settings and saves"><h1 ref={heading} tabIndex={-1}>Settings &amp; saves</h1><p>Campaign work time is paused here. Your current assignment stays intact.</p>
 <fieldset disabled={busy}><legend>Preferences</legend>
 <AudioControls settings={preferences.audio} onChange={audio=>onChange({...preferences,audio})}/>
 <label><input type="checkbox" checked={preferences.reducedMotion} onChange={e=>onChange({...preferences,reducedMotion:e.target.checked})}/> Reduce motion (also honors system setting)</label>
 <label>Default monitor view <select value={preferences.defaultView} onChange={e=>onChange({...preferences,defaultView:e.target.value==="expanded"?"expanded":"seated"})}><option value="seated">Normal seated view</option><option value="expanded">Expanded computer</option></select></label>
 <label><input type="checkbox" checked={preferences.interactiveTutorial} onChange={e=>onChange({...preferences,interactiveTutorial:e.target.checked})}/> Offer interactive tutorial</label>
 <label><input type="checkbox" checked={preferences.contextualGuidance} onChange={e=>onChange({...preferences,contextualGuidance:e.target.checked})}/> Contextual guidance</label>
 <button type="button" onClick={()=>onChange({...defaults,audio:{...defaults.audio}})}>Restore defaults</button></fieldset>
 {warning&&<p role="status">{warning}</p>}
 <section aria-label="Local save backup"><h2>{mode==="developer"?"Developer Mode backup":"Save backup"}</h2><p>Export your campaign history to a local JSON file. Import validates the entire history before replacement. Preferences are stored separately.</p>
 <div className="actions"><button disabled={!hasCampaign||busy} onClick={download}>Export Save</button><label>Import Save <input ref={file} disabled={busy} type="file" accept=".json,application/json" onChange={e=>void read(e.target.files?.[0])}/></label></div>
 {preview&&<section className="panel" aria-label="Import preview"><h3>Review imported campaign</h3><dl><dt>Save schema</dt><dd>{preview.save.sourceVersion}</dd><dt>Economy</dt><dd>{preview.save.state.economyVersion??1}</dd><dt>Career</dt><dd>{preview.save.state.career}</dd><dt>Balance</dt><dd>{money(preview.save.state.balance)}</dd><dt>{preview.save.state.puzzle?"Advancement credits":"Completed jobs"}</dt><dd>{preview.save.state.puzzle?Object.keys(preview.save.state.puzzle.credits).length:preview.save.state.completed.length} / 7</dd><dt>Assignment</dt><dd>{preview.save.state.activeJobId??"None"}</dd><dt>Progress</dt><dd>{preview.save.state.balance<=0?"Bankruptcy":campaignComplete(preview.save.state)?"Campaign complete":preview.save.state.status}</dd></dl><p>Replacing progress overwrites the current local campaign. Export it first if you want to keep it.</p><div className="actions"><button className="primary" disabled={busy} onClick={()=>void confirm()}>Confirm import and replace</button><button disabled={busy} onClick={()=>{setPreview(null);setStatus("Import cancelled. Current campaign unchanged.");}}>Cancel import</button></div></section>}
 <p role="status">{status}</p></section><button disabled={busy} onClick={onClose}>Return to previous screen</button></section>;
}
