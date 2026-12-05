import {articleById} from "../../education/content";
const concepts=[
 ["Network segmentation","segments"],["VLAN","vlan"],["Firewall","firewall"],["Least privilege","least-privilege"],["Device isolation","isolation"],["Service availability","availability"],["Why not block everything?","availability"]
] as const;
export function NetworkReference(){return <details className="nw-reference"><summary>Network concepts · free reference</summary><dl>{concepts.map(([title,id])=><div key={title}><dt>{title}</dt><dd>{articleById(id)!.definition}</dd></div>)}</dl><p>General guidance only. Use the client request and observed configuration to choose changes.</p></details>}
