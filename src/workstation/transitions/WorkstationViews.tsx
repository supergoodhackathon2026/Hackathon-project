import { useEffect, useRef, type ReactNode } from 'react';
import { WorkstationScene, type WorkstationAppearance } from '../scene/WorkstationScene';
import './workstation-transitions.css';

export type WorkstationView = 'office' | 'seated' | 'expanded';
export interface WorkstationViewsProps {
  view: WorkstationView;
  onViewChange: (view: WorkstationView) => void;
  appearance?: WorkstationAppearance;
  /** Wider office customization content controlled by RD3. */
  officeContent: ReactNode;
  /** Live desktop/tool content. Kept mounted even while office is shown. */
  children: ReactNode;
}
const labels: Record<WorkstationView,string> = {office:'Office management',seated:'Return to workstation',expanded:'Expand computer'};
export function requestedWorkstationView(current: WorkstationView, target: WorkstationView,
    onChange: (view: WorkstationView)=>void) {
  if (current===target) return false;
  onChange(target);
  return true;
}
/** Controlled view presentation only; no navigation, save or settlement authority. */
export function WorkstationViews({view,onViewChange,appearance,officeContent,children}: WorkstationViewsProps) {
  const office=view==='office';
  const previous=useRef(view);
  const toolbar=useRef<HTMLElement>(null);
  useEffect(()=>{
    if(previous.current===view)return;
    previous.current=view;
    toolbar.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({preventScroll:true});
  },[view]);
  const choose=(target:WorkstationView)=>requestedWorkstationView(view,target,onViewChange);
  return <div className="ws-views" data-view={view}>
    <nav ref={toolbar} className="wsv-toolbar" aria-label="Workstation view">
      {(['office','seated','expanded'] as const).map(target=><button key={target} type="button"
        aria-pressed={view===target} onClick={()=>choose(target)}>{labels[target]}</button>)}
      <span>{office?'Office customization':view==='expanded'?'Expanded computer':'Seated workstation'}</span>
    </nav>
    <section className="wsv-panel wsv-office" aria-label="Office management" hidden={!office}>
      <div className="wsv-office-decor" aria-hidden="true" data-desk={appearance?.desk??'oak'}
        data-wall={appearance?.wall??'slate'} data-lighting={appearance?.lighting??'neutral'}>
        <div className="wsv-wide-wall" /><div className="wsv-wide-table" />
        <div className="wsv-wide-monitor"><i /></div><div className="wsv-wide-chair" data-chair={appearance?.chair??'mesh'} />
      </div>
      <div className="wsv-office-content">{officeContent}</div>
    </section>
    <section className="wsv-panel wsv-computer" aria-label="Computer workstation" hidden={office}>
      <WorkstationScene appearance={appearance} expanded={view==='expanded'}
        onExpandedChange={expanded=>choose(expanded?'expanded':'seated')}>{children}</WorkstationScene>
    </section>
  </div>;
}
