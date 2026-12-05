import { processStatuses, type SystemCatalog, type SystemState } from './model';

/** Presentation adapter for existing ai-073 settings, not a new state store. */
export type AutomationSettings = { grant: 'Allow' | 'Deny'; policy: 'Automatic' | 'Human review'; queue: 'Released' | 'Quarantined' };
export type AutomationSettingAction = { [K in keyof AutomationSettings]: { key: K; value: AutomationSettings[K] } }[keyof AutomationSettings];
export type DeliveryGate = { key: 'process' | 'grant' | 'policy' | 'queue'; open: boolean; detail: string };
export function readAutomationSettings(settings: Readonly<Record<string, string>>): AutomationSettings | null {
  const {grant,policy,queue}=settings;
  if ((grant!=='Allow'&&grant!=='Deny')||(policy!=='Automatic'&&policy!=='Human review')||(queue!=='Released'&&queue!=='Quarantined')) return null;
  return {grant,policy,queue};
}
/** Forecast a single unapproved queued delivery, not a recorded execution or objective result. */
export function deliveryPreview(catalog: SystemCatalog, system: SystemState, settings: AutomationSettings) {
  const status=processStatuses(catalog,system);
  const gates: DeliveryGate[]=[
    {key:'process',open:status.send==='running',detail:status.send==='running'?'Outbound worker running':'Outbound worker '+(status.send??'unavailable')},
    {key:'grant',open:settings.grant==='Allow',detail:settings.grant==='Allow'?'G-41 permits external send':'G-41 external send denied'},
    {key:'policy',open:settings.policy==='Automatic',detail:settings.policy==='Automatic'?'Automatic execution':'Human approval required'},
    {key:'queue',open:settings.queue==='Released',detail:settings.queue==='Released'?'Queue released':'Queue quarantined'},
  ];
  return {gates, canDeliverWithoutApproval:gates.every(gate=>gate.open), internal:[
    {id:'index',name:'Internal indexing',status:status.index},
    {id:'draft',name:'Draft creation',status:status.draft},
  ]};
}

export type AutomationAuditRecord = { id: string; source: string; time: string; title: string; detail: string };
export type ActivityQuery = { source: string; identity: string; text: string; order: 'oldest' | 'newest' };
/** Read-only investigation lens; identity matching refers only to explicitly recorded text.
 * Times in this incident are same-day HH:mm. ID breaks ties deterministically.
 */
export function filterActivity(records: readonly AutomationAuditRecord[], query: ActivityQuery): AutomationAuditRecord[] {
  const search=query.text.trim().toLowerCase();
  const identity=query.identity.toLowerCase();
  const body=(record:AutomationAuditRecord)=>[record.id,record.source,record.title,record.detail,record.time].join(' ').toLowerCase();
  return records.filter(record=>
    (query.source==='All'||record.source===query.source) &&
    (query.identity==='All'||body(record).includes(identity)) &&
    (!search||body(record).includes(search))
  ).sort((a,b)=>{
    const time=a.time<b.time?-1:a.time>b.time?1:0;
    return (query.order==='oldest'?time:-time)||(a.id<b.id?-1:a.id>b.id?1:0);
  });
}
