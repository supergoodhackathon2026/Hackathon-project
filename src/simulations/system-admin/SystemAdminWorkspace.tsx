import {ToolEducation,ConceptList} from "../../education/Education";
import { useId, useState } from 'react';
import { inspectProcess, processStatuses, previewProcessAction } from './model';
import type { SystemCatalog, SystemState, ProcessAction } from './model';
import './system-admin.css';

export interface SystemAdminWorkspaceProps {
  catalog: SystemCatalog;
  state: SystemState;
  onAction: (action: ProcessAction) => void;
}

export function SystemAdminWorkspace({ catalog, state, onAction }: SystemAdminWorkspaceProps) {
  const heading = useId();
  const [selected, setSelected] = useState<string | null>(null);
  const statuses = processStatuses(catalog, state);
  const current = catalog.processes.some(p => p.id === selected) ? selected : catalog.processes[0]?.id;
  const inspection = current ? inspectProcess(catalog, state, current) : null;
  const dependencyLinks = (ids: readonly string[]) => ids.length ? <ul className="ns-dependency-list">{ids.map(id => {
    const p = catalog.processes.find(item => item.id === id);
    return <li key={id}><button type="button" onClick={() => setSelected(id)}>{p?.name ?? id}</button><span data-process-status={statuses[id]}>{statuses[id]}</span></li>;
  })}</ul> : <span>None</span>;
  const counts = {running:0,suspended:0,blocked:0};
  for (const p of catalog.processes) counts[statuses[p.id]]++;
  const change = inspection ? {type: inspection.status === 'suspended' ? 'restore' as const : 'suspend' as const, processId: inspection.process.id} : null;
  const impact = change ? previewProcessAction(catalog, state, change) : [];
  return (
    <section className="ns-system-admin" aria-labelledby={heading}>
      <h2 id={heading}>System administration</h2>
      <p>Training environment · Fictional software and services. Changes affect this simulated system only.</p>
      <ToolEducation tool="processes"/>
      <details className="ns-admin-inventory"><summary>Software inventory · {catalog.software.length} products</summary>
      <div className="ns-system-table">
        <table><thead><tr><th>Software</th><th>Version</th><th>Publisher</th><th>Purpose</th></tr></thead>
          <tbody>{catalog.software.map(item => <tr key={item.id}><th scope="row">{item.name}</th><td>{item.version}</td><td>{item.publisher}</td><td>{item.purpose}</td></tr>)}</tbody>
        </table>
      </div>
      </details>
      <h3>Processes</h3>
      <div className="ns-admin-summary" aria-label="Process status totals">
        {(['running','suspended','blocked'] as const).map(status => <span key={status} data-process-status={status}><strong>{counts[status]}</strong> {status}</span>)}
      </div>
      <p className="ns-admin-note">Running means its dependencies are available. Suspended means an operator paused it. Blocked means a required service is unavailable.</p>
      <div className="ns-system-layout">
        <div className="ns-system-processes" aria-label="Process list">
          {catalog.processes.map(process => <button key={process.id} type="button" data-guide-key={"process:"+process.id} aria-pressed={current === process.id} onClick={() => setSelected(process.id)}>
            <span><strong>{process.name}</strong><small style={{display:'block'}}>{process.owner} · {catalog.software.find(s => s.id === process.softwareId)?.name}</small></span><span data-process-status={statuses[process.id]}>{statuses[process.id]}</span>
          </button>)}
        </div>
        {inspection ? <section className="ns-system-inspection" aria-label="Process inspection">
          <h4>{inspection.process.name}</h4>
          <p>{inspection.process.description}</p>
          <section className="ns-admin-impact" aria-label="Action impact preview">
            <h4>{change?.type === 'restore' ? 'Restore' : 'Suspend'} · projected service changes</h4>
            <p>Preview only. No change is applied until you use a process control.</p>
            {impact.length ? <ul>{impact.map(item => <li key={item.id}><strong>{item.name}</strong> · {item.before} → {item.after}</li>)}</ul> : <p>No effective status changes.</p>}
            <p>Explicitly suspended services remain suspended until individually restored. The preview lists every changed process, including indirect dependents; unaffected services are omitted.</p>
          </section>
          <div className="ns-system-actions">
            <button type="button" data-guide-key={'process-suspend:'+inspection.process.id} disabled={inspection.status === 'suspended'} onClick={() => onAction({type:'suspend', processId:inspection.process.id})}>Suspend process</button>
            <button type="button" data-guide-key={'process-restore:'+inspection.process.id} disabled={inspection.status !== 'suspended'} onClick={() => onAction({type:'restore', processId:inspection.process.id})}>Restore process</button>
          </div>
          <dl>
            <dt>Software</dt><dd>{inspection.software.name}</dd>
            <dt>Software purpose</dt><dd>{inspection.software.purpose}</dd>
            <dt>Service identity / owner</dt><dd>{inspection.process.owner}</dd>
            <dt>Status</dt><dd aria-live="polite">{inspection.status}</dd>
            <dt>Depends on</dt><dd>{dependencyLinks(inspection.process.requires)}</dd>
            <dt>Unavailable requirements</dt><dd>{dependencyLinks(inspection.unavailableDependencies)}</dd>
            <dt>Services depending on this process</dt><dd>{dependencyLinks(inspection.dependents)}</dd>
          </dl>
          {inspection.status==='blocked' && <p className="ns-admin-note">This process is not explicitly suspended. Inspect its unavailable requirements; restoring a dependent alone cannot make those requirements available.</p>}
        </section> : <p>Select a process to inspect it.</p>}
      </div>
      <details className="ns-admin-reference"><summary>Administration reference</summary><ConceptList ids={["service-identities","dependencies","containment"]}/></details>
      <p role="status">{catalog.processes.filter(p => statuses[p.id] === 'running').length} of {catalog.processes.length} processes running.</p>
    </section>
  );
}
