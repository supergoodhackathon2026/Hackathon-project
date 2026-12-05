import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WorkstationScene } from './WorkstationScene';
import { WorkstationScenePreview } from './WorkstationScenePreview';

describe('controlled workstation scene', () => {
  it('renders actual React monitor children and an accessible display region', () => {
    const html = renderToStaticMarkup(<WorkstationScene><button>Investigate</button></WorkstationScene>);
    expect(html).toContain('aria-label="Computer display"');
    expect(html).toContain('<button>Investigate</button>');
    expect(html).toContain('class="ws-keyboard"');
    expect(html).toContain('data-expanded="false"');
    expect(html).not.toContain('Expand monitor');
  });
  it('reflects controlled appearance and expansion without inventing state', () => {
    const html = renderToStaticMarkup(<WorkstationScene expanded onExpandedChange={() => {}}
      appearance={{desk:'oak',lighting:'cool',monitor:'premium',plant:false,
        plaques:[{id:'a',label:'Senior Analyst',x:2,y:2}]}}>
      <input aria-label="Evidence search" />
    </WorkstationScene>);
    expect(html).toContain('data-desk="oak"');
    expect(html).toContain('data-lighting="cool"');
    expect(html).toContain('data-monitor="premium"');
    expect(html).toContain('data-expanded="true"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('Return to desk view');
    expect(html).toContain('Senior Analyst');
    expect(html).toContain('--plaque-y:1');
    expect(html).not.toContain('class="ws-plant"');
    expect(html).toContain('aria-label="Evidence search"');
  });
  it('provides an isolated fixture with real form controls', () => {
    const html = renderToStaticMarkup(<WorkstationScenePreview />);
    expect(html).toContain('Investigation notes');
    expect(html).toContain('Verify fixture');
    expect(html).toContain('Awaiting verification.');
    expect(html).toContain('Preview fixture');
  });
});
