import { createRoot } from "react-dom/client";
import { useState } from "react";
import { job as northline, money, findJob, eligibleJobs, campaignComplete } from "./game";
import { careers, careerRank, jobs } from "./jobs";
import { useCampaign } from "./useCampaign";
import { Patching } from "./simulations/patching/Patching";
import { Investigation } from "./Investigation";
import { Staff } from "./Staff";
import { Office } from "./Office";
import "./style.css";

function App() {
  const [screen, setScreen] = useState<"menu" | "dashboard" | "case" | "office">("menu");
  const { state, campaign, update, warning } = useCampaign(screen !== "menu");
  const [confirm, setConfirm] = useState(false);
  const menu = screen === "menu" || !state;
  const job = findJob(state?.activeJobId ?? null) ?? northline;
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
              <p className="eyebrow">{northline.company}</p>
              <h2>{northline.title}</h2>
              <small>Authentication &amp; file activity</small>
            </aside>
          </div>
        ) : (
          <>
            <nav className="topnav" aria-label="Campaign navigation">
              <button onClick={() => setScreen("menu")}>Main menu</button>
              {screen !== "dashboard" && (
                <button onClick={() => setScreen("dashboard")}>
                  Dashboard
                </button>
              )}
              {screen !== "office" && state.balance > 0 && <button onClick={() => setScreen("office")}>Office</button>}
              {screen === "office" && state.status === "active" && state.balance > 0 && <button onClick={() => setScreen("case")}>{job.kind === "investigation" ? "Resume investigation" : "Resume job"}</button>}
              <button onClick={restart}>Restart</button>
            </nav>
            {state.balance <= 0 ? (
              <section className="panel">
                <p className="eyebrow">Career ended</p>
                <h1>Bankruptcy</h1>
                <p>Your balance reached $0. Your cybersecurity career has ended.</p>
                {state.result && (
                  <p>
                    Last report: {state.result.tier} · {state.result.score}/100
                    · {money(state.result.delta)}
                  </p>
                )}
                <button onClick={restart}>Restart campaign</button>
              </section>
            ) : screen === "office" ? (
              <Office key={campaign!.id} balance={state.balance} office={state.office} act={action => void update(action)} />
            ) : screen === "case" && state.status === "active" ? (
              job.kind==="simulation" && state.simulation ? <Patching key={campaign!.id+"/"+job.id+"/"+state.attempt} config={job.config} controlled={state.simulation} onAction={action=>{ if(action.type==="hint"){const hint=job.hints[state.hints];if(hint && hint.price<=state.balance && window.confirm("Spend "+money(hint.price)+" on hint?"+(hint.price===state.balance?" This will end your campaign.":"")))void update({type:"hint",index:state.hints,jobId:job.id});}else void update({type:"simulation",jobId:job.id,attempt:state.attempt,step:state.simulationStep??0,action});}}/> : job.kind==="investigation" ? <Investigation key={campaign!.id + "/" + job.id} state={state} job={job} act={(action) => { void update({ ...action, jobId: job.id }); }} /> : null
            ) : screen === "case" && state.result ? (
              <section className="panel">
                <p className="eyebrow">Report review / {job.id.toUpperCase()}</p>
                <h1>{state.result.tier}</h1>
                <p className="intro">
                  {state.result.score}/100 · {money(state.result.delta)}{" "}
                  settlement
                </p>
                {job.kind==="investigation" && job.questions.map((q) => (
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
                {job.kind==="investigation" && <p>
                  Supporting records ·{" "}
                  {state.pins.filter((id) => job.citations.includes(id)).length}
                  /{job.citations.length} directly supported the findings.
                </p>}{job.kind==="simulation" && <p>{state.simulation?.feedback} · Rejected deployments: {state.simulation?.mistakes}</p>}
                <div className="actions">
                  {state.result.tier === "Failed" && (
                    <button
                      className="primary"
                      onClick={() => update({ type: "retry", jobId: job.id })}
                    >
                      Retry job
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
                  <h1>{state.career} dashboard</h1>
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
                {state.activeJobId && (
                  <section className="panel">
                    <p className="eyebrow">{state.status === "active" ? "Active job" : "Latest filed report"}</p>
                    <h2>{job.title}</h2>
                    <small>{job.company} · {job.difficulty}</small>
                    <p>{job.briefing}</p>
                    <button className="primary" onClick={() => setScreen("case")}>
                      {state.status === "active" ? "Resume job" : "View results"}
                    </button>
                  </section>
                )}
                {state.status !== "active" && state.result?.tier !== "Failed" && (
                  <section className="panel">
                    <p className="eyebrow">Available jobs</p>
                    {eligibleJobs(state).map((available) => (
                      <article className="review" key={available.id}>
                        <h2>{available.title}</h2>
                        <small>{available.company} · {available.career} · {available.difficulty}</small>
                        <p>{available.briefing}</p>
                        <p>Maximum reward {money(available.maxReward)}</p>
                        <button className="primary" onClick={async () => {
                          await update({ type: "start", jobId: available.id });
                          setScreen("case");
                        }}>Open job</button>
                      </article>
                    ))}
                    {campaignComplete(state) ? (
                      <p role="status">Prototype campaign complete. All current jobs are finished.</p>
                    ) : eligibleJobs(state).length === 0 ? (
                      <p>No jobs available at your current career position.</p>
                    ) : null}
                  </section>
                )}
                <section className="panel">
                  <p className="eyebrow">Career progression</p>
                  {state.office.plaques.length > 0 && <p role="status">Earned plaques: {state.office.plaques.map(p => p.title).join(", ")}. <button onClick={() => setScreen("office")}>View office</button></p>}
                  <h2>{state.career}</h2>
                  {state.career === "Intern" && <p>{state.completed.length} / {careers[0].completedRequired} Intern jobs completed toward Junior promotion.</p>}
                  {state.career === "Junior" && <p role="status">Promoted to Junior. {jobs.filter(j=>j.career==="Junior" && state.completed.includes(j.id)).length} / {careers[careerRank(state.career)].completedRequired} Junior jobs completed toward Senior Analyst promotion.</p>}
                  {state.career === "Senior Analyst" && <p role="status">Promoted to Senior Analyst.</p>}
                  {state.completed.map(id => (
                    <p key={id}>{findJob(id)?.title} · {state.reports[id]?.tier} · {state.reports[id]?.score}/100</p>
                  ))}
                </section>
                <Staff state={state} hire={employeeId => void update({ type: "hire", employeeId })} />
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
