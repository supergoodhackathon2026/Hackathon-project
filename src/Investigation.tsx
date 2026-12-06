import { useRef, useState } from "react";
import { money, type Action, type State } from "./game";
import type { InvestigationJob } from "./jobs";
import { filterEvidence, selectedEvidence, type SortOrder } from "./investigation/evidence";
import { Tutorial } from "./investigation/Tutorial";
import { Glossary } from "./investigation/Glossary";
import "./investigation/experience.css";

type Props = { state: State; job: InvestigationJob; act: (action: Action) => void };
export function Investigation({ state, job, act }: Props) {
  const [view, setView] = useState("Evidence");
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const tutorialButton = useRef<HTMLButtonElement>(null);
  function closeTutorial(){setTutorialOpen(false);tutorialButton.current?.focus();}
  const [source, setSource] = useState("All sources");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOrder>("oldest");
  const [selected, select] = useState(job.records[0].id);
  const [confirmHint, setConfirmHint] = useState(false);
  const records = filterEvidence(job.records, query, source, sort);
  const record = selectedEvidence(records, selected);
  const pinned = !!record && state.pins.includes(record.id);
  const atLimit = state.pins.length >= job.citations.length;
  const hint = job.hints[state.hints];
  const ready =
    state.pins.length === job.citations.length && job.questions.every((q) => state.answers[q.id]);
  return (
    <div className="investigation-experience">
      <header className="pagehead">
        <p className="eyebrow">Case {job.id.toUpperCase()} / {job.company}</p>
        <h1>{job.title}</h1>
        <p>{job.briefing}</p>
      </header>
      <div className="actions"><button ref={tutorialButton} onClick={()=>setTutorialOpen(v=>!v)} aria-expanded={tutorialOpen}>Beginner tutorial</button></div>
      {tutorialOpen && <Tutorial onDismiss={closeTutorial} onComplete={closeTutorial} />}
      <nav className="tabs" aria-label="Investigation views">
        {["Evidence", "Report", "Hints", "Reference"].map((t) => (
          <button key={t} aria-pressed={view === t} onClick={() => setView(t)}>
            {t}
            {t === "Hints" && state.hints > 0 ? " · " + state.hints : ""}
          </button>
        ))}
      </nav>
      {view === "Evidence" && (
        <section className="panel">
          <h2>Evidence desk</h2>
          <p>{job.instructions}</p>
          <div className="toolbar ix-filters">
            <label>Search evidence<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search titles, text, IDs or times" /></label>
            <label>
              Source{" "}
              <select
                aria-label="Source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              >
                {[
                  "All sources",
                  ...new Set(job.records.map((r) => r.source)),
                ].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>Chronological order<select aria-label="Chronological order" value={sort} onChange={e=>setSort(e.target.value as SortOrder)}><option value="oldest">Oldest first</option><option value="newest">Newest first</option></select></label>
            <button onClick={()=>{setQuery("");setSource("All sources");}}>Clear filters</button>
            <small>{job.date} · UTC</small>
          </div>
          <p role="status">{records.length} of {job.records.length} records</p>
          <section className="ix-pins" aria-label="Pinned evidence"><h3>Report citations ({state.pins.length}/{job.citations.length})</h3>
          {state.pins.length===0 ? <p>No records pinned yet.</p> : <ul>{state.pins.map(id=><li key={id}><button onClick={()=>{setQuery("");setSource("All sources");select(id);}}>View {id} — {job.records.find(r=>r.id===id)?.title}</button><button aria-label={"Remove pinned record "+id} onClick={()=>act({type:"pin",id,pinned:false})}>Remove</button></li>)}</ul>}
          {atLimit && <p className="note">Citation limit reached. Remove a pinned record before adding another.</p>}</section>
          <div className="split">
            <div className="records">
              {records.map((r) => (
                <button
                  className="record"
                  key={r.id}
                  aria-pressed={record?.id === r.id}
                  onClick={() => select(r.id)}
                >
                  <code>{r.id}</code>
                  <span>{r.title}{state.pins.includes(r.id)&&<strong className="ix-pin-tag"> · Pinned</strong>}</span>
                  <small>{r.time}</small>
                </button>
              ))}
            </div>
            {record ? <article className="detail">
              <p className="eyebrow">
                {record.source} / {record.id}
              </p>
              <h3>{record.title}</h3>
              <small>{record.time} UTC</small>
              <p className="preserve">{record.detail}</p>
              <button
                disabled={!pinned && atLimit}
                onClick={() =>
                  act({ type: "pin", id: record.id, pinned: !pinned })
                }
              >
                {pinned ? "Unpin record" : "Pin to report"}
              </button>
            </article> : <p>No matching evidence. Clear or change your filters to continue.</p>}
          </div>
        </section>
      )}
      {view === "Report" && (
        <section className="panel">
          <h2>Incident report</h2>
          <p>
            {job.reportInstructions}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (ready) act({ type: "submit", attempt: state.attempt });
            }}
          >
            <div className="fields">
              {job.questions.map((q) => (
                <label key={q.id}>
                  {q.label}
                  <select
                    aria-label={q.label}
                    required
                    value={state.answers[q.id] ?? ""}
                    onChange={(e) =>
                      act({ type: "answer", id: q.id, value: e.target.value })
                    }
                  >
                    <option value="" disabled>
                      Select a finding
                    </option>
                    {q.options.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <p>
              Evidence ({state.pins.length}/{job.citations.length}) ·{" "}
              {state.pins.join(" + ") || "No records pinned"}
            </p>
            <p className="note">
              Maximum reward {money(state.contracts.accepted?.jobId === job.id ? state.contracts.accepted.maxReward : job.maxReward)} · Failed report costs up to{" "}
              {money(job.maxReward * job.failureRate)}.
            </p>
            <button className="primary" disabled={!ready}>
              Submit report
            </button>
          </form>
        </section>
      )}
      {view === "Reference" && <Glossary />}
      {view === "Hints" && (
        <section className="panel">
          <h2>Supervisor hints</h2>
          <p>
            Purchased hints stay available for this job. The final hint gives
            the complete answer.
          </p>
          {job.hints.slice(0, state.hints).map((h, i) => (
            <article className="hint" key={i}>
              <small>
                Hint {i + 1} / {job.hints.length}
              </small>
              <p>{h.text}</p>
            </article>
          ))}
          {hint && (
            <div className="actions">
              {confirmHint ? (
                <>
                  <span>
                    Spend {money(hint.price)} on hint {state.hints + 1}?{" "}
                    {hint.price === state.balance
                      ? "This will end your campaign."
                      : ""}
                  </span>
                  <button
                    className="primary"
                    disabled={state.balance < hint.price}
                    onClick={() => {
                      act({ type: "hint", index: state.hints });
                      setConfirmHint(false);
                    }}
                  >
                    Confirm purchase
                  </button>
                  <button onClick={() => setConfirmHint(false)}>Cancel</button>
                </>
              ) : (
                <button
                  disabled={state.balance < hint.price}
                  onClick={() => setConfirmHint(true)}
                >
                  Buy hint {state.hints + 1} · {money(hint.price)}
                </button>
              )}
              {state.balance < hint.price && <span>Insufficient funds</span>}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
