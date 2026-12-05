import { useEffect, useState } from "react";
import type { Career } from "./jobs";
import "./bankruptcy-cutscene.css";

export type BankruptcyCutsceneProps = {
  balance: number;
  career: Career;
  completedJobs: number;
  reputation: number;
  onRestart: () => void;
  reduceMotion?:boolean;
};

const reducedMotion = "(prefers-reduced-motion: reduce)";
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
});

export function BankruptcyCutscene({
  balance, career, completedJobs, reputation, onRestart,reduceMotion=false,
}: BankruptcyCutsceneProps) {
  const [finished, setFinished] = useState(
    () => reduceMotion||window.matchMedia(reducedMotion).matches,
  );

  useEffect(() => {
    if (finished) return;
    if(reduceMotion){setFinished(true);return;}
    const preference = window.matchMedia(reducedMotion);
    const finishIfReduced = () => { if (preference.matches) setFinished(true); };
    preference.addEventListener("change", finishIfReduced);
    finishIfReduced();
    const timeout = window.setTimeout(() => setFinished(true), 4200);
    return () => {
      window.clearTimeout(timeout);
      preference.removeEventListener("change", finishIfReduced);
    };
  }, [finished,reduceMotion]);

  return <section className="bankruptcy-scene panel" aria-label="Career outcome">
    <svg viewBox="0 0 480 134" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        {finished ? <>
          {/* Outside the shuttered office: a bench and a packed bag. */}
          <path d="M55 113h370 M78 112V19h113v93 M86 27h97v72H86z M86 39h97m-97 12h97m-97 12h97m-97 12h97m-97 12h97"/>
          <path d="M230 74h121v16H230z M224 94h133v5H224z M236 99v13m109-13v13 M390 111V27m-9 0h18l-3-13h-12z"/>
          <rect x="279" y="75" width="29" height="18" rx="3" fill="#17241e"/>
          <path d="M286 75v-5h13v5"/>
        </> : <g className="bankruptcy-scene__office">
          <path d="M55 113h370 M80 75h198v6H80z M91 81v31m176-31v31 M181 69v-8m-18 8h36"/>
          <rect x="140" y="21" width="82" height="39" rx="3"/>
          <g className="bankruptcy-scene__display" stroke="#a9efb6">
            <path d="m151 31 6 4-6 4m11 1h18m-29 8h48"/>
          </g>
          <path d="M317 112V16h67v96 M326 26h49v41h-49z M370 80h5"/>
        </g>}
      </g>
    </svg>
    <div aria-live="polite" aria-atomic="true">
      <h1>{finished ? "Bankruptcy" : "Your career has ended"}</h1>
      <p>{finished
        ? "You hand back the office keys. Without income to cover rent, you lose your home and reach out for a place to stay tonight."
        : "Your funds have run out. You pack your things and shut down the workstation for the last time."}</p>
    </div>
    {finished && <dl className="bankruptcy-scene__stats">
      <div><dt>Final balance</dt><dd>{dollars.format(balance)}</dd></div>
      <div><dt>Final position</dt><dd>{career}</dd></div>
      <div><dt>Completed jobs</dt><dd>{completedJobs}</dd></div>
      <div><dt>Reputation</dt><dd>{reputation} / 100</dd></div>
    </dl>}
    <button className={finished ? "primary" : undefined}
      onClick={finished ? onRestart : () => setFinished(true)}>
      {finished ? "Restart campaign" : "Skip sequence"}
    </button>
  </section>;
}
