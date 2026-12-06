import {articleById} from "../education/content";
import "./experience.css";
export const glossary=[
 ["Authentication","authentication"],["Multifactor authentication (MFA)","mfa"],["IP address","ip"],["Network segmentation","segments"],["Access permissions","permissions"],["Data exfiltration","exfiltration"],["Incident containment","containment"],["Security patch","patching"],["Least privilege","least-privilege"]
].map(([term,id])=>[term,articleById(id)!.definition] as const);
export function Glossary(){
 return <section className="panel ix-learning" aria-label="Cybersecurity reference"><h2>Cybersecurity reference</h2><p>Free general definitions. This reference does not identify case answers or replace paid hints.</p><dl className="ix-glossary">{glossary.map(([term,definition])=><div key={term}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl></section>
}
