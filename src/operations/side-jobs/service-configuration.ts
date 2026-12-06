import {check,setting,log,preserved,type SideJob} from "./types";
import {processStatuses} from "../../simulations/system-admin/model";
const catalog={software:[{id:"orders",name:"OrderWorks",version:"4.2",publisher:"Fictional client IT",purpose:"Internal order intake"}],processes:[
{id:"storage",name:"Order database",softwareId:"orders",owner:"order-db",description:"Stores accepted orders; used by the intake worker.",requires:[]},
{id:"intake",name:"Order intake",softwareId:"orders",owner:"order-intake",description:"Accepts orders after its database is available.",requires:["storage"]},
{id:"audit",name:"Audit collector",softwareId:"orders",owner:"audit-reader",description:"Records order events independently.",requires:[]}
]};
export const serviceConfiguration:SideJob={
 id:"side-service-configuration",title:"Service configuration troubleshooting",company:"Juniper Wholesale",career:"Junior",group:"configuration",difficulty:"Developing",brief:"The order intake application stopped accepting orders following maintenance.",
 ticket:{briefing:"Order intake reports dependency failures after a maintenance window. Existing order data is retained.",requirements:["Restore intake and its storage dependency."],constraints:["Keep audit collection and the internal-only binding."],objectives:["Compare maintenance records with process status and application configuration."]},
 tools:["Process manager","Evidence vault","Configuration console"],settings:{binding:setting("Order intake listener",["Internal only","All interfaces"],"Internal only","Network binding for the private order application."),queue:setting("Order intake queue",["Accepting","Paused"],"Paused","Controls acceptance of new orders.")},timeline:[],systemCatalog:catalog,initialSuspended:["storage"],
 records:[log("JW1","10:00","Maintenance","Maintenance closeout","Database was intentionally suspended for maintenance; the maintenance window has ended."),log("JW2","10:04","Order intake","Intake error","Database dependency unavailable. Intake queue was paused during the window."),log("JW3","10:05","Client policy","Application requirements","Orders are internal only; audit collection must remain active.")],
 concepts:["service dependencies","configuration management","verification"],documentation:[{title:"Dependency troubleshooting",text:"A blocked worker can depend on a suspended service. Inspect the dependency before changing the worker."},{title:"Safe restoration",text:"Restore required functionality without widening the listener or disabling audit logging."}],
 hints:["Inspect the process dependency tree.","Compare the maintenance closeout with queue state.","Restore Order database, set queue Accepting, retain Internal only and audit collector."],
 checks:s=>{const p=s.settings,t=processStatuses(catalog,s.system);return [check("evidence","Maintenance record preserved",preserved(s,"JW1"),false,preserved(s,"JW1")),check("database","Order database available",t.storage==="running",true,t.storage),check("intake","Orders accepted",t.intake==="running"&&p.queue==="Accepting",true,t.intake,p.queue),check("audit","Audit collection available",t.audit==="running",true,t.audit),check("binding","Private listener retained",p.binding==="Internal only",true,p.binding)]},
 assistantTasks:[{id:"collect-maintenance",employeeIds:["kit","dev"],label:"Collect maintenance closeout",action:{tool:"Evidence vault",action:{type:"collect",id:"JW1"}}}],
 proposedReward:950,proposedHintPrices:[65,120,185],lessons:["Restore dependencies in a controlled order.","Preserve audit logging and least-exposure bindings."]
};
