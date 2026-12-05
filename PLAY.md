# Night Shift

A local cybersecurity career prototype built with React, TypeScript and Vite. Investigate one fictional incident at Northline Dispatch by comparing the shift roster, authentication events, file access and employee correspondence. All timestamps are UTC.

## Run locally

Use Node.js 22.12 or newer. From the repository root run:

    npm ci
    npm run dev

Open the local URL printed by Vite. Run `npm test` for the Vitest suite. Run `npm run build` and `npm run preview` to serve the production build. Dependencies require internet access during installation; gameplay runs locally.

## Play

Choose **New Game**, open the available job and inspect evidence. Pin two supporting records, enter all four findings in **Report** and submit. **Hints** shows each price before confirming a purchase. The final hint reveals the solution. **Continue Game** restores progress on the same browser and origin. **Restart** replaces the campaign after confirmation.

## Prototype rules

Start as an Intern with $1,000 and 0 reputation. Conclusions contribute 50 points, citations 30 and file impact 20. Exceptional (95+) and successful (80+) reports pay a proportional share of $400. Partial (60+) pays $140. These outcomes close the job. Failed reports cost up to $120 and may be revised while funds remain. Paid hints carry over across revisions. Bankruptcy at $0 ends the campaign. Career promotions and additional jobs are future work.

The job dataset and tuning live in `src/access-case.json`. The pure transitions in `src/game.ts` determine the score, ledger and job status. A versioned local action history restores the campaign; changing historical rules requires a save-version decision. Clearing site data removes the campaign.
