import {useState} from "react";
import {createRoot} from "react-dom/client";
import {NetworkTopologyView} from "./NetworkTopologyView";
import {cedarGroveTopology} from "./fixture";
import {initialTopologyState,inspectTopology} from "./topology";
function Preview(){
 const [state,setState]=useState(initialTopologyState);
 return <NetworkTopologyView topology={cedarGroveTopology} state={state} onAction={action=>setState(s=>inspectTopology(cedarGroveTopology,s,action))}/>;
}
createRoot(document.getElementById("root")!).render(<Preview/>);
