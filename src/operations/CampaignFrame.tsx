import {useState,type ReactNode} from "react";
import {WorkstationViews,type WorkstationView} from "../workstation/transitions/WorkstationViews";
import {mapWorkstationAppearance} from "../workstation/appearance/mapWorkstationAppearance";
import {Office} from "../Office";
import type {Action,State} from "../game";

export function CampaignFrame({enabled,state,act,children}:{enabled:boolean;state:State;act:(a:Action)=>void;children:ReactNode}) {
  const [view,setView]=useState<WorkstationView>("seated");
  if(!enabled||state.balance<=0)return <>{children}</>;
  return <WorkstationViews view={view} onViewChange={setView} appearance={mapWorkstationAppearance(state.office)}
    officeContent={<Office balance={state.balance} office={state.office} act={act}/>}>
    <div className="live-monitor">{children}</div>
  </WorkstationViews>;
}
