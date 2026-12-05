import type { ReactNode } from 'react';
import './workstation-desktop.css';

export interface DesktopApplication {
  id: string;
  title: string;
  description: string;
  available: boolean;
  unavailableReason?: string;
  category?: string;
}
export interface DesktopObjective {
  id: string;
  title: string;
  achieved: boolean;
  feedback?: string;
}
export interface DesktopJob {
  title: string;
  status: 'available' | 'active' | 'result';
  objectives: readonly DesktopObjective[];
}
export interface WorkstationDesktopProps {
  applications: readonly DesktopApplication[];
  activeApplicationId: string | null;
  onApplicationChange: (id: string | null) => void;
  job?: DesktopJob;
  homeContent?: ReactNode;
  /** Actual controlled tool component, supplied by RD3. */
  children?: ReactNode;
  verification?: ReactNode;
  hints?: ReactNode;
  documentation?: ReactNode;
  completion?: ReactNode;
}

export function availableApplication(applications: readonly DesktopApplication[], id: string | null) {
  return id === null ? undefined : applications.find(app => app.id === id && app.available);
}
/** Reject unavailable or unknown applications even if called outside a button. */
export function requestDesktopApplication(applications: readonly DesktopApplication[],
    id: string | null, onChange: (id: string | null) => void): boolean {
  if (id !== null && !availableApplication(applications, id)) return false;
  onChange(id);
  return true;
}

/** Pure presentation: parent owns route, job and tool progress. */
export function WorkstationDesktop({
  applications, activeApplicationId, onApplicationChange, job, homeContent, children,
  verification, hints, documentation, completion
}: WorkstationDesktopProps) {
  const active = availableApplication(applications, activeApplicationId);
  const achieved = job?.objectives.filter(objective => objective.achieved).length ?? 0;
  const choose = (id: string | null) => requestDesktopApplication(applications, id, onApplicationChange);
  return <div className="ws-desktop">
    <header className="wsd-header">
      <div><small>SECURITY OPERATIONS</small><strong>{active?.title ?? 'Workstation home'}</strong></div>
      <div className="wsd-header-state"><span className="wsd-indicator" /> Local simulation
        {job && <span className="wsd-job-status">{job.status === 'active' ? 'Job active' : job.status === 'result' ? 'Report ready' : 'Assignments available'}</span>}
      </div>
    </header>
    <div className="wsd-layout">
      <nav className="wsd-nav" aria-label="Workstation applications">
        <button type="button" className="wsd-app" aria-current={!active ? 'page' : undefined} onClick={() => choose(null)}>
          <span className="wsd-app-icon" aria-hidden="true">⌂</span><span><strong>Desktop</strong><small>Client inbox & assignments</small></span>
        </button>
        <div className="wsd-nav-label">APPLICATIONS</div>
        {applications.map((app, index) => <div className="wsd-nav-entry" key={app.id}>
          <button type="button" className="wsd-app" disabled={!app.available}
            aria-current={active?.id === app.id ? 'page' : undefined}
            aria-describedby={!app.available ? 'wsd-lock-' + index : undefined}
            onClick={() => choose(app.id)}>
            <span className="wsd-app-icon" aria-hidden="true">{app.title.trim().slice(0,2).toUpperCase() || '–'}</span>
            <span><strong>{app.title}</strong><small>{app.category ?? (app.available ? 'Security tool' : 'Unavailable')}</small></span>
          </button>
          {!app.available && <small id={'wsd-lock-' + index} className="wsd-lock">{app.unavailableReason ?? 'Not available for this assignment'}</small>}
        </div>)}
      </nav>
      <section className="wsd-workspace" aria-label="Active application">
        {active ? <><div className="wsd-app-heading"><h2>{active.title}</h2><p>{active.description}</p></div>{children}</>
          : <>{activeApplicationId !== null && <p role="status">The requested application is unavailable.</p>}{homeContent ?? <p>Select an available security application to begin.</p>}</>}
        {job?.status === 'result' && completion && <section className="wsd-panel" aria-label="Completion summary">{completion}</section>}
      </section>
      <aside className="wsd-context" aria-label="Job context">
        {job && <section className="wsd-panel"><h2>Current assignment</h2><strong>{job.title}</strong>
          <p className="wsd-count">{achieved} / {job.objectives.length} objectives verified</p>
          {job.objectives.length > 0 && <progress aria-label="Verified objectives" value={achieved} max={job.objectives.length} />}
          <ul className="wsd-objectives">{job.objectives.map(objective => <li key={objective.id}>
            <span aria-hidden="true" className={objective.achieved ? 'wsd-done' : 'wsd-pending'}>{objective.achieved ? '✓' : '○'}</span>
            <span>{objective.title}<small>{objective.achieved ? 'Verified' : 'Pending'}{objective.feedback ? ' · ' + objective.feedback : ''}</small></span>
          </li>)}</ul></section>}
        {verification && <section className="wsd-panel" aria-label="Verification"><h2>Verification</h2>{verification}</section>}
        {hints && <section className="wsd-panel" aria-label="Hints"><h2>Hints</h2>{hints}</section>}
        {documentation && <section className="wsd-panel" aria-label="Documentation"><h2>Documentation</h2>{documentation}</section>}
      </aside>
    </div>
    <footer className="wsd-footer">TRAINING ENVIRONMENT <span>Fictional data · offline workstation</span></footer>
  </div>;
}
