import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LayoutFixture, isLayoutId, layoutApplications } from './LayoutFixture';

describe('workstation layout examples',()=>{
  it('provides four explicitly read-only layout applications',()=>{
    expect(layoutApplications).toHaveLength(4);
    for(const app of layoutApplications){
      expect(isLayoutId(app.id)).toBe(true);
      expect(renderToStaticMarkup(<LayoutFixture id={app.id}/>)).toContain('Layout preview only');
    }
    expect(isLayoutId('network')).toBe(false);
    expect(isLayoutId(null)).toBe(false);
  });
  it('uses accessible actual table, timeline and topology markup',()=>{
    expect(renderToStaticMarkup(<LayoutFixture id="layout-firewall"/>)).toContain('<table');
    expect(renderToStaticMarkup(<LayoutFixture id="layout-process"/>)).toContain('Example processes and permissions');
    expect(renderToStaticMarkup(<LayoutFixture id="layout-timeline"/>)).toContain('Example incident timeline');
    expect(renderToStaticMarkup(<LayoutFixture id="layout-network"/>)).toContain('role="img"');
  });
});
