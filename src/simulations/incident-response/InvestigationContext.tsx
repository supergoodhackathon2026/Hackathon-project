import {useCallback,type SetStateAction,type UIEvent,type ReactNode} from "react";
import {useReadingState,useReadingStore} from "../../education/reading-session";
/** Evidence uses the same attempt-scoped UI cache as reading and network tools. */
export function InvestigationContext({children}:{children:ReactNode}){return <>{children}</>;}
export function useInvestigationView<T>(key:string,initial:T){return useReadingState("incident/"+key,initial);}
export function useInvestigationScroll(key:string){
 const store=useReadingStore(),id="incident-scroll/"+key;
 const ref=useCallback((el:HTMLDivElement|null)=>{if(el)el.scrollTop=Number(store?.get(id)??0);},[store,id]);
 return {ref,onScroll:(e:UIEvent<HTMLDivElement>)=>{store?.set(id,e.currentTarget.scrollTop);}};
}
export function updateView<T>(setter:(value:SetStateAction<T>)=>void,patch:Partial<T>){setter(old=>({...old,...patch}));}
