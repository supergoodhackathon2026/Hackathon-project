import type {Operation} from "../runtime";
const setting=(key:string,value:string):Operation=>({tool:"settings",key,value});
const evidence=(id:string):Operation[]=>[{tool:"Evidence vault",action:{type:"collect",id}},{tool:"Evidence vault",action:{type:"preserve",id}}];
const device=(id:string):Operation=>({tool:"Network map",action:{type:"inspect-device",id}});
const link=(id:string):Operation=>({tool:"Network map",action:{type:"inspect-link",id}});
const proc=(processId:string,type:"restore"|"suspend"):Operation=>({tool:"Process manager",action:{type,processId}});
export const solutions:Record<string,Operation[]>={
 "side-account-recovery":[...evidence("OR2"),{tool:"Identity desk",action:{type:"setAccountEnabled",accountId:"clerk",enabled:true}},{tool:"Identity desk",action:{type:"setRecovery",accountId:"clerk",recoveryId:"verified"}},{tool:"Identity desk",action:{type:"restoreSession",sessionId:"clerk-terminal"}}],
 "side-basic-connectivity":[device("reception"),link("r7"),...evidence("MP2"),setting("port","Office")],
 "side-folder-permissions":[...evidence("BA1"),...evidence("BA2"),setting("designer","Edit"),setting("reviewer","Read")],
 "side-service-configuration":[...evidence("JW1"),proc("storage","restore"),setting("queue","Accepting")],
 "side-network-outage":[device("diagnostics"),link("diagnostics-uplink"),...evidence("RC2"),...evidence("RC3"),setting("archive","Allow"),setting("archiveService","Running")],
 "side-app-dependency":[...evidence("LM2"),...evidence("LM3"),proc("export","suspend"),setting("export","Denied"),setting("catalogue","Catalogue read"),setting("archive","Archive write"),proc("broker","restore")]
};
export const mistakes:Record<string,[Operation,Operation]>={
 "side-account-recovery":[{tool:"Identity desk",action:{type:"revokeSession",sessionId:"supervisor-terminal"}},{tool:"Identity desk",action:{type:"restoreSession",sessionId:"supervisor-terminal"}}],
 "side-basic-connectivity":[setting("print","Stopped"),setting("print","Running")],
 "side-folder-permissions":[setting("reviewer","Edit"),setting("reviewer","Read")],
 "side-service-configuration":[proc("audit","suspend"),proc("audit","restore")],
 "side-network-outage":[setting("schedule","Deny"),setting("schedule","Allow")],
 "side-app-dependency":[proc("broker","suspend"),proc("broker","restore")]
};
