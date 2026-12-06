/** RD7 owns measurement and persistence. This is only the display contract. */
export type ActiveTimeProjection = Readonly<{activeTimeMs:number;coverage:"complete"|"prospective"}>;
export function activeTimeStatistics(value?:ActiveTimeProjection|null){
 const valid=!!value&&Number.isSafeInteger(value.activeTimeMs)&&value.activeTimeMs>=0&&(value.coverage==="complete"||value.coverage==="prospective");
 return {activeCampaignTime:valid?Math.floor(value.activeTimeMs/1000):null,activeCampaignTimeCoverage:valid?value.coverage:null};
}
export function describeActiveTime(milliseconds:number|null,coverage:ActiveTimeProjection["coverage"]|null){
 if(milliseconds===null||!Number.isSafeInteger(milliseconds)||milliseconds<0||!coverage)
  return {value:"Unavailable",note:"No active-time measurement is available for this save."};
 const seconds=Math.floor(milliseconds/1000),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60);
 return {value:hours+"h "+minutes+"m "+seconds%60+"s",note:coverage==="prospective"?"Recorded since tracking became available. Earlier time is unknown.":"Complete recorded campaign time."};
}

/** The persisted aggregate is supplied by RD7. Version 5 starts tracking at
 * creation; older journals have prospective coverage. Sandbox never counts. */
export function activeTimeFromJournal(journal:unknown):ActiveTimeProjection|null{
 if(!journal||typeof journal!=="object")return null;
 const j=journal as {version?:unknown;mode?:unknown;activeTimeMs?:unknown};
 if(j.mode==="developer"||typeof j.activeTimeMs!=="number"||!Number.isSafeInteger(j.activeTimeMs)||j.activeTimeMs<0)return null;
 if(j.version===5&&j.mode==="campaign")return {activeTimeMs:j.activeTimeMs,coverage:"complete"};
 if([2,3,4].includes(Number(j.version))&&j.mode===undefined)return {activeTimeMs:j.activeTimeMs,coverage:"prospective"};
 return null;
}
