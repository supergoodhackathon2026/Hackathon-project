import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode,type SetStateAction} from "react";
type Cache={views:Map<string,unknown>;scrolls:Map<string,number>};
const Context=createContext<Cache|null>(null);
/** Ephemeral presentation only; scope with campaign identity, attempt and scenario version. */
export function InvestigationContext({children}:{children:ReactNode}){
 const cache=useRef<Cache>({views:new Map(),scrolls:new Map()});
 return <Context.Provider value={cache.current}>{children}</Context.Provider>;
}
export function useInvestigationView<T>(key:string,initial:T){
 const cache=useContext(Context);
 const [value,setValue]=useState<T>(()=>cache?.views.has(key)?cache.views.get(key) as T:initial);
 useEffect(()=>{cache?.views.set(key,value)},[cache,key,value]);
 return [value,setValue] as const;
}
/** Save only local list scroll, not campaign or evidence progress. */
export function useInvestigationScroll(key:string){
 const cache=useContext(Context),ref=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{const el=ref.current;if(!el)return;el.scrollTop=cache?.scrolls.get(key)??0;},[cache,key]);
 return {ref,onScroll:()=>{if(ref.current)cache?.scrolls.set(key,ref.current.scrollTop);}};
}
export function updateView<T>(setter:(value:SetStateAction<T>)=>void,patch:Partial<T>){setter(old=>({...old,...patch}));}
