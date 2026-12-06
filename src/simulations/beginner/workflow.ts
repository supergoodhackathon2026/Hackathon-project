/** A general workflow, not an objective solver or a second progression system. */
export const ticketWorkflow=[
 {title:"Read the client record",short:"Read",why:"The record contains clues and the services the client needs."},
 {title:"Investigate the reported problem",short:"Investigate",why:"Inspect the current system before changing it."},
 {title:"Interpret relevant evidence",short:"Interpret",why:"Compare records to identify what is relevant."},
 {title:"Apply an appropriate solution",short:"Apply",why:"Make a targeted change, preserving legitimate access."},
 {title:"Verify security and business functionality",short:"Verify",why:"Check that the problem is fixed and required services still work."},
 {title:"Submit the ticket",short:"Submit",why:"Review current checks before filing your work."},
] as const;
export type TicketStep=1|2|3|4|5|6;
export type GuidanceOutcome="exploration"|"rejected"|"changed"|"disruption"|"restored"|"verification-failed"|"verified"|"inspection"|"completed";
export const outcomeLabels:Record<GuidanceOutcome,string>={
 exploration:"Exploration",rejected:"No change applied",changed:"Change applied",disruption:"Service interrupted",restored:"Access restored",
 "verification-failed":"Some checks need attention",verified:"Checks passed",inspection:"Step completed",completed:"Practice complete",
};
export type GuidanceFeedback={kind:GuidanceOutcome;message:string};
