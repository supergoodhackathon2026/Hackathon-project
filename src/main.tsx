import { createRoot } from "react-dom/client";
import { useState } from "react";
import { job as northline, money, findJob, campaignComplete } from "./game";
import { jobs } from "./jobs";
import { useCampaign } from "./useCampaign";
import { Patching } from "./simulations/patching/Patching";
import { Investigation } from "./Investigation";
import { InvestigationFeedback } from "./investigation/Feedback";
import { Staff } from "./Staff";
import { Office } from "./OfficeView";
import { ContractBoard, ContractTerms } from "./contracts/ContractBoard";
import type { ContractAction } from "./contracts/contracts";
import { BankruptcyCutscene } from "./BankruptcyCutscene";
import { CampaignVictory } from "./CampaignVictory";
import {OperationsDesk} from "./operations/OperationsDesk";
import {CampaignFrame} from "./operations/CampaignFrame";
import {inspect,objectiveVerification} from "./operations/runtime";
import {promotionProgress} from "./operations/orientation";
import {clientBriefings} from "./operations/clientBriefings";
import {economyAdapter} from "./economy/adapter";
import {policyFor} from "./economy/policy";
import {deriveAchievements} from "./recognition/achievements";
import {AchievementCollection,RecognitionNotice,RecognitionAnnouncement,useRecognition,RecognitionSummary} from "./recognition/Recognition";
import "./style.css";

function App() {
  const [screen, setScreen] = useState<"menu" | "dashboard" | "case" | "office">("menu");
  const { state, campaign, update, warning, readCurrent } = useCampaign(screen !== "menu");
  const [confirm, setConfirm] = useState(false);
  const [contractNotice, setContractNotice] = useState("");
  // UI-only route memory, scoped to campaign + attempt. Not a second save.
  const [applicationRoute, setApplicationRoute] = useState<{scope:string;id:string|null}>({scope:"",id:null});
  const routeScope=campaign?.id+"/"+state?.attempt;
  const selectedApplication=applicationRoute.scope===routeScope?applicationRoute.id:null;
  const menu = !state || (screen === "menu" && state.balance > 0);
  const achievements=state?deriveAchievements(state):[];
  const recognition=useRecognition(campaign?.id??null,achievements,!menu&&!confirm);
  const recognitionNotice=<RecognitionNotice {...recognition}/>;
  const economy=economyAdapter(policyFor(state?.economyVersion??1));
  const job = economy.findJob(state?.activeJobId ?? null) ?? economy.findJob(northline.id)!;
  const offersCatalogue=economy.jobs.map(j=>campaign?.experience && clientBriefings[j.id]?{...j,briefing:clientBriefings[j.id].briefing}:j);
  function fresh() {
    void update("reset").then(ok => {
      if (!ok) return;
      setContractNotice("");
      setConfirm(false);
      setScreen("dashboard");
    });
  }
  async function selectContract(action: ContractAction) {
    const ok = await update({...action, experience:campaign?.experience});
    setContractNotice(ok ? "" : "Offer no longer available. Review the current quotes and try again.");
    if (ok && action.type === "acceptContract") setScreen("case");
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
      <RecognitionAnnouncement items={recognition.announcement}/>
      <main className={!menu && campaign?.experience && !confirm ? "live-campaign" : undefined}>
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
          <CampaignFrame key={campaign!.id} enabled={!!campaign?.experience && screen!=="office"} state={state} act={a=>void update(a)} recognition={recognitionNotice}>
            {state.balance > 0 && <nav className="topnav" aria-label="Campaign navigation">
              <button onClick={() => setScreen("menu")}>Main menu</button>
              {screen !== "dashboard" && (
                <button onClick={() => setScreen("dashboard")}>
                  Dashboard
                </button>
              )}
              {screen !== "office" && state.balance > 0 && <button onClick={() => setScreen("office")}>Office</button>}
              {screen === "office" && state.status === "active" && state.balance > 0 && <button onClick={() => setScreen("case")}>{job.kind === "investigation" ? "Resume investigation" : "Resume job"}</button>}
              <button onClick={restart}>Restart</button>
            </nav>}
            {state.balance <= 0 ? (
              <BankruptcyCutscene balance={state.balance} career={state.career} completedJobs={state.completed.length} reputation={state.reputation} onRestart={restart} />
            ) : screen === "office" ? (
              <Office key={campaign!.id} balance={state.balance} office={state.office} economyVersion={state.economyVersion} act={action => void update(action)} />
            ) : screen === "case" && state.status === "active" ? (
              <><ContractTerms contract={state.contracts.accepted} job={job} />
              {state.operations ? <OperationsDesk key={state.attempt} state={state} act={update} readCurrent={readCurrent} activeApplicationId={selectedApplication} onApplicationChange={id=>setApplicationRoute({scope:routeScope,id})}/> : job.kind==="simulation" && state.simulation ? <Patching key={campaign!.id+"/"+job.id+"/"+state.attempt} config={job.config} controlled={state.simulation} onAction={action=>{ if(action.type==="hint"){const hint=job.hints[state.hints];if(hint && hint.price<=state.balance && window.confirm("Spend "+money(hint.price)+" on hint?"+(hint.price===state.balance?" This will end your campaign.":"")))void update({type:"hint",index:state.hints,jobId:job.id});}else void update({type:"simulation",jobId:job.id,attempt:state.attempt,step:state.simulationStep??0,action});}}/> : job.kind==="investigation" ? <Investigation key={campaign!.id + "/" + job.id} state={state} job={job} act={(action) => { void update({ ...action, jobId: job.id }); }} /> : null}</>
            ) : screen === "case" && state.result ? (
              <section className="panel">
                <p className="eyebrow">Report review / {job.id.toUpperCase()}</p>
                <h1>{state.result.tier}</h1>
                <p className="intro">
                  {state.result.score}/100 · {money(state.result.delta)}{" "}
                  settlement
                </p>
                <ContractTerms contract={state.result.contract ?? null} job={job} settled />
                {state.operations && <section><h2>Service verification report</h2><p>{state.result.serviceReport?.summary}</p><p>{state.result.tier==="Failed"?"Client requirements remain open. Revise the configuration and verify again.":"The client accepted the verified service configuration."}</p><ul>{(state.result.serviceReport?.objectives ?? inspect(state.operations).objectives).map(o=><li key={o.id}>{o.achieved?"Passed":"Unresolved"} · {o.feedback}</li>)}</ul></section>}
                {!state.operations && job.kind==="investigation" && <InvestigationFeedback state={state} job={job} />}
                {job.kind==="simulation" && <p>{state.simulation?.feedback} · Rejected deployments: {state.simulation?.mistakes}</p>}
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
                    ...(!campaign?.experience ? [["Position", state.career], ["Balance", money(state.balance)]] : []),
                    ["Reputation", state.reputation + " / 100"],
                    ["Completed jobs", state.completed.length + " / " + jobs.length],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <section className="panel" aria-label="Promotion progress">
                  <p className="eyebrow">Career progression</p>
                  {state.career === "Intern" && <p>{promotionProgress(state).completed} / {promotionProgress(state).required} Intern jobs completed toward Junior promotion.</p>}
                  {state.career === "Junior" && <p role="status">Promoted to Junior. {promotionProgress(state).completed} / {promotionProgress(state).required} Junior jobs completed toward Senior Analyst promotion.</p>}
                  {state.career === "Senior Analyst" && <p role="status">Promoted to Senior Analyst.</p>}
                  {state.career === "Senior Analyst" && !campaignComplete(state) && <p>{promotionProgress(state).completed} / {promotionProgress(state).required} Senior Analyst jobs completed toward campaign completion.</p>}
                  <div className="nsr-progress"><progress value={promotionProgress(state).completed} max={promotionProgress(state).required} aria-label="Current career level progress"/><span>{promotionProgress(state).completed} / {promotionProgress(state).required} assignments</span></div>
                </section>
                <AchievementCollection achievements={achievements}/>
                {state.activeJobId && (
                  <section className="panel">
                    <p className="eyebrow">{state.status === "active" ? "Active job" : "Latest filed report"}</p>
                    <h2>{job.title}</h2>
                    <small>{job.company} · {job.difficulty}</small>
                    {state.status === "active" && <p>{state.operations ? clientBriefings[job.id].briefing : job.briefing}</p>}
                    {state.status === "active" && state.operations && <p>{objectiveVerification(state.operations).filter(o=>o.status==="verified").length} / {objectiveVerification(state.operations).length} objectives verified · {state.operations.state.verified?"Final checks current":"Final verification required"}</p>}
                    {state.status === "result" && state.result && <p>{state.result.tier} · {state.result.score}/100 · {money(state.result.delta)} settlement</p>}
                    <ContractTerms contract={state.contracts.accepted ?? state.result?.contract ?? null} job={job} settled={state.status === "result"} />
                    <button className="primary" onClick={() => setScreen("case")}>
                      {state.status === "active" ? "Resume job" : "View results"}
                    </button>
                  </section>
                )}
                {state.status !== "active" && state.result?.tier !== "Failed" && (
                  <>
                    {contractNotice && <p role="status">{contractNotice}</p>}
                    {campaignComplete(state) ? (
                      <><CampaignVictory career={state.career} balance={state.balance} reputation={state.reputation} completedJobs={state.completed.length} earnedPlaques={state.office.plaques.map(p=>p.title)} assistantCount={state.assistants.length} onReturnToOffice={()=>setScreen("office")} onRestart={restart} recognition={<RecognitionSummary achievements={achievements}/>} /></>
                    ) : <ContractBoard context={state} contracts={state.contracts} catalog={offersCatalogue} config={economy.companies} onAction={action => void selectContract(action)} />}
                  </>
                )}
                <section className="panel">
                  <p className="eyebrow">Completed assignments</p>
                  {state.office.plaques.length > 0 && <p role="status">Earned plaques: {state.office.plaques.map(p => p.title).join(", ")}. <button onClick={() => setScreen("office")}>View office</button></p>}
                  <ul className="nsr-assignments">{state.completed.map(id => (
                    <li key={id}><strong>{findJob(id)?.title}</strong><span>{state.reports[id]?.tier} · {state.reports[id]?.score}/100</span>{state.reports[id]?.contract && <small>{state.reports[id]?.contract?.companyName} · Maximum {money(state.reports[id]!.contract!.maxReward)}</small>}</li>
                  ))}</ul>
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
          </CampaignFrame>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
