import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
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
  /** Optional operations feedback; legacy callers keep their existing display. */
  verificationStatus?: 'unverified' | 'verified' | 'attention' | 'invalidated';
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
  /** Optional controlled ticket context and assistant entry supplied by owners. */
  assistance?: ReactNode;
  /** Optional validated attempt/scenario scope for transient per-application scroll. */
  readingScope?: string;
  /** Opt in only for operations that do not already supply primary guidance. */
  showGeneralDirection?: boolean;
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

function ApplicationIcon({ application }: { application?: DesktopApplication }) {
  const kind=application ? (application.id+' '+application.title+' '+(application.category??'')).toLowerCase() : 'home';
  const path=kind==='home' ? <><path d="M3 10 12 3l9 7v10H3z"/><path d="M9 20v-7h6v7"/></>
    : /network|topology|connection/.test(kind) ? <><rect x="9" y="2" width="6" height="5" rx="1"/><path d="M12 7v5M5 12h14M5 12v5m14-5v5"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/></>
    : /account|identity|permission/.test(kind) ? <><circle cx="12" cy="7" r="4"/><path d="M4 21v-3a8 8 0 0 1 16 0v3z"/></>
    : /firewall|policy|security/.test(kind) ? <><path d="m12 2 9 4v6c0 5-6 8-9 10-3-2-9-5-9-10V6z"/><path d="m8 12 3 3 5-6"/></>
    : /process|system|endpoint|patch/.test(kind) ? <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 15h3m3 0h4m-10 3h8"/></>
    : /timeline|incident/.test(kind) ? <><path d="M7 3v18M11 6h10M11 12h7M11 18h10"/><circle cx="7" cy="6" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="7" cy="18" r="2"/></>
    : <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/></>;
  return <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{path}</svg>;
}

/** Pure presentation: parent owns route, job and tool progress. */
export function WorkstationDesktop({
  applications, activeApplicationId, onApplicationChange, job, homeContent, children,
  verification, hints, documentation, completion, assistance, readingScope, showGeneralDirection=false
}: WorkstationDesktopProps) {
  const lockPrefix=useId();
  const workspace=useRef<HTMLElement>(null);
  const objectivePanel=useRef<HTMLElement>(null);
  const fromLauncher=useRef(false);
  function reveal(target:HTMLElement|null){
    if(!target)return;
    target.focus({preventScroll:true});
    // Scroll only the interactive screen; the surrounding room is a fixed camera,
    // not another scroll container. scrollIntoView can move every ancestor.
    const screen=target.closest<HTMLElement>(".ws-screen");
    if(screen){
      const top=screen.scrollTop+target.getBoundingClientRect().top-screen.getBoundingClientRect().top-screen.clientTop;
      screen.scrollTo({top,behavior:"instant"});
    }else target.scrollIntoView({block:"nearest",inline:"nearest"});
  }
  type ScrollPosition={element:HTMLElement;top:number;left:number};
  const positions=useRef(new Map<string,ScrollPosition[]>());
  const lastScope=useRef(readingScope);
  const scrollKey=activeApplicationId??"Desktop";
  // The actual scroll surface may be the monitor, workspace, or document.
  // Only ancestors of the workspace are tracked, never another application's internal state.
  const scrollSurfaces=()=>{
    const elements:HTMLElement[]=[];
    for(let el:HTMLElement|null=workspace.current;el;el=el.parentElement){
      if(el===workspace.current||/(auto|scroll)/.test(getComputedStyle(el).overflowY))elements.push(el);
      if(el.classList.contains("ws-screen"))return elements;
    }
    return elements;
  };
  const remember=()=>{
    if(readingScope)positions.current.set(scrollKey,scrollSurfaces().map(element=>({element,top:element.scrollTop,left:element.scrollLeft})));
  };
  useLayoutEffect(()=>{
    const el=workspace.current;if(!el)return;
    if(lastScope.current!==readingScope){positions.current.clear();lastScope.current=readingScope;}
    const previous=readingScope?positions.current.get(scrollKey):undefined;
    el.scrollTop=0;el.scrollLeft=0;
    const surfaces=scrollSurfaces();
    if(previous)for(const pos of previous)if(surfaces.includes(pos.element)){pos.element.scrollTop=pos.top;pos.element.scrollLeft=pos.left;}
    if(!previous&&fromLauncher.current&&activeApplicationId!==null)reveal(el);
    fromLauncher.current=false;
    // Capture only interactive scroll surfaces, not the physical office camera.
    for(const surface of surfaces)surface.addEventListener("scroll",remember,{passive:true});
    if(!el.closest(".ws-screen"))window.addEventListener("scroll",remember,{passive:true});
    return ()=>{for(const surface of surfaces)surface.removeEventListener("scroll",remember);window.removeEventListener("scroll",remember);};
  },[activeApplicationId,readingScope]);
  const active = availableApplication(applications, activeApplicationId);
  const achieved = job?.objectives.filter(objective => objective.verificationStatus ? objective.verificationStatus === 'verified' : objective.achieved).length ?? 0;
  const records = applications.filter(app=>app.title.toLowerCase()==="client records");
  const tools = applications.filter(app=>!records.includes(app)&&!/^(verify & file|supervisor hints)$/i.test(app.title));
  const finalTools = applications.filter(app=>!records.includes(app)&&!tools.includes(app));
  const concernCount=job?.objectives.filter(o=>o.verificationStatus==="attention"||o.verificationStatus==="invalidated").length??0;
  const direction=!active||records.includes(active)?"Read the ticket and client records before changing anything.":finalTools.includes(active)&&active.title==="Verify & file"?"Check the current configuration and review the results before filing.":"Inspect the available evidence; preserve legitimate services and verify your changes.";
  const choose = (id: string | null) => {
    remember();
    fromLauncher.current=id!==activeApplicationId;
    return requestDesktopApplication(applications,id,onApplicationChange);
  };
  return <div className="ws-desktop">
    <header className="wsd-header">
      <div><small>SECURITY OPERATIONS</small><strong>{active?.title ?? 'Workstation home'}</strong></div>
      <div className="wsd-header-state"><span className="wsd-indicator" /> Local simulation
        {job && <span className="wsd-job-status">{job.status === 'active' ? 'Job active' : job.status === 'result' ? 'Report ready' : 'Assignments available'}</span>}
      </div>
    </header>
    {job&&<div className="wsd-ticket-top"><div><small>Current assignment</small><strong>{job.title}</strong></div><button type="button" className="wsd-count wsd-objective-jump" onClick={()=>reveal(objectivePanel.current)}>{achieved} / {job.objectives.length} objectives verified{concernCount>0&&<span className="wsd-concern"> · {concernCount} need attention</span>}<small> View checks</small></button></div>}
    {documentation&&<section className="wsd-documentation" aria-label="Documentation">{showGeneralDirection&&<p className="wsd-direction"><strong>Next step:</strong> {direction}</p>}{documentation}</section>}
    <div className="wsd-layout">
      <nav className="wsd-nav" aria-label="Workstation applications">
        <button type="button" className="wsd-app" data-guide-key="app:Desktop" aria-current={!active ? 'page' : undefined} onClick={() => choose(null)}>
          <span className="wsd-app-icon" aria-hidden="true"><ApplicationIcon /></span><span><strong>Desktop</strong><small>Client inbox & assignments</small></span>
        </button>
        {records.length>0&&<div className="wsd-nav-group wsd-records">{records.map((app) => <div className="wsd-nav-entry" key={app.id}>
          <button type="button" className="wsd-app" data-guide-key={"app:"+app.id} disabled={!app.available}
            aria-current={active?.id === app.id ? 'page' : undefined}
            aria-describedby={!app.available ? lockPrefix + '-lock-' + applications.indexOf(app) : undefined}
            onClick={() => choose(app.id)}>
            <span className="wsd-app-icon" aria-hidden="true"><ApplicationIcon application={app} /></span>
            <span><strong>{app.title}</strong><small>{app.category ?? (app.available ? 'Security tool' : 'Unavailable')}</small></span>
          </button>
          {!app.available && <small id={lockPrefix + '-lock-' + applications.indexOf(app)} className="wsd-lock">{app.unavailableReason ?? 'Not available for this assignment'}</small>}
        </div>)}</div>}
        {tools.length>0&&<div className="wsd-nav-group"><div className="wsd-nav-label">INVESTIGATION</div>{tools.map((app) => <div className="wsd-nav-entry" key={app.id}>
          <button type="button" className="wsd-app" data-guide-key={"app:"+app.id} disabled={!app.available}
            aria-current={active?.id === app.id ? 'page' : undefined}
            aria-describedby={!app.available ? lockPrefix + '-lock-' + applications.indexOf(app) : undefined}
            onClick={() => choose(app.id)}>
            <span className="wsd-app-icon" aria-hidden="true"><ApplicationIcon application={app} /></span>
            <span><strong>{app.title}</strong><small>{app.category ?? (app.available ? 'Security tool' : 'Unavailable')}</small></span>
          </button>
          {!app.available && <small id={lockPrefix + '-lock-' + applications.indexOf(app)} className="wsd-lock">{app.unavailableReason ?? 'Not available for this assignment'}</small>}
        </div>)}</div>}
        {finalTools.length>0&&<div className="wsd-nav-group"><div className="wsd-nav-label">VERIFY &amp; SUPPORT</div>{finalTools.map((app) => <div className="wsd-nav-entry" key={app.id}>
          <button type="button" className="wsd-app" data-guide-key={"app:"+app.id} disabled={!app.available}
            aria-current={active?.id === app.id ? 'page' : undefined}
            aria-describedby={!app.available ? lockPrefix + '-lock-' + applications.indexOf(app) : undefined}
            onClick={() => choose(app.id)}>
            <span className="wsd-app-icon" aria-hidden="true"><ApplicationIcon application={app} /></span>
            <span><strong>{app.title}</strong><small>{app.category ?? (app.available ? 'Security tool' : 'Unavailable')}</small></span>
          </button>
          {!app.available && <small id={lockPrefix + '-lock-' + applications.indexOf(app)} className="wsd-lock">{app.unavailableReason ?? 'Not available for this assignment'}</small>}
        </div>)}</div>}
      </nav>
      <section ref={workspace} tabIndex={-1} className="wsd-workspace" aria-label="Active application">
        {active ? <><div className="wsd-app-heading"><h2>{active.title}</h2><p>{active.description}</p></div>{children}</>
          : <>{activeApplicationId !== null && <p role="status">The requested application is unavailable.</p>}{homeContent ?? <p>Select an available security application to begin.</p>}</>}
        {job?.status === 'result' && completion && <section className="wsd-panel" aria-label="Completion summary">{completion}</section>}
      </section>
      <aside className="wsd-context" aria-label="Job context">
        {job && <section ref={objectivePanel} tabIndex={-1} className="wsd-panel wsd-checks" aria-label="Objective checks"><h2>Objective checks ({achieved}/{job.objectives.length}){concernCount>0&&<span className="wsd-concern"> · attention required</span>}</h2><button type="button" className="wsd-back-to-tool" onClick={()=>reveal(workspace.current)}>Back to active tool</button>
          {job.objectives.length > 0 && <progress aria-label="Verified objectives" value={achieved} max={job.objectives.length} />}
          <ul className="wsd-objectives">{job.objectives.map(objective => {
            const status=objective.verificationStatus;
            const verified=status ? status==='verified' : objective.achieved;
            const warning=status==='attention'||status==='invalidated';
            const label=status==='verified'?'Verified successfully':status==='unverified'?'Not yet verified':status==='attention'?'Needs attention':status==='invalidated'?'Previously verified — recheck required':verified?'Verified':'Pending';
            return <li key={objective.id} data-verification={status}>
              <span aria-hidden="true" className={verified?'wsd-done':warning?'wsd-attention':'wsd-pending'}>{verified?'✓':warning?'!':'○'}</span>
              <span>{objective.title}<small>{label}{objective.feedback ? ' · ' + objective.feedback : ''}</small></span>
            </li>;
          })}</ul></section>}
        {verification && <section className="wsd-panel" aria-label="Verification"><h2>Verification</h2>{verification}</section>}
        {hints && <section className="wsd-panel" aria-label="Hints"><h2>Hints</h2>{hints}</section>}
        {assistance&&<section className="wsd-panel" aria-label="Assistant delegation">{assistance}</section>}
      </aside>
    </div>
    <footer className="wsd-footer">TRAINING ENVIRONMENT <span>Fictional data · offline workstation</span></footer>
  </div>;
}
