import {describe,it,expect} from "vitest";
import {initial,transition,type Action} from "../game";
import {newCampaign,restore,recordAction} from "../save";
import {economyAdapter} from "./adapter";
import {historicalPolicy,revisedPolicy} from "./policy";
import {generateOffers,initialContracts} from "../contracts/contracts";
import type {Operation} from "../operations/runtime";

describe("authoritative economy selection",()=>{
  it("keeps existing operations journals priced historically and applies revised prices to new journals",()=>{
    for(const policy of [historicalPolicy,revisedPolicy]){
      let journal=newCampaign(policy.version), state=restore(journal);
      const send=(a:Action)=>{
        const next=transition(state,a);expect(next).not.toBe(state);
        journal=recordAction(journal,state,a);state=next;
        expect(restore(JSON.parse(JSON.stringify(journal)))).toEqual(state);
      };
      send({type:"buyCosmetic",cosmeticId:"desk-carbon"});
      expect(state.balance).toBe(1000-policy.cosmetics["desk-carbon"]);
      const adapter=economyAdapter(policy);
      const offers=generateOffers(state,initialContracts(),adapter.jobs,adapter.companies);
      const premium=offers.find(o=>o.companyId==="fieldstone")!;
      send({type:"acceptContract",jobId:"nd-014",offerId:premium.id,quotedMaxReward:premium.maxReward,experience:"operations-v1"});
      const op=(payload:Operation)=>send({type:"operate",jobId:"nd-014",attempt:state.attempt,revision:state.operations!.revision,moduleId:"operations",schemaVersion:1,payload});
      send({type:"hint",jobId:"nd-014",index:0,revision:state.operations!.revision});
      op({tool:"Identity desk",action:{type:"resetCredentials",accountId:"owner"}});
      op({tool:"Identity desk",action:{type:"setRecovery",accountId:"owner",recoveryId:"backup"}});
      op({tool:"Identity desk",action:{type:"revokeSession",sessionId:"tablet"}});
      const ledger=state.ledger;op({tool:"verify"});expect(state.ledger).toEqual(ledger);
      const submit:Action={type:"submit",jobId:"nd-014",attempt:state.attempt,revision:state.operations!.revision};
      send(submit);expect(state.result?.delta).toBe(premium.maxReward);
      expect(transition(state,submit)).toBe(state);
      expect(state.balance).toBe(1000-policy.cosmetics["desk-carbon"]-policy.jobs["nd-014"].operationsHints![0]+premium.maxReward);
      send({type:"hire",employeeId:"kit"});expect(state.ledger.at(-1)?.amount).toBe(-policy.employees.kit.cost);
    }
  });
  it("selects v3 for fresh games, rejects invalid economy envelopes and preserves v2",()=>{
    expect(newCampaign()).toMatchObject({version:3,economyVersion:2,experience:"operations-v1"});
    expect(restore(newCampaign())).toEqual(initial(2));
    expect(restore({version:2,id:"legacy",events:[]})).toEqual(initial());
    expect(()=>restore({...newCampaign(),economyVersion:1})).toThrow();
    expect(()=>restore({...newCampaign(),legacyWorkThrough:1})).toThrow();
    expect(()=>restore({version:2,economyVersion:2,id:"bad",events:[]})).toThrow();
  });
});
