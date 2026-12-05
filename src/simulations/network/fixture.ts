import {validateTopology,type NetworkTopology} from "./topology";
/** Demonstration inventory only; no real addresses, equipment or services. */
export const cedarGroveTopology:NetworkTopology=validateTopology({
  id:"cedar-grove-topology",title:"Cedar Grove Books — Network inventory",
  zones:[
    {id:"external",label:"Internet",description:"Fictional upstream network outside the business boundary."},
    {id:"edge",label:"Network edge",description:"Gateway between the external and internal networks."},
    {id:"guest",label:"Guest network",description:"Customer devices intended to use public connectivity."},
    {id:"business",label:"Business network",description:"Staff equipment and internal business services."},
  ],
  devices:[
    {id:"internet",label:"Internet",kind:"internet",zoneId:"external",x:50,y:10,description:"Synthetic external connection; no real internet requests.",services:["Public web"]},
    {id:"gateway",label:"Edge firewall",kind:"firewall",zoneId:"edge",x:50,y:30,description:"Simulated boundary between guest, business and external traffic.",services:[]},
    {id:"guest-ap",label:"Guest access point",kind:"access-point",zoneId:"guest",x:20,y:52,description:"Customer wireless access point.",services:[]},
    {id:"guest-laptop",label:"Guest laptop",kind:"workstation",zoneId:"guest",x:20,y:78,description:"Fictional customer device.",services:[]},
    {id:"business-switch",label:"Business switch",kind:"switch",zoneId:"business",x:73,y:52,description:"Connects staff devices and the inventory server.",services:[]},
    {id:"staff-pc",label:"Staff workstation",kind:"workstation",zoneId:"business",x:58,y:78,description:"Staff workstation uses the internal inventory service.",services:[]},
    {id:"inventory",label:"Inventory server",kind:"server",zoneId:"business",x:85,y:78,description:"Internal bookstore inventory application.",services:["Inventory"]},
  ],
  links:[
    {id:"wan",from:"internet",to:"gateway",label:"Upstream connection",description:"External network to edge firewall."},
    {id:"guest-uplink",from:"gateway",to:"guest-ap",label:"Guest uplink",description:"Guest network connects through the gateway."},
    {id:"guest-wireless",from:"guest-ap",to:"guest-laptop",label:"Guest wireless link",description:"Customer workstation to guest access point."},
    {id:"business-uplink",from:"gateway",to:"business-switch",label:"Business uplink",description:"Business network connects through the gateway."},
    {id:"staff-link",from:"business-switch",to:"staff-pc",label:"Staff access link",description:"Staff workstation to business switch."},
    {id:"inventory-link",from:"business-switch",to:"inventory",label:"Inventory access link",description:"Inventory server to business switch."},
  ]
});
