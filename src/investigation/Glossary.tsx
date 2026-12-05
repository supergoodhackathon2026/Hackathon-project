import "./experience.css";
export const glossary = [
 ["Authentication","Checking whether a person or service is who it claims to be, using credentials or another proof of identity."],
 ["Multifactor authentication (MFA)","Using two or more different categories of proof, such as a password and a security key, to verify identity."],
 ["IP address","A numeric network address used to identify an interface for routing traffic. It does not by itself prove who operated a device."],
 ["Network segmentation","Separating a network into zones and controlling traffic between them to reduce unnecessary access and limit incident spread."],
 ["Access permissions","Rules defining which identities may read, change, or use particular resources."],
 ["Data exfiltration","Unauthorized transfer of information out of an environment. An attempted transfer is not proof that delivery succeeded."],
 ["Incident containment","Limiting ongoing harm and spread while preserving evidence and keeping unaffected services available where practical."],
 ["Security patch","An update that fixes a security weakness. Check applicability, approval and installation results before declaring a system secure."],
 ["Least privilege","Giving people and services only the permissions needed for their authorized work."]
] as const;
export function Glossary(){
 return <section className="panel ix-learning" aria-label="Cybersecurity reference"><h2>Cybersecurity reference</h2><p>Free general definitions. This reference does not identify case answers or replace paid hints.</p><dl className="ix-glossary">{glossary.map(([term,definition])=><div key={term}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl></section>
}
