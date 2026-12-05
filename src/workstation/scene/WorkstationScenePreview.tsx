import { useState } from 'react';
import { WorkstationScene, type WorkstationAppearance } from './WorkstationScene';

const sample: WorkstationAppearance = {
  desk: 'walnut', lighting: 'warm', monitor: 'premium', plant: true,
  plaques: [{id:'fixture-intern',label:'Intern',x:0.1,y:0.2},{id:'fixture-junior',label:'Junior',x:0.9,y:0.3}]
};

/** Isolated functional fixture; not registered as an application route. */
export function WorkstationScenePreview() {
  const [expanded, setExpanded] = useState(false);
  const [notes, setNotes] = useState('');
  const [verified, setVerified] = useState(false);
  return <WorkstationScene appearance={sample} expanded={expanded} onExpandedChange={setExpanded}>
    <div style={{padding:'1rem',maxWidth:'64rem',margin:'auto'}}>
      <h1>Incident workspace</h1>
      <p>Preview fixture — no actual job or campaign state.</p>
      <label htmlFor="ws-preview-notes">Investigation notes</label>
      <textarea id="ws-preview-notes" style={{display:'block',width:'100%',minHeight:'6rem'}}
        value={notes} onChange={event => setNotes(event.target.value)} />
      <button type="button" onClick={() => setVerified(notes.trim().length > 0)}>Verify fixture</button>
      <p role="status">{verified ? 'Fixture notes verified.' : 'Awaiting verification.'}</p>
      <div style={{minHeight:'35vh'}}><h2>Evidence</h2><p>Local simulated evidence placeholder.</p></div>
    </div>
  </WorkstationScene>;
}
