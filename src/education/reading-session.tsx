import {createContext,useContext,useRef,useState,useEffect,type ReactNode,type SetStateAction} from "react";
type ReadingStore=Map<string,unknown>;
const ReadingContext=createContext<ReadingStore|null>(null);
/** Keyed by authoritative campaign/attempt/scenario/mode identity. Never persisted, never a game action. */
export function ReadingSession({scope,children}:{scope:string;children:ReactNode}){
 return <ReadingSessionScope key={scope}>{children}</ReadingSessionScope>;
}
function ReadingSessionScope({children}:{children:ReactNode}){
 const store=useRef<ReadingStore>(new Map());
 return <ReadingContext.Provider value={store.current}>{children}</ReadingContext.Provider>;
}
/** Cache only committed presentation state; standalone controls retain normal local behavior.
 * Callers must validate IDs against current visible content before displaying them. */
export function useReadingState<T>(key:string|undefined,initial:T|(()=>T)){
 const store=useContext(ReadingContext);
 const [value,setValue]=useState<T>(()=>key&&store?.has(key)?store.get(key) as T:typeof initial==="function"?(initial as ()=>T)():initial);
 useEffect(()=>{if(key&&store)store.set(key,value)},[key,store,value]);
 return [value,setValue] as const satisfies readonly [T,(next:SetStateAction<T>)=>void];
}
