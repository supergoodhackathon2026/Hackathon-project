import { listOffers, type ContractAction, type ContractContext, type ContractJob, type ContractState, type Company, type AcceptedContract, companies } from "./contracts";
import { jobs } from "../jobs";
import "./contracts.css";

const money = (amount: number) => amount.toLocaleString("en-US", {style:"currency", currency:"USD", maximumFractionDigits:0});
export type ContractBoardProps = {
  context: ContractContext;
  contracts: ContractState;
  onAction: (action: ContractAction) => void;
  catalog?: readonly ContractJob[];
  config?: readonly Company[];
};

export function ContractTerms({contract, job, settled=false}: {contract: AcceptedContract | null; job: ContractJob; settled?: boolean}) {
  if (!contract || contract.jobId !== job.id) return null;
  return <aside className="contract-accepted" aria-label="Agreed contract terms">
    <p className="contract-kicker">{settled ? "Report contract" : "Accepted contract · terms locked"}</p>
    <strong>{contract.companyName} · {money(contract.maxReward)} maximum reward</strong>
    <p>Reputation at acceptance: {contract.reputationAtAcceptance}/100. Actual settlement follows this job’s scoring and penalty rules.</p>
  </aside>;
}

export function ContractBoard({context, contracts, onAction, catalog=jobs, config=companies}: ContractBoardProps) {
  const offers = listOffers(context, contracts, catalog, config);
  const accepted = contracts.accepted;
  const groups = catalog.filter(j => offers.some(o => o.jobId === j.id));
  return (
    <section className="contract-board" aria-label="Company contracts">
      <header className="contract-heading">
        <div><p className="contract-kicker">Professional opportunities</p><h2>Company contracts</h2></div>
        <div className="contract-reputation"><span>Reputation</span><strong>{context.reputation}/100</strong><span>{context.career}</span></div>
      </header>
      <p>Compare offers for unlocked campaign jobs. Better reputation unlocks additional companies and increases optional bids. The original assignment is always available at its base reward.</p>
      {accepted ? (
        <article className="contract-accepted" role="status">
          <p className="contract-kicker">Accepted · terms locked</p>
          <h3>{accepted.companyName}</h3>
          <p>{catalog.find(j => j.id === accepted.jobId)?.title ?? accepted.jobId}</p>
          <strong>{money(accepted.maxReward)} maximum settlement</strong>
          <p>Quoted at reputation {accepted.reputationAtAcceptance}/100. The agreed maximum stays fixed across retries. Actual payment depends on report performance; failure penalties use the original job terms.</p>
        </article>
      ) : groups.length === 0 ? (
        <p role="status">{context.balance <= 0 ? "Career ended. No offers available." : context.status === "active" || context.result?.tier === "Failed" ? "Finish or revise your active investigation before selecting another contract." : "No unlocked unfinished campaign jobs."}</p>
      ) : groups.map(job => (
        <div className="contract-group" key={job.id}>
          <h3>{job.title}</h3>
          <p className="contract-muted">{job.company} · {job.career} · Base maximum {money(job.maxReward)}</p>
          <p>{job.briefing}</p>
          <div className="contract-grid">
            {offers.filter(o => o.jobId === job.id).map(offer => (
              <article className={"contract-offer" + (!offer.eligible ? " contract-locked" : "")} key={offer.id}>
                <p className="contract-kicker">{offer.direct ? "Original assignment" : offer.eligible ? "Competing bid" : "Locked bid"}</p>
                <h4>{offer.companyName}</h4>
                <p>{offer.description}</p>
                <dl className="contract-terms">
                  <div><dt>Position</dt><dd>{offer.minimumCareer}</dd></div>
                  <div><dt>Reputation</dt><dd>{offer.minimumReputation}+</dd></div>
                  <div><dt>Maximum reward</dt><dd>{money(offer.maxReward)}</dd></div>
                </dl>
                {!offer.direct && <p className="contract-bonus">+{money(offer.maxReward - offer.baseReward)} above original maximum</p>}
                {!offer.eligible && <p className="contract-muted">{offer.reason}</p>}
                <div className="contract-actions">
                  <button disabled={!offer.eligible} onClick={() => onAction({type:"acceptContract",jobId:offer.jobId,offerId:offer.id,quotedMaxReward:offer.maxReward})}>
                    {offer.direct ? "Open job" : "Accept offer"}
                  </button>
                  {!offer.direct && <button disabled={!offer.eligible} onClick={() => onAction({type:"declineContract",jobId:offer.jobId,offerId:offer.id})}>Decline offer</button>}
                </div>
              </article>
            ))}
          </div>
        </div>
      ))}
      <p className="contract-muted">Offers do not pay upfront. One report settlement per attempt uses the shared campaign ledger. Declining a bid never completes or removes a campaign job.</p>
    </section>
  );
}
