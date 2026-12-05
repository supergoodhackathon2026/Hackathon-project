# Night Shift

A seven-job, local-first fictional cybersecurity career game using React, TypeScript and Vite. Work through hands-on security investigations, earn promotions, manage a simulated office and complete the campaign. No live security operations or runtime AI provider.

- [Teammate setup and spoiler-free testing checklist](TEAMMATE_PROMPT.md)
- [Local startup, production demonstration and save preservation](PLAY.md)
- [Integration contract](REFINED-INTEGRATION.md)
- [Economy policy and analysis](ECONOMY-BALANCING.md)
- [Educational accuracy and release audit](RELEASE-AUDIT.md)

Testing branch: `integration/player-experience-testing`. Clone that branch using TEAMMATE_PROMPT.md and pin the exact owner-approved commit in the cumulative total-testing review PR. Main and older frozen playtests are not automatically updated. No public deployment or judging compliance is implied.

## Local save backups and preferences
Open **Settings & saves** from the header. This pauses assistant work time without discarding the current assignment. Export Save downloads the campaign journal as JSON (format night-shift.save, wrapper version 1); no unrelated browser storage is included. Import Save accepts the wrapper and raw historical schema 1/2/3 journals, up to 2 MiB and 10,000 events. The preview shows career, balance, job progress and economy. Confirm only if you want to overwrite the current campaign; cancel, rejected files, or failed storage writes leave it untouched. Historical events replay under their original policy. Local validation is not anti-cheat or tamper-proof. Save backups are separate from preferences.

Master mute/volume, sound effects, ambient audio, reduced motion, default monitor view, tutorial offer and contextual guidance preferences are stored in a single local versioned record; restore defaults does not reset progress. Browser audio still needs a real gesture. Contextual guidance is reserved for the upcoming controlled educational integration. System reduced-motion preferences remain honored. Training/practice integrations are pending verified developer handoffs; do not assume these modes are available until the cumulative PR confirms them.
