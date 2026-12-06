import type { ReactNode } from "react";
import type { Career } from "./jobs";
import "./campaign-victory.css";

export type CampaignVictoryProps = {
  career: Career;
  balance: number;
  reputation: number;
  completedJobs: number;
  puzzleRules?: boolean;
  earnedPlaques: readonly string[];
  assistantCount: number;
  onReturnToOffice: () => void;
  onRestart: () => void;
  recognition?: ReactNode;
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
});

export function CampaignVictory({
  career, balance, reputation, completedJobs, earnedPlaques, assistantCount, puzzleRules,
  onReturnToOffice, onRestart, recognition,
}: CampaignVictoryProps) {
  return (
    <section className="campaign-victory panel" aria-label="Campaign completion">
      <svg className="campaign-victory__seal" viewBox="0 0 64 72" aria-hidden="true">
        <path d="M18 44 13 68l13-6 6 6 6-6 13 6-5-24" fill="#314c40" />
        <circle cx="32" cy="28" r="23" fill="#193429" stroke="currentColor" strokeWidth="2" />
        <path className="campaign-victory__check" d="m20 28 8 8 16-17" pathLength="1"
          fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <h1>Campaign complete</h1>
      <p>Congratulations! Your final report is filed. You began at the intern desk and finished your career campaign as {career}.</p>
      <dl className="campaign-victory__stats">
        <div><dt>Final position</dt><dd>{career}</dd></div>
        <div><dt>Final balance</dt><dd>{currency.format(balance)}</dd></div>
        <div><dt>Reputation</dt><dd>{reputation} / 100</dd></div>
        <div><dt>{puzzleRules?"Advancement credits":"Completed jobs"}</dt><dd>{completedJobs}</dd></div>
        <div><dt>Assistants employed</dt><dd>{assistantCount}</dd></div>
      </dl>
      <h2>Earned plaques</h2>
      {earnedPlaques.length ? (
        <ul className="campaign-victory__plaques">
          {earnedPlaques.map((name, index) => <li key={index}>{name}</li>)}
        </ul>
      ) : <p>No plaques earned.</p>}
      {recognition}
      <div className="actions">
        <button type="button" className="primary" onClick={onReturnToOffice}>Return to office</button>
        <button type="button" onClick={onRestart}>Restart campaign</button>
      </div>
    </section>
  );
}
