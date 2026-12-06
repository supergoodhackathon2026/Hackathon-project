import {recordStatus} from "./EvidenceWorkstation";
import {settingEffect,settingGroup,type IncidentSetting} from "./IncidentContainment";
import type {EvidenceRecord,EvidenceState} from "./evidence";
import "./evidence.css";

export type IncidentVerification = {id:string;title:string;status:"unverified"|"verified"|"attention"|"invalidated"};
export type IncidentSummaryProps = {
  records:readonly EvidenceRecord[];
  evidence:EvidenceState;
  timeline:readonly string[];
  fields:Readonly<Record<string,IncidentSetting>>;
  settings:Readonly<Record<string,string>>;
  verification:readonly IncidentVerification[];
  finalVerified:boolean;
};
/** Current runtime-supplied facts; not an evaluation, settlement or historical action log. */
export function IncidentSummary({records,evidence,timeline,fields,settings,verification,finalVerified}:IncidentSummaryProps){
  const lookup=(id:string)=>records.find(r=>r.id===id);
  const concerns=verification.filter(v=>v.status!=="verified");
  return <section className="ir-evidence" aria-label="Incident summary">
    <header><h2>Investigation summary</h2><p>{evidence.preserved.length} preserved records · {timeline.length} reconstructed events. {finalVerified?"Final verification recorded.":"Current final verification required."}</p></header>
    <div className="ir-summary-grid"><section className="ir-detail"><h3>Reconstructed chronology</h3>
      {timeline.length?<ol>{timeline.map(id=>{const r=lookup(id);return <li key={id}>{r?.time??"Unknown time"} UTC · {id} · {r?.title??"Missing record"}</li>})}</ol>:<p>No reconstructed events.</p>}
    </section>
    <section className="ir-detail"><h3>Evidence preserved</h3>
      {evidence.preserved.length?<ul>{evidence.preserved.map(({id})=><li key={id}>{id} · {lookup(id)?.title??"Missing record"} · {recordStatus(records,evidence,id)}</li>)}</ul>:<p>No preserved snapshots.</p>}
    </section>
    {["Containment status","Service availability"].map((title,i)=><section className="ir-detail" key={title}><h3>{title}</h3>
      <dl>{Object.entries(fields).filter(([key])=>(settingGroup(key)==="Service continuity")===(i===1)).map(([key,f])=><div key={key}><dt>{f.label} · {settings[key]??"Unknown"}</dt><dd>{settingEffect(key,settings[key]??"")}</dd></div>)}</dl>
    </section>)}
    </div><section className="ir-detail"><h3>Outstanding concerns</h3>
      {concerns.length?<ul>{concerns.map(v=><li key={v.id}>{v.title} — {v.status==="unverified"?"Not yet verified":v.status==="invalidated"?"Recheck required":"Needs attention"}</li>)}</ul>:<p>No outstanding concerns in the supplied objective checks.</p>}
      <p>Preserve evidence before changing systems; distinguish confirmed events from blocked attempts and confirm essential services remain available. Reverify before filing.</p>
    </section>
  </section>;
}
