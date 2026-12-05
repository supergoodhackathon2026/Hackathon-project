import { createRoot } from "react-dom/client";
import { useState } from "react";
import { job, money } from "./game";
import { useCampaign } from "./useCampaign";
import { Investigation } from "./Investigation";
import { Office } from "./Office";
import "./style.css";

function App() {
  const { state, campaign, update, warning } = useCampaign();
  const [screen, setScreen] = useState<"menu" | "dashboard" | "case" | "office">("menu");
  const [confirm, setConfirm] = useState(false);
  const menu = screen === "menu" || !state;
  function fresh() {
    void update("reset").then(() => {
      setConfirm(false);
      setScreen("dashboard");
    });
  }
  function restart() {
    if (campaign || warning) setConfirm(true);
    else fresh();
  }
  return (
    <>
      <header className="mast">
        <span className="brand">
          <b className="mark" aria-hidden="true">
            N
          </b>{" "}
          NIGHT SHIFT
        </span>
        <span className="mastRight">
          {menu
            ? "Investigation workstation"
            : state.career + " / " + money(state.balance)}
        </span>
      </header>
      <main>
        {warning && (
          <p role="status" className="notice">
            {warning}
          </p>
        )}
        {confirm ? (
          <section className="panel confirm">
            <h1>Restart campaign?</h1>
            <p>
              This replaces the local campaign, including its reports, purchases
              and balance.
            </p>
            <div className="actions">
              <button className="primary" onClick={fresh}>
                Restart campaign
              </button>
              <button onClick={() => setConfirm(false)}>Cancel</button>
            </div>
          </section>
        ) : menu ? (
          <div className="menu">
            <section>
              <p className="eyebrow">Digital investigations division</p>
              <h1 className="title">
                Night Shift<span>.</span>
              </h1>
              <p className="intro">
                Take the intern desk. Follow the evidence and file your first
                incident report.
              </p>
              <div className="actions">
                <button className="primary" onClick={restart}>
                  New Game
                </button>
                <button
                  disabled={!campaign}
                  onClick={() =>
                    setScreen(state?.status === "active" ? "case" : "dashboard")
                  }
                >
                  Continue Game
                </button>
              </div>
            </section>
            <aside className="dossier">
              <div className="dossierTop">
                CASE FILE <span>ND–014</span>
              </div>
              <div aria-hidden="true" className="signal">
                {[
                  20, 30, 18, 48, 28, 60, 36, 24, 95, 67, 38, 49, 28, 64, 43,
                  20, 28, 16,
                ].map((n, i) => (
                  <i key={i} style={{ height: n + "%" }} />
                ))}
              </div>
              <p className="eyebrow">{job.company}</p>
              <h2>{job.title}</h2>
              <small>Authentication &amp; file activity</small>
            </aside>
          </div>
        ) : (
          <>
            <nav className="topnav" aria-label="Campaign navigation">
              <button onClick={() => setScreen("menu")}>Main menu</button>
              <button onClick={() => setScreen("office")}>Office studio</button>
              {screen === "case" && (
                <button onClick={() => setScreen("dashboard")}>
                  Dashboard
                </button>
              )}
              <button onClick={restart}>Restart</button>
            </nav>
            {screen === "office" ? (
              <Office />
            ) : state.balance <= 0 ? (
              <section className="panel">
                <p className="eyebrow">Career ended</p>
                <h1>Bankruptcy</h1>
                <p>Your balance reached $0. Your internship has ended.</p>
                {state.result && (
                  <p>
                    Last report: {state.result.tier} · {state.result.score}/100
                    · {money(state.result.delta)}
                  </p>
                )}
                <button onClick={restart}>Restart campaign</button>
              </section>
            ) : screen === "case" && state.status === "active" ? (
              <Investigation key={campaign!.id} state={state} act={update} />
            ) : screen === "case" && state.result ? (
              <section className="panel">
                <p className="eyebrow">Report review / ND–014</p>
                <h1>{state.result.tier}</h1>
                <p className="intro">
                  {state.result.score}/100 · {money(state.result.delta)}{" "}
                  settlement
                </p>
                {job.questions.map((q) => (
                  <div className="review" key={q.id}>
                    <strong>
                      {q.label} · {state.answers[q.id]}
                    </strong>
                    <p>
                      {state.answers[q.id] === q.answer
                        ? q.reason
                        : "Recheck this finding against the original records."}
                    </p>
                  </div>
                ))}
                <p>
                  Supporting records ·{" "}
                  {state.pins.filter((id) => job.citations.includes(id)).length}
                  /2 directly linked the sign-in to the export.
                </p>
                <div className="actions">
                  {state.result.tier === "Failed" && (
                    <button
                      className="primary"
                      onClick={() => update({ type: "retry" })}
                    >
                      Revise report
                    </button>
                  )}
                  <button onClick={() => setScreen("dashboard")}>
                    Return to dashboard
                  </button>
                </div>
              </section>
            ) : (
              <>
                <header className="pagehead">
                  <p className="eyebrow">Career workstation</p>
                  <h1>Intern dashboard</h1>
                </header>
                <dl className="stats">
                  {[
                    ["Position", state.career],
                    ["Balance", money(state.balance)],
                    ["Reputation", state.reputation + " / 100"],
                    ["Completed jobs", state.completed.length],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <section className="panel">
                  <p className="eyebrow">
                    {state.status === "available"
                      ? "Available jobs"
                      : state.status === "active"
                        ? "Active job"
                        : "Filed reports"}
                  </p>
                  <h2>{job.title}</h2>
                  <small>
                    {job.company} · {job.difficulty}
                  </small>
                  <p>{job.briefing}</p>
                  <button
                    className="primary"
                    onClick={() => {
                      if (state.status === "available")
                        void update({ type: "start" });
                      setScreen("case");
                    }}
                  >
                    {state.status === "available"
                      ? "Open job"
                      : state.status === "active"
                        ? "Resume investigation"
                        : "View results"}
                  </button>
                  {state.completed.length > 0 && (
                    <p>
                      Prototype complete. You have finished the available job.
                    </p>
                  )}
                </section>
                <details className="panel">
                  <summary>
                    Financial transactions ({state.ledger.length})
                  </summary>
                  {state.ledger.map((t) => (
                    <div className="entry" key={t.id}>
                      <span>{t.label}</span>
                      <strong>{money(t.amount)}</strong>
                    </div>
                  ))}
                </details>
              </>
            )}
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
