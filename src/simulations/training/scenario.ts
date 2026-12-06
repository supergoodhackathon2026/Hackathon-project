import type {IdentityConfig} from "../identity/model";
import type {ClientTicket} from "../../workstation/presentation/Presentation";

// Original practice-only evidence. Never register this ID in the paid catalogue.
export const trainingTicket:ClientTicket={
 id:"practice-gallery-01",organization:"Lantern Harbor Gallery",contact:"Exhibit coordinator",
 title:"Retired kiosk access review",priority:"routine",
 summary:"A loaner kiosk was returned yesterday, but the gallery access register still lists a sign-in from that device. The current display station and booking desk must remain available.",
 requirements:["Remove access from the retired loaner without interrupting the working exhibit or booking desk."],
 constraints:["Do not shut down legitimate services just to stop one session."],
 objectives:["Compare accepted and denied sign-in records.","Inspect the session associated with the returned kiosk.","Verify containment and legitimate access, then file a practice report."],
};
export const trainingIdentity:IdentityConfig={
 id:trainingTicket.id,title:"Gallery practice identity desk",briefing:trainingTicket.summary,
 accounts:[
  {id:"exhibit",label:"Exhibit operations",role:"Gallery display",notes:"The coordinator confirms Gallery display station G-12 is still in use. Loaner kiosk K-07 was returned yesterday; its access is no longer needed.",
   recoveryOptions:[{id:"coordinator",label:"Coordinator recovery mailbox",ownerApproved:true},{id:"old-vendor",label:"Former vendor mailbox",ownerApproved:false}],
   initial:{enabled:true,credentialExposed:false,mfa:"authenticator",recoveryId:"coordinator"}},
  {id:"booking",label:"Visitor bookings",role:"Admissions",notes:"The booking desk B-03 must remain available for today's reservations. The admissions supervisor confirms the device and recovery mailbox.",
   recoveryOptions:[{id:"supervisor",label:"Admissions supervisor mailbox",ownerApproved:true},{id:"old-vendor",label:"Former vendor mailbox",ownerApproved:false}],
   initial:{enabled:true,credentialExposed:false,mfa:"passkey",recoveryId:"supervisor"}},
 ],
 sessions:[
  {id:"gallery-12",accountId:"exhibit",device:"Gallery display G-12",location:"Exhibit hall",started:"09:10",initialActive:true,ownerApproved:true},
  {id:"loaner-07",accountId:"exhibit",device:"Loaner kiosk K-07",location:"Equipment return area",started:"09:24",initialActive:true,ownerApproved:false},
  {id:"booking-03",accountId:"booking",device:"Booking desk B-03",location:"Admissions office",started:"09:12",initialActive:true,ownerApproved:true},
 ],
 logs:[
  {id:"G-101",time:"09:10",accountId:"exhibit",device:"Gallery display G-12",sessionId:"gallery-12",outcome:"allowed",detail:"Daily exhibit display session started."},
  {id:"G-102",time:"09:12",accountId:"booking",device:"Booking desk B-03",sessionId:"booking-03",outcome:"allowed",detail:"Admissions workstation signed in for reservation processing."},
  {id:"G-103",time:"09:21",accountId:"exhibit",device:"Loaner kiosk K-07",outcome:"denied",detail:"Sign-in rejected; no session issued."},
  {id:"G-104",time:"09:24",accountId:"exhibit",device:"Loaner kiosk K-07",sessionId:"loaner-07",outcome:"allowed",detail:"A new session was issued. The asset register records this loaner as returned."},
 ],
};
