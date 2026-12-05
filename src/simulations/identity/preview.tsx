import {useState} from "react";
import {createRoot} from "react-dom/client";
import {IdentityDesk} from "./IdentityDesk";
import {applyIdentity,initialIdentity,restoreIdentity,type IdentityAction} from "./model";
import {identityFixture} from "./fixture";
import "../../style.css";

function Preview(){
  const [fixture,setFixture]=useState(()=>({state:initialIdentity(identityFixture),message:""}));
  function dispatch(action:IdentityAction){setFixture(previous=>{
    const result=applyIdentity(identityFixture,previous.state,action);
    return {state:result.state,message:result.message};
  });}
  return <main>
    <h1>Identity tool preview</h1><p>Isolated fictional training fixture. No live accounts, real credentials, campaign balance or localStorage.</p>
    <div className="identity-controls"><button onClick={()=>setFixture({state:initialIdentity(identityFixture),message:"Fixture reset."})}>Reset fixture</button>
      <button onClick={()=>setFixture(old=>({state:restoreIdentity(identityFixture,JSON.parse(JSON.stringify(old.state))),message:"Fixture progress restored from its JSON snapshot."}))}>Round-trip progress</button></div>
    <IdentityDesk config={identityFixture} state={fixture.state} onAction={dispatch} feedback={fixture.message||undefined}/>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Preview/>);
