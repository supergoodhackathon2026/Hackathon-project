import {createContext,useContext,useRef,useState,useEffect,type ReactNode,type SetStateAction} from "react";
type ReadingStore=Map<string,unknown>;
const ReadingContext=createContext<ReadingStore|null>(null);
export const useReadingStore=()=>useContext(ReadingContext);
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
 const read=():T=>key&&store?.has(key)?store.get(key) as T:typeof initial==="function"?(initial as ()=>T)():initial;
 const [entry,setEntry]=useState(()=>({key,value:read()}));
 const value=entry.key===key?entry.value:read();
 if(entry.key!==key)setEntry({key,value});
 useEffect(()=>{if(key&&store)store.set(key,value)},[key,store,value]);
 function setValue(next:SetStateAction<T>){
  setEntry(old=>{const prior=old.key===key?old.value:read();const value=typeof next==="function"?(next as (v:T)=>T)(prior):next;return old.key===key&&Object.is(value,old.value)?old:{key,value};});
 }
 return [value,setValue] as const;
}
