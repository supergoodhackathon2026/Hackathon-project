import { useId, useState } from 'react';
import { inspectProcess, processStatuses } from './model';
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
  const current = selected ?? catalog.processes[0]?.id;
  const inspection = current ? inspectProcess(catalog, state, current) : null;
  const names = (ids: readonly string[]) => ids.map(id => catalog.processes.find(p => p.id === id)?.name ?? id).join(', ') || 'None';
  return (
    <section className="ns-system-admin" aria-labelledby={heading}>
      <h2 id={heading}>System administration</h2>
      <p>Training environment · Fictional software and services. Changes affect this simulated system only.</p>
      <h3>Software inventory</h3>
      <div className="ns-system-table">
        <table><thead><tr><th>Software</th><th>Version</th><th>Publisher</th><th>Purpose</th></tr></thead>
          <tbody>{catalog.software.map(item => <tr key={item.id}><th scope="row">{item.name}</th><td>{item.version}</td><td>{item.publisher}</td><td>{item.purpose}</td></tr>)}</tbody>
        </table>
      </div>
      <h3>Processes</h3>
      <div className="ns-system-layout">
        <div className="ns-system-processes" aria-label="Process list">
          {catalog.processes.map(process => <button key={process.id} type="button" aria-pressed={current === process.id} onClick={() => setSelected(process.id)}>
            <span>{process.name}</span><span>{statuses[process.id]}</span>
          </button>)}
        </div>
        {inspection ? <section className="ns-system-inspection" aria-label="Process inspection">
          <h4>{inspection.process.name}</h4>
          <p>{inspection.process.description}</p>
          <dl>
            <dt>Software</dt><dd>{inspection.software.name}</dd>
            <dt>Service owner</dt><dd>{inspection.process.owner}</dd>
            <dt>Status</dt><dd aria-live="polite">{inspection.status}</dd>
            <dt>Requires</dt><dd>{names(inspection.process.requires)}</dd>
            <dt>Unavailable dependencies</dt><dd>{names(inspection.unavailableDependencies)}</dd>
            <dt>Direct dependents</dt><dd>{names(inspection.dependents)}</dd>
          </dl>
          <p>Suspension pauses this process. Dependent services may become blocked until their requirements are available again.</p>
          <div className="ns-system-actions">
            <button type="button" disabled={inspection.status === 'suspended'} onClick={() => onAction({type:'suspend', processId:inspection.process.id})}>Suspend process</button>
            <button type="button" disabled={inspection.status !== 'suspended'} onClick={() => onAction({type:'restore', processId:inspection.process.id})}>Restore process</button>
          </div>
        </section> : <p>Select a process to inspect it.</p>}
      </div>
      <p role="status">{catalog.processes.filter(p => statuses[p.id] === 'running').length} of {catalog.processes.length} processes running.</p>
    </section>
  );
}
