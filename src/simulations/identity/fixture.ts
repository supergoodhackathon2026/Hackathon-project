import type { IdentityConfig } from "./model";

// A tool demonstration, not an authored campaign job. No real credentials or hosts.
export const identityFixture: IdentityConfig = {
  id:"identity-training",title:"Identity operations desk",
  briefing:"Review a fictional office's authentication records and account owner notes. Contain unauthorized access while retaining legitimate access. Use the account and session controls; no report questionnaire is needed.",
  accounts:[
    {id:"staff",label:"Morgan / Staff account",role:"Operations",notes:"Owner confirms the managed office laptop. The unfamiliar tablet session was not authorized. Support reports exposed credentials. Approved recovery is the staff backup mailbox.",
      recoveryOptions:[{id:"backup",label:"Staff backup mailbox (owner confirmed)",ownerApproved:true},{id:"unknown",label:"Unrecognized recovery mailbox",ownerApproved:false}],
      initial:{enabled:true,credentialExposed:true,mfa:"off",recoveryId:"unknown"}},
    {id:"support",label:"Riley / Support account",role:"Help desk",notes:"Owner confirms the help desk workstation and backup mailbox. No reported credential exposure.",
      recoveryOptions:[{id:"backup",label:"Support backup mailbox (owner confirmed)",ownerApproved:true}],
      initial:{enabled:true,credentialExposed:false,mfa:"authenticator",recoveryId:"backup"}},
  ],
  sessions:[
    {id:"staff-laptop",accountId:"staff",device:"Managed office laptop",location:"Office",started:"08:00",initialActive:true,ownerApproved:true},
    {id:"staff-tablet",accountId:"staff",device:"Unfamiliar tablet",location:"Unrecognized location",started:"08:12",initialActive:true,ownerApproved:false},
    {id:"support-desk",accountId:"support",device:"Help desk workstation",location:"Office",started:"08:05",initialActive:true,ownerApproved:true},
  ],
  logs:[
    {id:"auth-01",time:"08:00",accountId:"staff",sessionId:"staff-laptop",device:"Managed office laptop",outcome:"allowed",detail:"Known workstation sign-in."},
    {id:"auth-02",time:"08:05",accountId:"support",sessionId:"support-desk",device:"Help desk workstation",outcome:"allowed",detail:"Scheduled help desk shift."},
    {id:"auth-03",time:"08:09",accountId:"staff",device:"Unfamiliar tablet",outcome:"denied",detail:"Rejected sign-in attempt; no session created."},
    {id:"auth-04",time:"08:12",accountId:"staff",sessionId:"staff-tablet",device:"Unfamiliar tablet",outcome:"allowed",detail:"Successful sign-in; owner later disputes the session."},
  ],
};
