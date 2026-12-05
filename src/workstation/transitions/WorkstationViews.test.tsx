import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {WorkstationViews,requestedWorkstationView} from './WorkstationViews';
describe('controlled workstation views',()=>{
  it('emits only requested view changes',()=>{
    const change=vi.fn();
    expect(requestedWorkstationView('office','office',change)).toBe(false);
    expect(requestedWorkstationView('office','seated',change)).toBe(true);
    expect(requestedWorkstationView('seated','expanded',change)).toBe(true);
    expect(change.mock.calls).toEqual([['seated'],['expanded']]);
  });
  it('keeps both supplied content trees mounted in the office view',()=>{
    const html=renderToStaticMarkup(<WorkstationViews view="office" onViewChange={()=>{}} officeContent={<button>Equip item</button>}><button>Live tool</button></WorkstationViews>);
    expect(html).toContain('Equip item');
    expect(html).toContain('Live tool');
    expect(html).toContain('aria-label="Computer workstation" hidden=""');
    expect(html).toContain('aria-pressed="true">Office management');
  });
  it('controls expanded scene and hides the office panel',()=>{
    const html=renderToStaticMarkup(<WorkstationViews view="expanded" onViewChange={()=>{}} officeContent={<p>Office</p>}><input aria-label="Live evidence" /></WorkstationViews>);
    expect(html).toContain('data-expanded="true"');
    expect(html).toContain('aria-label="Office management" hidden=""');
    expect(html).toContain('Return to desk view');
  });
});
