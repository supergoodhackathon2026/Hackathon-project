import type { EvidenceRecord } from "./evidence";
/** Demonstration data only, independent of Job 4's final fixture and historical IDs. */
export const demoEvidence = [
  { id: "demo-log-1", kind: "log", source: "Identity service", time: "2026-04-12T09:04:00Z", title: "Unusual account sign-in", detail: "Fictional account staff-17 signed in from an unrecognized workstation.", metadata: { account: "staff-17", device: "WS-17" } },
  { id: "demo-log-2", kind: "log", source: "File service", time: "2026-04-12T09:07:00Z", title: "Unexpected archive access", detail: "The same fictional account read the finance archive.", metadata: { account: "staff-17", target: "finance-archive" } },
  { id: "demo-file-1", kind: "file", source: "File service", time: "2026-04-12T09:08:00Z", title: "Archive activity report", detail: "Synthetic metadata report, not a real file.", path: "/fictional/reports/archive-activity.txt", metadata: { owner: "staff-17", size: "340 B", modified: "2026-04-12T09:08:00Z" } },
  { id: "demo-file-2", kind: "file", source: "File service", time: "2026-04-12T08:00:00Z", title: "Scheduled backup report", detail: "Routine fictional backup completed successfully.", path: "/fictional/operations/backup-report.txt", metadata: { owner: "backup-service", size: "210 B" } }
] as const satisfies readonly EvidenceRecord[];
