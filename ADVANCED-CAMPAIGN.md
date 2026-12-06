# Advanced campaign
Exact starting commit: PR #40 / 4e64bfd950a8c8cf457be7b0000f4816d73e0af1.
Adds university-061 and ai-073 after patching-052. Both use the existing investigation workspace and evaluator. No external AI or live security actions.
 
Career progression: Intern 2 unique completed primary jobs; Junior 3; Senior Analyst terminal rank with 2 advanced jobs. Existing job identities, prices, scoring, patching model, reducer and save schema remain unchanged. The campaign now ends after seven completed jobs. Existing five-job saves replay with Senior Analyst rank and unlock university, without a new payout. Four-job or active patching saves continue normally. Historical replay is one-way compatible: older builds do not know advanced event IDs.
 
Provisional rewards: university 1600, AI 2100. Hints: university 110/160/240/320, AI 140/210/300/400. Each uses six questions (70 points total) and three evidence citations (10 each), shared reputation tiers, 35% partial reward and 30% failure penalty. Both contain blocked or legitimate distractors. The historical patching hint prices are not changed (its last two are lower than the preceding breach job); advanced prices exceed both previous jobs at each corresponding hint.
 
Integration: retain the three ordered careers and both catalogue entries in jobs.ts. Preserve all assistant/office changes when reconciling main.tsx; only promotion progress was added here. Assistant eligibility should use careerRank rather than hard-coded Intern/Junior checks, and assistant work must never append primary completed IDs. Plaques should derive promotion from validated career transitions or reconcile earned awards by stable career keys when replaying historical saves. This assignment implements neither system. The shared save reducer, simulation implementation and transaction ledger are untouched.
 
Verification: npm ci; npm test; npm run build. Browser playthrough should include seven jobs, paid hint review, resume of each advanced investigation, and historical five-job save replay. No timing/pacing or browser result is asserted by the authored tests.
