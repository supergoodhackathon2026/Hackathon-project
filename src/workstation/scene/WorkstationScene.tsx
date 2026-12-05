import type { CSSProperties, ReactNode } from 'react';
import './workstation-scene.css';

export type WorkstationMaterial = 'laminate' | 'walnut' | 'oak' | 'carbon' | 'white';
export type WorkstationLighting = 'neutral' | 'warm' | 'cool';
export interface WorkstationPlaque {
  id: string;
  label: string;
  /** Normalized coordinates within the visible wall rail; not saved by the scene. */
  x: number;
  y: number;
}
export interface WorkstationAppearance {
  desk?: WorkstationMaterial;
  lighting?: WorkstationLighting;
  monitor?: 'standard' | 'premium' | 'ultrawide' | 'amber';
  computer?: 'classic' | 'neon' | 'retro';
  chair?: 'mesh' | 'leather' | 'violet';
  wall?: 'slate' | 'sage' | 'midnight';
  decoration?: 'plants' | 'lamp' | 'books';
  plant?: boolean;
  plaques?: readonly WorkstationPlaque[];
}
export interface WorkstationSceneProps {
  children: ReactNode;
  appearance?: WorkstationAppearance;
  /** Parent-controlled readability mode. No route or game state is owned here. */
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}
const clamp = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0.5;

function Keyboard() {
  const rows = [15, 15, 14, 13, 8];
  return <div className="ws-keyboard" aria-hidden="true">
    {rows.map((count, row) => <div className="ws-keyrow" key={row}>
      {Array.from({length: count}, (_, key) => <i key={key} className={row === 4 && key === 3 ? 'ws-space-key' : undefined} />)}
    </div>)}
  </div>;
}

function PlaqueRail({ plaques, right }: { plaques: readonly WorkstationPlaque[]; right: boolean }) {
  const rail=plaques.filter(p => (clamp(p.x)>=0.5)===right);
  return <div className={'ws-wall-rail ws-wall-rail-'+(right?'right':'left')}>
    {rail.map(p=><div className="ws-plaque" key={p.id} style={{
      '--plaque-y':clamp(p.y),'--plaque-x':clamp(clamp(p.x)*2-(right?1:0)),
      '--plaque-height':Math.min(16,76/Math.max(1,rail.length-1))
    } as CSSProperties} title={p.label}><span>{p.label}</span></div>)}
  </div>;
}

/** Presentational, offline-first seated camera. Mount functional React applications as children. */
export function WorkstationScene({ children, appearance = {}, expanded = false, onExpandedChange }: WorkstationSceneProps) {
  const { desk = 'laminate', lighting = 'neutral', monitor = 'standard', computer = 'classic', chair = 'mesh', wall = 'slate', decoration, plant = true, plaques = [] } = appearance;
  return <section className="ws-scene" data-desk={desk} data-lighting={lighting} data-monitor={monitor}
    data-computer={computer} data-chair={chair} data-wall={wall} data-decoration={decoration ?? (plant ? 'plants' : 'none')}
    data-expanded={expanded} aria-label="Cybersecurity workstation">
    <div className="ws-wall" aria-hidden="true">
      <div className="ws-wall-panel" />
      <div className="ws-shelf"><i /><i /><i /><i /></div>
      <PlaqueRail plaques={plaques} right={false}/>
      <PlaqueRail plaques={plaques} right={true}/>
    </div>
    <div className="ws-desk" aria-hidden="true" />
    <div className="ws-monitor-stand" aria-hidden="true"><i /></div>
    <div className="ws-computer" aria-hidden="true"><i /><i /><i /></div>
    {(decoration === 'plants' || (decoration === undefined && plant)) && <div className="ws-plant" aria-hidden="true"><i /><i /><i /><i /><b /></div>}
    {decoration === 'lamp' && <div className="ws-lamp" aria-hidden="true"><i /><b /><em /></div>}
    {decoration === 'books' && <div className="ws-reference-stack" aria-hidden="true"><i /><i /><i /></div>}
    <div className="ws-monitor">
      <div className="ws-screen" role="region" aria-label="Computer display" tabIndex={0}>
        {children}
      </div>
      <div className="ws-monitor-chin" aria-hidden="true"><span>NIGHT SHIFT</span><i /></div>
    </div>
    <div className="ws-chair-edge" aria-hidden="true" />
    <div className="ws-desk-pad" aria-hidden="true" />
    <Keyboard />
    <div className="ws-mouse" aria-hidden="true"><i /></div>
    {onExpandedChange && <button className="ws-expand" type="button" aria-pressed={expanded}
      onClick={() => onExpandedChange(!expanded)}>{expanded ? 'Return to desk view' : 'Expand monitor'}</button>}
  </section>;
}
