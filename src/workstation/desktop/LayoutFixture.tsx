import type { DesktopApplication } from './WorkstationDesktop';
import './workstation-fixtures.css';

/** Read-only fabricated layout examples; not game logic, not actual tools. */
export const layoutApplications = [
  {id:'layout-network',title:'Connection map',description:'Read-only fictional network topology layout.',available:true,category:'Layout preview'},
  {id:'layout-firewall',title:'Firewall rule table',description:'Read-only fictional rule table layout.',available:true,category:'Layout preview'},
  {id:'layout-timeline',title:'Evidence timeline',description:'Read-only fictional incident chronology.',available:true,category:'Layout preview'},
  {id:'layout-process',title:'Process and permissions',description:'Read-only fictional administration layout.',available:true,category:'Layout preview'}
] as const satisfies readonly DesktopApplication[];
export type LayoutId=typeof layoutApplications[number]['id'];
export function isLayoutId(id:string|null):id is LayoutId {return layoutApplications.some(app=>app.id===id);}
const rules=[
  ['100','Office network','Internal services','HTTPS','Allow','Reviewed'],
  ['110','Guest network','Internal services','Any','Deny','Reviewed'],
  ['120','Management','Example devices','Management','Allow','Review'],
  ['900','Any','Any','Any','Deny','Default']
];
const processes=[
  ['1001','Example service','Service account','Read only','Running'],
  ['1002','Inventory worker','System','Read/write','Running'],
  ['1003','Preview agent','Training user','Read only','Review'],
  ['1004','Report exporter','Training user','Read only','Stopped']
];
function DataTable({label,headers,rows}:{label:string;headers:readonly string[];rows:readonly (readonly string[])[]}) {
  return <div className="wsf-table-scroll" role="region" aria-label={label} tabIndex={0}><table className="wsf-table">
    <caption>{label}</caption><thead><tr>{headers.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{rows.map((row,index)=><tr key={index}>{row.map((cell,col)=><td key={col}><span className={cell==='Review'?'wsf-warning':cell==='Allow'||cell==='Reviewed'||cell==='Running'?'wsf-ok':cell==='Deny'?'wsf-deny':undefined}>{cell}</span></td>)}</tr>)}</tbody>
  </table></div>;
}
function NetworkFixture(){
  return <div className="wsf-network" role="region" aria-label="Connection map preview" tabIndex={0}>
    <svg viewBox="0 0 640 318" role="img" aria-label="Example topology: office gateway connected to office, guest and services groups" xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="wsf-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" stroke="#35464f" strokeWidth=".6" fill="none"/></pattern></defs>
      <rect width="640" height="318" fill="#19252d"/><rect width="640" height="318" fill="url(#wsf-grid)"/>
      <g fill="none" stroke="#95adbc" strokeWidth="2"><path d="M320 84v33H125v38M320 117v38M320 117h195v38"/><path d="M125 207v38M320 207v38M515 207v38"/></g>
      {[[248,34,'Example gateway','Routing'],[53,155,'Office group','Staff devices'],[248,155,'Guest group','Isolated'],[443,155,'Services','Internal'],[53,245,'Workstations','3 example nodes'],[248,245,'Guest devices','2 example nodes'],[443,245,'Local servers','2 example nodes']].map(([x,y,name,sub])=><g key={name} transform={'translate('+x+' '+y+')'}><rect width="144" height="52" rx="3" fill="#2c3e4a" stroke="#6d8797"/><rect x="9" y="10" width="13" height="13" rx="2" stroke="#abc8d7" fill="none"/><text x="29" y="21" fontSize="13" fill="#f1f3f5">{name}</text><text x="29" y="39" fontSize="10" fill="#aec2ce">{sub}</text></g>)}
    </svg>
  </div>;
}
export function LayoutFixture({id}:{id:LayoutId}){
  return <div className="wsf-layout"><p className="wsf-note">Layout preview only — fictional, read-only data. No live operations or job progress.</p>
    {id==='layout-network'?<NetworkFixture/>:id==='layout-firewall'?<DataTable label="Example firewall rules" headers={['Priority','Source','Destination','Service','Action','Status']} rows={rules}/>:
      id==='layout-process'?<DataTable label="Example processes and permissions" headers={['ID','Process','Account','Access','State']} rows={processes}/>:
      <ol className="wsf-timeline" aria-label="Example incident timeline">
        { [['09:01','Sign-in event','Identity service','Review'],['09:08','File event','Example workstation','Recorded'],['09:14','Policy event','Example gateway','Recorded'],['09:22','Report collected','Training analyst','Reviewed']].map(([time,title,source,status])=><li key={time}><time>{time}</time><div><strong>{title}</strong><small>{source}</small></div><span className={status==='Review'?'wsf-warning':'wsf-ok'}>{status}</span></li>)}
      </ol>}
  </div>;
}
