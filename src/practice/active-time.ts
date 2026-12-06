/** RD7 owns measurement and persistence. This is only the display contract. */
export type ActiveTimeProjection = Readonly<{activeTimeMs:number;coverage:"complete"|"prospective"}>;
export function activeTimeStatistics(value?:ActiveTimeProjection|null){
 const valid=!!value&&Number.isSafeInteger(value.activeTimeMs)&&value.activeTimeMs>=0&&(value.coverage==="complete"||value.coverage==="prospective");
 return {activeCampaignTime:valid?value.activeTimeMs:null,activeCampaignTimeCoverage:valid?value.coverage:null};
}
export function describeActiveTime(milliseconds:number|null,coverage:ActiveTimeProjection["coverage"]|null){
 if(milliseconds===null||!Number.isSafeInteger(milliseconds)||milliseconds<0||!coverage)
  return {value:"Unavailable",note:"No active-time measurement is available for this save."};
 const seconds=Math.floor(milliseconds/1000),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60);
 return {value:hours+"h "+minutes+"m "+seconds%60+"s",note:coverage==="prospective"?"Recorded since tracking became available. Earlier time is unknown.":"Complete recorded campaign time."};
}
