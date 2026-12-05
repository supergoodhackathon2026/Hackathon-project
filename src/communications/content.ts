// All correspondence is fictional, locally authored and selected by campaign conditions.
type Copy={subject:string;body:string};
export type ClientCopy={sender:string;initial:Copy;background:Copy;requirements:Copy;followup:Copy;concern:Copy;accepted:Copy;partial:Copy;failed:Copy};
export const clientCopy:Readonly<Record<string,ClientCopy>>={
 "nd-014":{
 sender:"Northline Dispatch · Shift coordinator",
 initial:{subject:"Morning dispatch handover",body:"Morning. We have a route-planning access issue for your queue. I need an assessment before the next dispatch team takes over."},
 background:{subject:"How our dispatch desk works",body:"Our coordinators share responsibility for getting drivers out on time. The help desk supports access problems, especially around shift changes."},
 requirements:{subject:"Keep the next shift moving",body:"Please address the reported account exposure while preserving legitimate employee and support access. We need a defensible report, not a blanket shutdown."},
 followup:{subject:"A note from the shift desk",body:"As you work through the records, remember that the dispatch desk changes hands throughout the day. An unusual time is a lead, not a finding on its own."},
 concern:{subject:"Operational concern: dispatch access",body:"Even a well-intended access change could strand a coordinator at the start of a route. Consider who still needs the service."},
 accepted:{subject:"Handover acknowledged",body:"We've received the accepted report. Thank you for treating the access issue and the dispatch team's needs as part of the same task."},
 partial:{subject:"Report received — follow-up needed",body:"We've received a partial report. Some work is useful, but we are not treating the remaining concerns as resolved."},
 failed:{subject:"Handover still open",body:"The submitted report did not meet our requirements. Please review the unresolved checks before another filing."}
 },
 "network-021":{
 sender:"Cedar Grove Books · Store manager",
 initial:{subject:"A worry about our shop Wi-Fi",body:"Hello from the bookshop. We want customers to browse comfortably without exposing the tools our staff use behind the counter."},
 background:{subject:"A little about the shop",body:"We're an independent bookstore with a small staff, public wireless access and an internal stock system. We don't have a dedicated IT department."},
 requirements:{subject:"Two kinds of customers, two kinds of access",body:"Keep the shop's internal resources private while preserving the services staff and visitors legitimately use. Please check both restrictions and availability."},
 followup:{subject:"Before the next busy afternoon",body:"Our staff rely on stock lookups when helping readers. A network that looks secure on paper still needs to work during opening hours."},
 concern:{subject:"Please don't switch everything off",body:"Losing the public connection or our inventory access would make the fix difficult to operate. We need a practical separation, not a disconnected shop."},
 accepted:{subject:"Thank you from the counter",body:"Your report has been accepted. It's a relief to have a documented security review that takes everyday bookselling into account."},
 partial:{subject:"Some progress, more review",body:"Thanks for the partial report. We still have concerns to address before relying on all of the changes."},
 failed:{subject:"The shop still needs help",body:"The submitted checks did not meet the agreed needs. Please revisit the configuration and its effects on our services."}
 },
 "personal-033":{
 sender:"Avery Marlowe · Private client",
 initial:{subject:"Could you review my account?",body:"I'd appreciate a careful review of my personal account. I want to understand the exposure without losing the ability to manage my appointments."},
 background:{subject:"My account and connected apps",body:"I use one mailbox for correspondence and a few connected applications for everyday administration. I would prefer only necessary access to remain."},
 requirements:{subject:"Privacy without a lockout",body:"Protect my account and review the scope of connected applications. I need to retain legitimate recovery and scheduling access."},
 followup:{subject:"A small clarification",body:"I depend on the calendar for my appointments. Please consider the purpose of an application separately from the amount of information it can access."},
 concern:{subject:"Access matters to me",body:"A stronger security setting is only helpful if I can still use my account when I need it. Please assess continuity as well as protection."},
 accepted:{subject:"Thank you for the review",body:"I've received the accepted report. I appreciate the care taken with both privacy and my ability to use the account."},
 partial:{subject:"I have a few remaining concerns",body:"Thank you for the partial report. I will keep the unresolved items under review rather than assume the account is fully secure."},
 failed:{subject:"Please review the account again",body:"The report does not yet meet the requested security and access requirements. I'd like the outstanding concerns reconsidered."}
 },
 "breach-047":{
 sender:"Harbor Vale Logistics · Incident liaison",
 initial:{subject:"Incident coordination request",body:"Our operations group has escalated a customer-information incident. We need a documented investigation and proportionate response."},
 background:{subject:"Operational context for investigators",body:"Harbor Vale coordinates shipments and routing for customers. Dispatch continuity is important, and our audit records are needed for later review."},
 requirements:{subject:"Incident handling expectations",body:"Preserve relevant records, establish a supported chronology, contain the affected access and maintain required operations. Do not treat an uncorroborated theory as a conclusion."},
 followup:{subject:"Documentation handover",body:"The records supplied with the ticket are your investigation material. We expect the report to distinguish observed events from inferences."},
 concern:{subject:"Continuity and evidence",body:"Containment must not destroy the material needed to explain the incident or unnecessarily interrupt dispatch."},
 accepted:{subject:"Incident report accepted",body:"The submitted report has met the acceptance criteria. We will retain it as part of our fictional incident handover."},
 partial:{subject:"Incident report logged with reservations",body:"We have recorded the partial report. Unresolved concerns remain open and should not be described as contained."},
 failed:{subject:"Incident closure declined",body:"The report failed the required checks. The incident remains open; review the evidence and operational impact before resubmitting."}
 },
 "patching-052":{
 sender:"Local business · Maintenance coordinator",
 initial:{subject:"Scheduled maintenance ticket",body:"We've reserved time for a security maintenance review. Please inspect our devices before selecting updates; we need a dependable rollout."},
 background:{subject:"Our mixed device fleet",body:"We run several types of business software on a small fleet. Not every machine has the same version or maintenance requirement."},
 requirements:{subject:"Approved maintenance only",body:"Compare each device's installed software and relevant advisory with available approved releases. Verify the resulting security state."},
 followup:{subject:"Maintenance window reminder",body:"Please distinguish an available update from an applicable one. A rejected deployment creates work for the support team."},
 concern:{subject:"Avoid avoidable disruption",body:"We would rather have a justified change than a rushed fleet-wide update. Check compatibility and confirm the result for each device."},
 accepted:{subject:"Maintenance report received",body:"We've received the accepted maintenance report. Thanks for documenting the rollout rather than assuming installation alone was sufficient."},
 partial:{subject:"Maintenance follow-up required",body:"The partial report is on file. We will keep outstanding maintenance concerns open."},
 failed:{subject:"Rollout report not accepted",body:"The submitted maintenance result did not meet our requirements. Review the device checks and deployment history before another report."}
 },
 "university-061":{
 sender:"Alder Ridge University · Campus IT liaison",
 initial:{subject:"Campus incident coordination",body:"Campus IT is coordinating a security incident affecting research and teaching services. Please approach the investigation with both communities in mind."},
 background:{subject:"Research and teaching priorities",body:"The university supports research teams, archive services and scheduled assessments. Those responsibilities share infrastructure but have distinct operational needs."},
 requirements:{subject:"Containment with service continuity",body:"Restrict unauthorized activity, preserve relevant records, protect institutional backups and restore required teaching services. The report should reflect both security and availability."},
 followup:{subject:"Faculty and IT coordination note",body:"Different teams depend on different services. A working connection does not by itself establish appropriate access or an operational application."},
 concern:{subject:"Academic continuity",body:"We need to avoid unnecessary disruption to legitimate research and student services while the incident is addressed."},
 accepted:{subject:"Campus report acknowledged",body:"The report has been accepted. Thank you for considering evidence, containment and the university's service obligations together."},
 partial:{subject:"Campus review remains open",body:"The partial report has been recorded. Remaining concerns must stay visible to our fictional campus IT team."},
 failed:{subject:"Campus incident not closed",body:"The required checks were not satisfied. Please review the outstanding containment and service requirements before filing again."}
 },
 "ai-073":{
 sender:"Cedar Circuit AI · Operations lead",
 initial:{subject:"Automation review escalation",body:"Our workflow team has escalated an approval-policy incident. Please examine the boundaries around automated actions rather than assume the entire platform is at fault."},
 background:{subject:"How the workflow is organized",body:"Our fictional workers perform internal search, draft preparation and delivery-related tasks. Their permissions and dependencies serve different purposes."},
 requirements:{subject:"Restore controlled operation",body:"Contain unapproved outbound activity and restore the intended oversight while preserving legitimate internal workloads and original receipts."},
 followup:{subject:"A note on automation boundaries",body:"An identity grant, a process state and a queued action are different controls. Consider what each change actually affects."},
 concern:{subject:"Keep useful workloads available",body:"A broad shutdown could interrupt unrelated work. We need controlled operation and an auditable record, not simply silence."},
 accepted:{subject:"Operations handover accepted",body:"The report meets our acceptance criteria. Thank you for documenting the distinction between automated activity, authorization and oversight."},
 partial:{subject:"Automation review incomplete",body:"We have received the partial report. Outstanding policy or service concerns remain under review."},
 failed:{subject:"Automation closure rejected",body:"The report did not meet the agreed requirements. Reassess the unresolved checks and preserve the original records."}
 }
};
export const supervisor="Night Shift · Supervising analyst";
export const supervisorCopy={
 welcome:{subject:"Welcome to the operations desk",body:"Welcome aboard. Start with the client ticket, use the free reference when a term is unfamiliar, and verify your work before filing. Training is optional and separate from paid assignments."},
 firstAssignment:{subject:"Your first client assignment",body:"You have opened your first paid-campaign assignment. Take time to understand what the client needs before making changes. Compensation depends on the filed result."},
 firstSuccess:{subject:"First successful report",body:"Your first Successful or Exceptional report has been filed. Keep using evidence and verification rather than relying on assumptions."},
 junior:{subject:"A new level of responsibility",body:"Your campaign has reached Junior. Expect assignments with more dependencies and competing operational requirements. The same careful investigation habits still apply."},
 senior:{subject:"Senior Analyst responsibilities",body:"You have earned Senior Analyst status. The remaining work asks you to weigh several security and availability concerns together."},
 exceptional:{subject:"Exceptional work recorded",body:"The filed report received the Exceptional tier. Carry forward the discipline of checking the client's requirements; a strong report is not a guarantee about future incidents."},
 failed:{subject:"Review before another filing",body:"The filed report received the Failed tier. Review the actual outstanding requirements and use the available correction and retry controls if the campaign permits. A failure does not establish which individual change was wrong."},
 complete:{subject:"Career review complete",body:"All seven campaign assignments are recorded as completed. Your career record reflects the actual filed outcomes. Thank you for your work on this fictional operations desk."}
} as const;
export const guidance=[
 {id:"tool",question:"What does this tool do?",answer:"Open the tool's About introduction for its purpose, displayed information, controls and consequences. The knowledge library explains the underlying concepts without identifying the incident solution.",article:"verification"},
 {id:"term",question:"What does this security term mean?",answer:"Search the knowledge library by term or browse its categories. Each article provides a general definition, fictional example and related concepts.",article:undefined},
 {id:"availability",question:"Why does service availability matter?",answer:"Security protects confidentiality, integrity and availability. Authorized people still need required services; blocking every request can be a failed security outcome.",article:"availability"},
 {id:"verify",question:"How do I verify my work?",answer:"Use the assignment's existing verification controls. Review current checks and recheck after relevant changes before filing. A preview or diagnostic is not final verification.",article:"verification"},
 {id:"training",question:"What is the difference between training and a paid job?",answer:"Training and practice are separate learning experiences. Paid campaign assignments use the real campaign's report and settlement rules. This inbox never starts a job or changes compensation.",article:undefined}
] as const;
