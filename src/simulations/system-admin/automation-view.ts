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
