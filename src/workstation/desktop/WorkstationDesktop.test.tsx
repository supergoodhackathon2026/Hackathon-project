import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { WorkstationDesktop, requestDesktopApplication, type DesktopApplication } from './WorkstationDesktop';
const apps: DesktopApplication[] = [
  {id:'logs',title:'Authentication logs',description:'Inspect events',available:true},
  {id:'firewall',title:'Firewall',description:'Rules',available:false,unavailableReason:'Requires another assignment'}
];
describe('workstation desktop controlled interface', () => {
  it('selects only available apps or home', () => {
    const change=vi.fn();
    expect(requestDesktopApplication(apps,'logs',change)).toBe(true);
    expect(requestDesktopApplication(apps,'firewall',change)).toBe(false);
    expect(requestDesktopApplication(apps,'missing',change)).toBe(false);
    expect(requestDesktopApplication(apps,null,change)).toBe(true);
    expect(change.mock.calls).toEqual([['logs'],[null]]);
  });
  it('renders real tool content, availability and objectives', () => {
    const html=renderToStaticMarkup(<WorkstationDesktop applications={apps} activeApplicationId="logs"
      onApplicationChange={()=>{}} job={{title:'Local fixture',status:'active',objectives:[{id:'a',title:'Inspect events',achieved:true}]}}
      verification={<button>Verify</button>} hints={<button>Hint</button>} documentation={<p>Guide</p>}>
      <input aria-label="Search log" />
    </WorkstationDesktop>);
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('disabled=""');
    expect(html).toContain('Requires another assignment');
    expect(html).toContain('aria-label="Search log"');
    expect(html).toContain('1 / 1 objectives verified');
    expect(html).toContain('<button>Verify</button>');
  });
  it('does not expose unavailable tool children', () => {
    const html=renderToStaticMarkup(<WorkstationDesktop applications={apps} activeApplicationId="firewall"
      onApplicationChange={()=>{}} homeContent={<button>Open assignment</button>}><button>Restricted tool</button></WorkstationDesktop>);
    expect(html).toContain('requested application is unavailable');
    expect(html).toContain('Open assignment');
    expect(html).not.toContain('Restricted tool');
  });
  it('displays the completion slot for result status', () => {
    const html=renderToStaticMarkup(<WorkstationDesktop applications={apps} activeApplicationId={null}
      onApplicationChange={()=>{}} job={{title:'Fixture',status:'result',objectives:[]}} completion={<p>Example report</p>} />);
    expect(html).toContain('Example report');
    expect(html).toContain('Report ready');
  });
});

describe('operations verification statuses',()=>{
  it('renders all four states and counts only current confirmations without changing legacy callers',()=>{
    const html=renderToStaticMarkup(<WorkstationDesktop applications={apps} activeApplicationId="logs" onApplicationChange={()=>{}} job={{
      title:'Verification fixture',status:'active',objectives:[
        {id:'a',title:'Retained',achieved:true,verificationStatus:'verified'},
        {id:'b',title:'Unchecked',achieved:false,verificationStatus:'unverified'},
        {id:'c',title:'Failed',achieved:false,verificationStatus:'attention'},
        {id:'d',title:'Changed',achieved:true,verificationStatus:'invalidated'},
      ]}}/>);
    expect(html).toContain('1 / 4 objectives verified');
    for(const label of ['Verified successfully','Not yet verified','Needs attention','Previously verified — recheck required'])expect(html).toContain(label);
    for(const status of ['verified','unverified','attention','invalidated'])expect(html).toContain('data-verification="'+status+'"');
  });
});
