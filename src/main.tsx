import { createRoot } from "react-dom/client";
import { useState,useEffect,useMemo } from "react";
import {JobDebrief,historyForReport,reportKey} from "./debrief";
import {usePreferences} from "./preferences";
import {knowledgeFor} from "./education/progression";
import {EducationProvider,KnowledgeLibrary} from "./education/Education";
import {ReadingSession} from "./education/reading-session";
import {changeEducation,type EducationAction} from "./education/preferences";
import {TrainingEntryContext,TrainingEntry,TrainingRoute} from "./simulations/training/TrainingRoute";
import {PracticeCenter} from "./practice/PracticeCenter";
import {projectAchievements} from "./recognition/achievements";
import {AchievementPage,RecognitionNotice,RecognitionAnnouncement,useRecognition,RecognitionSummary} from "./recognition/Recognition";
import {PlayerSettings} from "./PlayerSettings";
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
import {objectiveVerification} from "./operations/runtime";
import {promotionProgress} from "./operations/orientation";
import {clientBriefingFor} from "./operations/clientBriefings";
import {economyAdapter} from "./economy/adapter";
import {policyFor,type CampaignMode} from "./economy/policy";
import {careerMap} from "./puzzle/rules";
import {CareerMapView,displayMapTitle} from "./workstation/presentation/CareerMapView";
import {listOffers} from "./contracts/contracts";
import {HarmFeedback} from "./workstation/presentation/HarmFeedback";
import "./style.css";
import "./workstation/presentation/player-experience.css";

function App({mode,onMode}:{mode:CampaignMode;onMode:(mode:CampaignMode)=>void}) {
  const developer=mode==="developer";
  const [guidedTesting,setGuidedTesting]=useState(true);
  const [screen, setScreen] = useState<"menu" | "dashboard" | "case" | "office" | "report">("menu");
  const [mapBusy,setMapBusy]=useState(false);
  const [mapNotice,setMapNotice]=useState("");
  const [careerPage,setCareerPage]=useState<"map"|"achievements"|null>(null);
  const [reportSelection,setReportSelection]=useState<{scope:string;id:string;attempt?:number}|null>(null);
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [practiceOpen,setPracticeOpen]=useState(false);
  const [libraryOpen,setLibraryOpen]=useState(false);
  const [training,setTraining]=useState<{restart:boolean}|null>(null);
  const [importEpoch,setImportEpoch]=useState(0);
  const {preferences,change:changePreferences,warning:preferencesWarning}=usePreferences(mode);
  const { state, campaign, update, executeAssistantTask, warning, readCurrent,backupToken,importSave,exportSave } = useCampaign(screen !== "menu"&&screen!=="report"&&!settingsOpen&&!practiceOpen&&!training&&!libraryOpen&&!careerPage,mode,(screen!=="menu"||settingsOpen||practiceOpen||libraryOpen||!!careerPage)&&!training);
  useEffect(()=>{document.documentElement.dataset.reducedMotion=String(preferences.reducedMotion);return()=>{delete document.documentElement.dataset.reducedMotion;};},[preferences.reducedMotion]);
  const [confirm, setConfirm] = useState(false);
  const [contractNotice, setContractNotice] = useState("");
  useEffect(()=>{if(developer&&campaign&&screen==="menu"&&!settingsOpen)setScreen(state?.status==="active"?"case":"dashboard");},[developer,campaign?.id]);
  // UI-only route memory, scoped to campaign + attempt. Not a second save.
  const [applicationRoute, setApplicationRoute] = useState<{scope:string;id:string|null}>({scope:"",id:null});
  const routeScope=campaign?.id+"/"+state?.attempt;
  const selectedApplication=applicationRoute.scope===routeScope?applicationRoute.id:null;
  const menu = !state || (screen === "menu" && state.balance > 0);
  const achievements=state?projectAchievements(state):[];
  const recognition=useRecognition(campaign?campaign.id+"/"+importEpoch:null,developer?[]:achievements,!developer&&!menu&&!confirm&&!settingsOpen&&!practiceOpen&&!training&&!libraryOpen&&!careerPage);
  const recognitionNotice=<RecognitionNotice {...recognition}/>;
  const economy=economyAdapter(policyFor(state?.economyVersion??1));
  const job = economy.findJob(state?.activeJobId ?? null) ?? economy.findJob(northline.id)!;
  const historicalJob=reportSelection?.scope===campaign?.id+"/"+importEpoch?economy.findJob(reportSelection.id):undefined;
  const historicalResult=historicalJob?(reportSelection?.attempt!==undefined&&state?.puzzle?(state.puzzle.recoveries[reportSelection.attempt]?.jobId===historicalJob.id?state.puzzle.recoveries[reportSelection.attempt]?.result:state.puzzle.paid[historicalJob.id]?.attempt===reportSelection.attempt?state.puzzle.paid[historicalJob.id]?.result:undefined):state?.reports[historicalJob.id]):undefined;
  const reportJob=screen==="report"?historicalJob:screen==="case"&&state?.status==="result"?job:undefined;
  const reportResult=screen==="report"?historicalResult:reportJob?state?.result:undefined;
  // Work-clock events after filing cannot change the selected report history.
  const journalRevision=campaign?JSON.stringify(campaign.events.slice(0,campaign.events.reduce((end,event,index)=>event.type==="work"?end:index+1,0))):undefined;
  const resultKey=reportResult?reportKey(reportResult):undefined;
  const reportHistory=useMemo(()=>campaign&&reportJob&&reportResult?historyForReport(campaign,reportJob.id,reportResult):undefined,[campaign?.id,importEpoch,journalRevision,reportJob?.id,resultKey]);
  function openReport(id:string,attempt?:number){if(campaign&&(state?.reports[id]||attempt!==undefined&&state?.puzzle?.recoveries[attempt]?.jobId===id)){setReportSelection({scope:campaign.id+"/"+importEpoch,id,attempt});setScreen("report");}}
  const map=state?.puzzle?careerMap({...state,puzzle:state.puzzle},economy.jobs.map(j=>j.id)):null;
  const offersCatalogue=economy.jobs.map(j=>campaign?.experience && clientBriefingFor(j.id,state?.scenarioVersion)?{...j,briefing:clientBriefingFor(j.id,state?.scenarioVersion)!.briefing}:j);
  async function chooseMapJob(id:string){
    if(mapBusy||!state||!map?.some(e=>e.id===id&&e.canStartPaid))return;
    if(developer){setMapBusy(true);try{if(await update({type:"start",jobId:id,experience:"operations-v1"})){setScreen("case");setCareerPage(null);}}finally{setMapBusy(false);}return;}
    const offer=listOffers(state,state.contracts,offersCatalogue,economy.companies).find(o=>o.jobId===id&&o.direct&&o.eligible);
    if(!offer){setMapNotice("No current eligible offer. Return to the dashboard and review the contract board.");return;}
    setMapBusy(true);setMapNotice("");try{if(await selectContract({type:"acceptContract",jobId:id,offerId:offer.id,quotedMaxReward:offer.maxReward}))setCareerPage(null);else setMapNotice("The offer is no longer available. Review the current career map.");}finally{setMapBusy(false);}
  }
  async function recoverMapJob(id:string){if(mapBusy||!map?.some(e=>e.id===id&&e.canStartRecovery))return;setMapBusy(true);setMapNotice("");try{if(await update({type:"startRecovery",jobId:id})){setScreen("case");setCareerPage(null);}else setMapNotice("Recovery is no longer available. Review the current career map.");}finally{setMapBusy(false);}}
  function fresh() {
    void update("reset").then(ok => {
      if (!ok) return;
      setCareerPage(null);
      setContractNotice("");
      setReportSelection(null);
      setConfirm(false);
      setScreen("dashboard");
    });
  }
  async function selectContract(action: ContractAction) {
    const ok = await update({...action, experience:campaign?.experience});
    setContractNotice(ok ? "" : "Offer no longer available. Review the current quotes and try again.");
    if (ok && action.type === "acceptContract") setScreen("case");
    return ok;
  }
  function restart() {
    if (campaign || warning) setConfirm(true);
    else fresh();
  }
  function updateEducation(action:EducationAction){changePreferences(previous=>{const next=changeEducation({version:1,enabled:previous.contextualGuidance,seen:previous.educationSeen},action);return {...previous,contextualGuidance:next.enabled,educationSeen:[...next.seen]};});}
  return (
    <EducationProvider knowledge={knowledgeFor(state?.puzzle,state?.status==="active"?state.activeJobId??undefined:undefined,mode,state?.scenarioVersion)} preferences={{version:1,enabled:preferences.contextualGuidance,seen:preferences.educationSeen}} onAction={updateEducation}>
    <TrainingEntryContext.Provider value={developer?null:restart=>setTraining({restart:!!restart})}>
      <RecognitionAnnouncement items={recognition.announcement}/>
      <header className="mast">
        <span className="brand">
          <b className="mark" aria-hidden="true">
            H
          </b>{" "}
          HELP DESK
        </span>
        {developer&&<><strong className="hd-sandbox-label" role="status">Developer Mode · isolated sandbox</strong><button onClick={()=>onMode("campaign")}>Exit Developer Mode</button></>}
        <span className="mastRight">
          {menu
            ? "Investigation workstation"
            : developer?"All levels · no financial restrictions":state.career + " / " + money(state.balance)}
        </span>
        {!menu&&!settingsOpen&&!practiceOpen&&!training&&!libraryOpen&&!careerPage&&!confirm&&<button onClick={()=>setLibraryOpen(true)}>Knowledge library</button>}
        {!menu&&!settingsOpen&&!practiceOpen&&!training&&!libraryOpen&&!careerPage&&!confirm&&<button onClick={()=>setSettingsOpen(true)}>Settings &amp; saves</button>}
      </header>
      <main className={!menu && campaign?.experience && !confirm && !settingsOpen && !practiceOpen && !training && !libraryOpen && !careerPage ? "live-campaign" : undefined}>
        {warning && (
          <p role="status" className="notice">
            {warning}
          </p>
        )}
        {settingsOpen&&<PlayerSettings mode={mode} preferences={preferences} onChange={changePreferences} warning={preferencesWarning} hasCampaign={!!campaign} exportSave={exportSave} backupToken={backupToken} importSave={importSave} onClose={()=>setSettingsOpen(false)} onImported={()=>{setImportEpoch(i=>i+1);setCareerPage(null);setReportSelection(null);setApplicationRoute({scope:"",id:null});setConfirm(false);setContractNotice("");setScreen("menu");setSettingsOpen(false);}}/>}
        <ReadingSession scope={[campaign?.id??"",mode,state?.activeJobId??"",state?.attempt??0,state?.scenarioVersion??1,importEpoch].join("/")}>
          {libraryOpen&&<KnowledgeLibrary readingKey="global" onClose={()=>setLibraryOpen(false)}/>}
        </ReadingSession>
        {training&&<TrainingRoute restart={training.restart} onExit={()=>setTraining(null)} careerLabel={campaign?"Continue career":"Begin career"} onBeginCareer={()=>{setTraining(null);if(campaign)setScreen(state?.status==="active"?"case":"dashboard");else restart();}} onReturnToMenu={()=>{setTraining(null);setScreen("menu");}}/>}
        {practiceOpen&&state&&campaign&&<PracticeCenter key={campaign.id+"/"+importEpoch} state={state} campaign={campaign} initialTab={state.puzzle?"statistics":"practice"} onExit={()=>setPracticeOpen(false)} onReviewReport={(id,attempt)=>{setPracticeOpen(false);openReport(id,attempt);}}/>}
        {careerPage==="map"&&map&&<CareerMapView developer={developer} entries={map} busy={mapBusy} notice={mapNotice} titleFor={id=>displayMapTitle(id,x=>economy.findJob(x)?.title)} onSelect={id=>void chooseMapJob(id)} onRecovery={id=>void recoverMapJob(id)} onResume={()=>{setScreen("case");setCareerPage(null);}} onReport={id=>{openReport(id);setCareerPage(null);}} onClose={()=>setCareerPage(null)}/>}
        {careerPage==="achievements"&&<AchievementPage achievements={achievements} developer={developer} onClose={()=>setCareerPage(null)}/>}
        <div hidden={settingsOpen||practiceOpen||!!training||libraryOpen||!!careerPage} inert={settingsOpen||practiceOpen||!!training||libraryOpen||!!careerPage} className="campaign-screen">
        {confirm ? (
          <section className="panel confirm">
            <h1>{developer?"Reset sandbox?":"Restart campaign?"}</h1>
            <p>
              This replaces the local campaign, including its reports, purchases
              and balance.
            </p>
            <div className="actions">
              <button className="primary" onClick={fresh}>
                {developer?"Reset sandbox":"Restart campaign"}
              </button>
              <button onClick={() => setConfirm(false)}>Cancel</button>
            </div>
          </section>
        ) : menu ? (
          <div className="menu">
            <section>
              <p className="eyebrow">Digital investigations division</p>
              <h1 className="title">
                {developer?"Developer Mode":"Help Desk"}<span>.</span>
              </h1>
              <p className="intro">
                Take the intern desk. Follow the evidence and file your first
                incident report.
              </p>
              <nav className="nsx-menu-campaign" aria-label="Campaign actions">
              <p className="nsx-label">Campaign</p>
              <div className="actions">
                <button className={!campaign?"primary":undefined} onClick={restart}>
                  {developer?"New sandbox":"New Game"}
                </button>
                <button
                  className={campaign?"primary":undefined}
                  disabled={!campaign}
                  onClick={() =>
                    setScreen(state?.status === "active" ? "case" : "dashboard")
                  }
                >
                  {developer?"Continue sandbox":"Continue Game"}
                </button>
              </div>
              <p className="nsx-save-summary">{campaign&&state?`${state.career} · ${state.puzzle?Object.keys(state.puzzle.credits).length:state.completed.length} / ${jobs.length} ${state.puzzle?"advancement credits":"assignments complete"}`:"No campaign saved on this device."}</p>
              </nav>
              {!developer&&<button onClick={()=>onMode("developer")}>Developer Mode</button>}
              <section className="nsx-menu-training" aria-label="Training and reference"><p className="nsx-label">Training &amp; reference</p>{!developer&&<TrainingEntry offer={preferences.interactiveTutorial}/>}<button type="button" onClick={()=>setLibraryOpen(true)}>Knowledge library</button></section>
              <section className="nsx-menu-services" aria-label="Campaign history and settings"><p className="nsx-label">Career &amp; preferences</p><button type="button" disabled={!campaign||!state||state.balance<=0} onClick={()=>setPracticeOpen(true)}>{state?.puzzle?"Career history":"Practice & statistics"}</button>{map&&<button type="button" onClick={()=>{setMapNotice("");setCareerPage("map");}}>Career map</button>}<button type="button" disabled={!campaign} onClick={()=>setCareerPage("achievements")}>Achievements</button><button type="button" onClick={()=>setSettingsOpen(true)}>Settings &amp; saves</button><small>Manage audio, guidance, display and local save backups.</small></section>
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
          <CampaignFrame key={campaign!.id+"/"+importEpoch} enabled={!!campaign?.experience && screen!=="office"} paused={settingsOpen||practiceOpen||!!training||libraryOpen||!!careerPage} recognition={recognitionNotice} recognitionIds={developer?[]:achievements.filter(a=>a.unlocked).map(a=>a.id)} activeApplicationId={selectedApplication} preferences={preferences} onPreferencesChange={changePreferences} state={state} act={a=>void update(a)}>
            {state.balance > 0 && <nav className={"topnav"+(screen==="case"&&state.status==="active"?" nsdc-active-nav":"")} aria-label="Campaign navigation">
              {!(screen==="case"&&state.status==="active")&&<button onClick={() => setScreen("menu")}>Main menu</button>}
              {screen !== "dashboard" && (
                <button onClick={() => setScreen("dashboard")}>
                  Dashboard
                </button>
              )}
              {screen !== "office" && !(campaign?.experience&&screen==="case"&&state.status==="active") && state.balance > 0 && <button onClick={() => setScreen("office")}>Office</button>}
              {screen === "office" && state.status === "active" && state.balance > 0 && <button onClick={() => setScreen("case")}>{job.kind === "investigation" ? "Resume investigation" : "Resume job"}</button>}
              {map&&<button onClick={()=>{setMapNotice("");setCareerPage("map");}}>Career map</button>}
              <details className="nsdc-more"><summary>Career &amp; options</summary><div>{screen==="case"&&state.status==="active"&&<button onClick={()=>setScreen("menu")}>Main menu</button>}<button onClick={()=>setCareerPage("achievements")}>Achievements</button><button onClick={()=>setPracticeOpen(true)}>{state?.puzzle?"Career history":"Practice & statistics"}</button><button onClick={restart}>{developer?"Reset sandbox":"Restart"}</button></div></details>
            </nav>}
            {state.balance <= 0 ? (
              <BankruptcyCutscene balance={state.balance} career={state.career} completedJobs={state.puzzle?Object.keys(state.puzzle.credits).length:state.completed.length} reputation={state.reputation} onRestart={restart} reduceMotion={preferences.reducedMotion} />
            ) : screen === "office" ? (
              <Office key={campaign!.id} balance={state.balance} office={state.office} economyVersion={state.economyVersion} developer={developer} act={action => void update(action)} />
            ) : screen === "case" && state.status === "active" ? (
              <><div className="nsdc-task-strip">{state.contracts.accepted&&<details className="nsdc-contract"><summary>Contract terms · {state.contracts.accepted.companyName} · {money(state.contracts.accepted.maxReward)} maximum</summary><ContractTerms contract={state.contracts.accepted} job={job}/></details>}
              {state.puzzle&&<><p className="nsdc-attempt-mode" role="status">{developer?"Developer Mode — no actual fees or payouts.":state.puzzle.mode==="recovery"?"Unpaid recovery — no settlement, hint charges or harm fees.":"Paid attempt — harmful changes incur fees and failed reports cannot be retried."}</p><Staff state={state} hire={employeeId=>void update({type:"hire",employeeId})} delegate={a=>void update(a)} executeAssistantTask={state.economyVersion===4?executeAssistantTask:undefined} compact/></>}
              {developer&&<button onClick={()=>void update({type:"restartAssignment",jobId:job.id,attempt:state.attempt})}>Restart assignment</button>}</div>{state.puzzle&&<HarmFeedback state={state} jobId={job.id}/>}
              {state.operations ? <OperationsDesk guidedTesting={guidedTesting} onGuidedTestingChange={setGuidedTesting} key={state.attempt} state={state} act={update} readCurrent={readCurrent} interactiveTutorial={preferences.interactiveTutorial} activeApplicationId={selectedApplication} onApplicationChange={id=>setApplicationRoute({scope:routeScope,id})}/> : job.kind==="simulation" && state.simulation ? <Patching developerMode={developer&&state.mode==="developer"} guidedTesting={guidedTesting} onGuidedTestingChange={setGuidedTesting} key={campaign!.id+"/"+job.id+"/"+state.attempt} config={developer||state.puzzle?.mode==="recovery"?{...job.config,hints:job.config.hints.map(h=>({...h,cost:0}))}:job.config} controlled={state.simulation} onAction={action=>{ if(action.type==="hint"){const hint=job.hints[state.hints],price=developer||state.puzzle?.mode==="recovery"?0:hint?.price??0;if(hint && price<=state.balance && window.confirm("Spend "+money(price)+" on hint?"+(price===state.balance?" This will end your campaign.":"")))void update({type:"hint",index:state.hints,jobId:job.id});}else void update({type:"simulation",jobId:job.id,attempt:state.attempt,step:state.simulationStep??0,action});}}/> : job.kind==="investigation" ? <Investigation key={campaign!.id + "/" + job.id} state={state} job={job} act={(action) => { void update({ ...action, jobId: job.id }); }} /> : null}</>
            ) : screen === "report" && historicalJob && historicalResult ? (
              <section className="panel">
                <h1>Historical report review</h1>
                <JobDebrief job={historicalJob} result={historicalResult} history={reportHistory}/>
                <button onClick={()=>setScreen("dashboard")}>Return to dashboard</button>
              </section>
            ) : screen === "case" && state.result ? (
              <section className="panel">
                <p className="eyebrow">Report review / {job.id.toUpperCase()}</p>
                <h1>Job report</h1>
                <JobDebrief job={job} result={state.result} history={reportHistory}/>
                {!state.operations && job.kind==="investigation" && state.result.tier!=="Failed" && <details><summary>Review investigation findings</summary><InvestigationFeedback state={state} job={job} showSettlement={false}/></details>}
                <div className="actions">
                  {!state.puzzle && state.result.tier === "Failed" && (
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
                  <h1>{developer?"Developer dashboard":state.career+" dashboard"}</h1>
                </header>
                {!developer&&<TrainingEntry offer={preferences.interactiveTutorial}/>}
                <dl className="stats">
                  {[
                    ...(!campaign?.experience ? [["Position", state.career], ["Balance", money(state.balance)]] : []),
                    ["Reputation", state.reputation + " / 100"+(developer?" · sandbox maximum":"")],
                    [state.puzzle?"Advancement credits":"Completed jobs", (state.puzzle?Object.keys(state.puzzle.credits).length:state.completed.length) + " / " + jobs.length],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <nav className="nsdc-career-links" aria-label="Career pages">{map&&<button onClick={()=>{setMapNotice("");setCareerPage("map");}}>Open career map</button>}<button onClick={()=>setCareerPage("achievements")}>Achievement collection · {achievements.filter(a=>a.unlocked).length}/{achievements.length}</button></nav>
                <section hidden={developer} className="panel nsx-career-progress" aria-label="Promotion progress">
                  <div className="nsr-progress"><progress value={promotionProgress(state).completed} max={promotionProgress(state).required} aria-label="Current career level progress"/><span>{promotionProgress(state).completed} / {promotionProgress(state).required} assignments</span></div>
                  <p className="eyebrow">Career progression</p>
                  {state.career === "Intern" && <p>{promotionProgress(state).completed} / {promotionProgress(state).required} Intern jobs completed toward Junior promotion.</p>}
                  {state.career === "Junior" && <p role="status">Promoted to Junior. {promotionProgress(state).completed} / {promotionProgress(state).required} Junior jobs completed toward Senior Analyst promotion.</p>}
                  {state.career === "Senior Analyst" && <p role="status">Promoted to Senior Analyst.</p>}
                  {state.career === "Senior Analyst" && !campaignComplete(state) && <p>{promotionProgress(state).completed} / {promotionProgress(state).required} Senior Analyst jobs completed toward campaign completion.</p>}
                </section>
                {state.activeJobId && (
                  <section className="panel">
                    <p className="eyebrow">{state.status === "active" ? "Active job" : "Latest filed report"}</p>
                    <h2>{job.title}</h2>
                    <small>{job.company} · {job.difficulty}</small>
                    {state.status === "active" && <p>{state.operations ? (clientBriefingFor(job.id,state.scenarioVersion)?.briefing??job.briefing) : job.briefing}</p>}
                    {state.status === "active" && state.operations && <p>{objectiveVerification(state.operations).filter(o=>o.status==="verified").length} / {objectiveVerification(state.operations).length} objectives verified · {state.operations.state.verified?"Final checks current":"Final verification required"}</p>}
                    {state.status === "result" && state.result && <p>{state.result.tier} · {state.result.score}/100 · {money(state.result.delta)} settlement</p>}
                    <ContractTerms contract={state.contracts.accepted ?? state.result?.contract ?? null} job={job} settled={state.status === "result"} />
                    <button className="primary" onClick={() => setScreen("case")}>
                      {state.status === "active" ? "Resume job" : "View results"}
                    </button>
                  </section>
                )}
                {state.status !== "active" && (state.puzzle || state.result?.tier !== "Failed") && (
                  <>
                    {contractNotice && <p role="status">{contractNotice}</p>}
                    {campaignComplete(state) ? (
                      <><CampaignVictory puzzleRules={!!state.puzzle} career={state.career} balance={state.balance} reputation={state.reputation} completedJobs={state.puzzle?Object.keys(state.puzzle.credits).length:state.completed.length} earnedPlaques={state.office.plaques.map(p=>p.title)} assistantCount={state.assistants.length} onReturnToOffice={()=>setScreen("office")} onRestart={restart} recognition={<RecognitionSummary achievements={achievements}/>} /></>
                    ) : developer?<section className="panel"><h2>Sandbox assignments</h2><p>All thirteen assignments can be tested or repeated. Open the career map to choose one.</p></section>:<ContractBoard context={state} contracts={state.contracts} catalog={offersCatalogue} config={economy.companies} onAction={action => void selectContract(action)} />}
                  </>
                )}
                <details className="panel nsdc-secondary">
                  <summary>Completed assignments ({state.completed.length})</summary>
                  {state.office.plaques.length > 0 && <p role="status">Earned plaques: {state.office.plaques.map(p => p.title).join(", ")}. <button onClick={() => setScreen("office")}>View office</button></p>}
                  {state.completed.map(id => (
                    <p key={id}>{economy.findJob(id)?.title} · {state.reports[id]?.tier} · {state.reports[id]?.score}/100{state.reports[id]?.contract && <> · {state.reports[id]?.contract?.companyName} · Maximum {money(state.reports[id]!.contract!.maxReward)}</>}{state.reports[id]&&<button onClick={()=>openReport(id)}>Review report</button>}</p>
                  ))}
                </details>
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
        </div>
      </main>
    </TrainingEntryContext.Provider>
    </EducationProvider>
  );
}
function ModeRoot(){
 const [mode,setMode]=useState<CampaignMode>(()=>{try{return sessionStorage.getItem("night-shift.mode.v1")==="developer"?"developer":"campaign";}catch{return "campaign";}});
 function change(next:CampaignMode){try{sessionStorage.setItem("night-shift.mode.v1",next);}catch{}setMode(next);}
 return <App key={mode} mode={mode} onMode={change}/>;
}
createRoot(document.getElementById("root")!).render(<ModeRoot />);
