# Contextual cybersecurity education — RD2
Starting commit 97b36d6152f2c8c177222507ba719f5b67135c3e on integration/total-testing.
Issues #96 and #97; coordination with #95 (RD1 interactive training) and #99 (RD3 settings).

## Delivered
All 12 introductions have stable IDs, purpose, displayed information, primary controls, consequences and links to case-neutral concepts.

| ID | Introduction | Existing mount |
|---|---|---|
| auth-logs | Authentication logs | IdentityDesk, log view |
| identity | Identity administration | IdentityDesk, account/session/recovery/security views |
| topology | Network topology | NetworkTopologyView |
| firewall | Firewall rules | NetworkAdministration |
| diagnostics | Connectivity diagnostics | NetworkTopologyView service paths / NetworkAdministration |
| evidence | Evidence vault | EvidenceWorkstation |
| timeline | Incident timeline | IncidentTimeline |
| containment | Endpoint containment | IncidentContainment |
| patching | Security patching | Patching |
| processes | Process manager | SystemAdminWorkspace |
| permissions | Permission administration | ApplicationAccessPanel |
| automation | Automation policy console | AutomationPolicyConsole |

First encounter presents a compact in-flow offer, not a mandatory dialog. Expand for the four teaching points; dismiss or skip all. On the first displayed offer the tool ID is remembered, so returning or reloading does not present it repeatedly. Manual About controls remain usable even when automatic guidance is off. Skip all disables automatic first-use introductions, not the paid hint system, not manual reference, and not RD1's training experience. Learning preferences in the library can re-enable or reset seen IDs. No focus stealing on automatic offer; intentional expansion focuses heading, dismissal returns to About, library entry/selection focuses search/heading, return restores opening button. Native form controls, keyboard-operable buttons, responsive monitor-scoped layout.

## Shared knowledge catalogue (36 unique articles)
- Identity security (7): Authentication; Authorization; Multifactor authentication (MFA); Sessions; Credentials and rotation; Account recovery; Least privilege.
- Network security (7): IP addresses; Network segmentation; Virtual local area network (VLAN); Firewalls; Network access rules; Routing and connectivity; Device isolation.
- Incident response (7): Evidence and preservation; Chronology; Incident containment; Incident recovery; Integrity; Service availability; Data exfiltration.
- System security (6): Vulnerabilities; Security patching; Software versions; Compatibility; Processes; Dependencies.
- Automation security (5): Service identities; Permissions and access scopes; Approval gates; Queued actions; Human oversight.
- General principles (6 visible, four unique here): Risk; Confidentiality; Defense in depth; Verification; Integrity and Service availability cross-listed from Incident response without duplicate content.

Each article has a concise definition, explicitly fictional example, related concept IDs and optional search keywords. Search is case-insensitive, multi-term, and combines category filtering with title/definition/example/keyword matching. Empty search state, clear filters, related-article navigation and scrollable result list. Definitions distinguish simplified game mechanics from real authorized professional practice. No case identifiers, specific procedures that solve an assignment, paid hint text, external requests or services.

Existing legacy investigation Glossary, identity glossary, network concepts, system administration reference and automation administration reference reuse the canonical content instead of separate wording. Existing case-specific client records, tool consequence messages, guidance tutorial and paid Supervisor hints stay intact.

## RD3 integration contract
- `src/education/content.ts`: typed catalogue, `introductions`, `toolIds`, `searchArticles`, `articleById`, `articleCategories`.
- `src/education/preferences.ts`: `EducationPreferences` = {version:1, enabled:boolean, seen:ToolId[]}, `EducationAction` = seen / enabled / reset-seen, pure `changeEducation`, `parseEducation`. Default optional standalone preference storage at key night-shift.education.v1, independent of campaign save/journal; invalid data falls back to default, blocked storage uses in-memory session. Never put it in game State, Action, ledger or campaign envelope. Do not clear it on campaign reset.
- `src/education/Education.tsx`: controlled `EducationProvider preferences={...} onAction={...}`; wrap actual workstation or application root if RD3 owns a unified settings store. Use the pure reducer for the same preferences, migrate existing independent preference once when appropriate, and avoid two writers. Without provider, the UI-only fallback uses local storage and syncs across instances/tabs. `EducationSettings` supplies toggle and reset; mount in #99 settings if desired. A provider must apply actions promptly and preserve existing seen IDs.
- `ToolEducation tool={id}` is mounted in actual tool components. It manages only ephemeral expanded/library state. Key by tool ID when changing a subview, as in IdentityDesk. Opening the inline reference keeps the current tool mounted, filters and selection intact, does not call act or change the application route. The library's Return to tool restores focus to the opener. Tool mutations remain controlled by original parents.
- `KnowledgeLibrary initialArticleId? onClose?` is independently mountable as the RD3-owned knowledge reference application. For global navigation, use a UI-only overlay/secondary pane or route that keeps the current tool mounted; hide the work area only while the reference is visible, preserve its state, restore prior focus/route on close. Do not set authoritative activeJobId, start a new job, unmount/restart the active session, or emit operations, hints, verify or settlement events. No new campaign identifiers. Actual tool-local access is implemented already; global application entry and unified settings registration remain RD3 integration responsibilities.
- RD1's #95 training remains a separate optional hands-on experience. Do not infer completion from the existing first-job tutorial dismissal key (skip and finish both write dismissed). RD1 may explicitly mark covered tool IDs seen through the provider only when those tools were actually introduced in training; never disable automatic guidance simply because training was skipped. No duplicate campaign tutorial flow added.
- RD4/RD1/RD5 shared tool component edits here are presentation-only mounts and canonical-definition reuse. If concurrent work changes those components, retain their behavior and port only these education mounts/reference substitutions. No changes to OperationsDesk, WorkstationDesktop, main, game, jobs, save, useCampaign, economy, objective logic, scoring, hint prices or settlement. No need for save migration.

## Verification
education.test.tsx covers completeness, links, category filters, search, preferences, invalid storage, enabled/unseen rendering and absence of incident identifiers. scripts/education-browser.mjs extends the exact baseline full hands-on campaign script with first-use/dismiss/reopen, persistent dismissal after reload, skip-all/new-tool suppression, reenable settings, search, category, related article, keyboard, preserved active log filter, no journal mutation, narrow monitor layout, all 12 tool mounts and existing full campaign regression. Dedicated exact-head push workflow uploads contextual-education-evidence screenshots. Preserve or port these assertions into RD3's canonical combined browser regression. Human readability, pacing and global settings/nav integration still require owner review.
