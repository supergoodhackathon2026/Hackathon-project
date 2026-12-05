import { useState } from "react";
import { money, type Action, type State } from "./game";
import type { InvestigationJob } from "./jobs";

type Props = { state: State; job: InvestigationJob; act: (action: Action) => void };
export function Investigation({ state, job, act }: Props) {
  const [view, setView] = useState("Evidence");
  const [source, setSource] = useState("All sources");
  const [selected, select] = useState(job.records[0].id);
  const [confirmHint, setConfirmHint] = useState(false);
  const records = job.records.filter(
    (r) => source === "All sources" || r.source === source,
  );
  const record = records.find((r) => r.id === selected) ?? records[0];
  const pinned = state.pins.includes(record.id);
  const hint = job.hints[state.hints];
  const ready =
    state.pins.length === job.citations.length && job.questions.every((q) => state.answers[q.id]);
  return (
    <>
      <header className="pagehead">
        <p className="eyebrow">Case {job.id.toUpperCase()} / {job.company}</p>
        <h1>{job.title}</h1>
        <p>{job.briefing}</p>
      </header>
      <nav className="tabs" aria-label="Investigation views">
        {["Evidence", "Report", "Hints"].map((t) => (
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
          <div className="toolbar">
            <label>
              Source{" "}
              <select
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
            <small>{job.date} · UTC</small>
          </div>
          <div className="split">
            <div className="records">
              {records.map((r) => (
                <button
                  className="record"
                  key={r.id}
                  aria-pressed={record.id === r.id}
                  onClick={() => select(r.id)}
                >
                  <code>{r.id}</code>
                  <span>{r.title}</span>
                  <small>{r.time}</small>
                </button>
              ))}
            </div>
            <article className="detail">
              <p className="eyebrow">
                {record.source} / {record.id}
              </p>
              <h3>{record.title}</h3>
              <small>{record.time} UTC</small>
              <p className="preserve">{record.detail}</p>
              <button
                disabled={!pinned && state.pins.length === job.citations.length}
                onClick={() =>
                  act({ type: "pin", id: record.id, pinned: !pinned })
                }
              >
                {pinned ? "Unpin record" : "Pin to report"}
              </button>
            </article>
          </div>
          <p className="note">
            Report citations ({state.pins.length}/{job.citations.length}) ·{" "}
            {state.pins.join(" + ") || "No records pinned"}
          </p>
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
    </>
  );
}
