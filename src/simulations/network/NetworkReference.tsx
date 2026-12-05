const concepts=[
 ["Network segmentation","Divide a network into smaller areas with controlled access between them. This limits unnecessary exposure without disconnecting every device."],
 ["VLAN","A virtual local area network groups switch ports and their clients into logical segments, even when they share physical equipment. Physical wiring and logical membership are different."],
 ["Firewall","A firewall permits or denies traffic according to defined rules. A rule only applies to traffic within its matching scope; some same-segment traffic may not cross a boundary."],
 ["Least privilege","Permit only the services and access that authorized users need. Broad access is convenient but can expose unrelated systems."],
 ["Device isolation","Disconnect a suspected endpoint to limit spread. Isolation is reversible here and does not delete its evidence."],
 ["Service availability","A connected device may still have a stopped application. Check both the network route and whether the requested service is operational."],
 ["Why not block everything?","Security includes availability as well as confidentiality and integrity. A rule that stops unauthorized traffic but also disrupts required work needs refinement."]
] as const;
export function NetworkReference(){return <details className="nw-reference"><summary>Network concepts · free reference</summary><dl>{concepts.map(([title,body])=><div key={title}><dt>{title}</dt><dd>{body}</dd></div>)}</dl><p>General guidance only. Use the client request and observed configuration to choose changes.</p></details>}
