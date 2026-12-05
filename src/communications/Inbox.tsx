import {useEffect,useId,useRef,useState} from "react";
import {KnowledgeLibrary} from "../education/Education";
import {articleById} from "../education/content";
import {guidance} from "./content";
import {type Message,type InboxSession,unreadCount} from "./messages";
import "./inbox.css";
type Filter="All messages"|"Client"|"Supervisor"|"General guidance";
const filters:readonly Filter[]=["All messages","Client","Supervisor","General guidance"];
export type InboxProps={messages:readonly Message[];session:InboxSession;onSelect:(id:string)=>void;onClose?:()=>void;readStatus?:boolean};
export function WorkplaceInbox({messages,session,onSelect,onClose,readStatus=true}:InboxProps){
 const [filter,setFilter]=useState<Filter>("All messages");
 const [assignment,setAssignment]=useState("all");
 const [question,setQuestion]=useState<string|null>(null);
 const [library,setLibrary]=useState<{id?:string}|null>(null);
 const heading=useRef<HTMLHeadingElement>(null),opener=useRef<HTMLButtonElement>(null);
 const focusMessage=useRef(false),title=useId();
 const assignments=[...new Map(messages.filter(m=>m.jobId&&m.assignment).map(m=>[m.jobId!,m.assignment!])).entries()];
 const visible=messages.filter(m=>(filter==="All messages"||filter===m.category)&&(assignment==="all"||m.jobId===assignment)).slice().reverse();
 const selected=visible.find(m=>m.id===session.selectedId);
 const answer=guidance.find(g=>g.id===question);
 const read=new Set(session.readIds);
 useEffect(()=>{if(focusMessage.current&&selected){heading.current?.focus();focusMessage.current=false;}},[selected?.id]);
 function openLibrary(id?:string){setLibrary({id})}
 return <section className="wc-inbox" aria-labelledby={title}>
 <header className="wc-header"><div><small>NIGHT SHIFT / INTERNAL CORRESPONDENCE</small><h2 id={title}>Workplace messages</h2></div>{onClose&&<button type="button" onClick={onClose}>Return to workstation</button>}</header>
 <p className="wc-disclaimer">Fictional, locally authored messages. No live clients, outgoing email or runtime AI. Opening a message never changes your campaign.</p>
 <div className="wc-tabs" role="group" aria-label="Message categories">{filters.map(f=><button type="button" key={f} aria-pressed={filter===f} onClick={()=>{setFilter(f);setLibrary(null)}}>{f}</button>)}</div>
 {filter==="General guidance"?<section aria-label="General guidance"><h3>Ask a general question</h3><p>Choose a predefined response. Case-specific procedures remain in the paid hint system.</p>
 <div className="wc-questions">{guidance.map(g=><button type="button" key={g.id} aria-expanded={question===g.id} onClick={()=>setQuestion(question===g.id?null:g.id)}>{g.question}</button>)}</div>
 {answer&&<article className="wc-message"><h3>{answer.question}</h3><p>{answer.answer}</p><button ref={opener} type="button" onClick={()=>openLibrary(answer.article)}>{answer.article?"Read "+(articleById(answer.article)?.title??"related concept"):"Browse knowledge library"}</button></article>}
 {library&&<KnowledgeLibrary key={library.id??"browse"} initialArticleId={library.id} onClose={()=>{setLibrary(null);opener.current?.focus()}}/>}
 </section>:<>
 <div className="wc-filters"><label>Assignment<select aria-label="Filter messages by assignment" value={assignment} onChange={e=>setAssignment(e.target.value)}><option value="all">All assignments</option>{assignments.map(([id,name])=><option value={id} key={id}>{name}</option>)}</select></label><span role="status">{visible.length} messages{readStatus?" · "+unreadCount(visible,session.readIds)+" unread":""}</span></div>
 <div className="wc-layout"><section aria-label="Message list"><ul className="wc-list">{visible.map(m=><li key={m.id}><button type="button" data-message-id={m.id} aria-pressed={m.id===selected?.id} onClick={()=>{focusMessage.current=true;onSelect(m.id);if(m.id===selected?.id){heading.current?.focus();focusMessage.current=false}}}><span className="wc-row-meta">{m.category}{readStatus&&<span className="wc-read" data-unread={!read.has(m.id)}>{read.has(m.id)?"Read":"Unread"}</span>}</span><strong>{m.subject}</strong><small>{m.sender}</small>{m.assignment&&<small>{m.assignment}</small>}</button></li>)}</ul>{!visible.length&&<p>No messages in this category. Choose another filter.</p>}</section>
 <article className="wc-message" aria-label="Selected message">{selected?<><small>{selected.category} · Fictional correspondence</small><h3 ref={heading} tabIndex={-1}>{selected.subject}</h3><dl><div><dt>From</dt><dd>{selected.sender}</dd></div>{selected.assignment&&<div><dt>Assignment</dt><dd>{selected.assignment}{selected.attempt!==undefined?" · Attempt "+selected.attempt:""}</dd></div>}</dl><p>{selected.body}</p></>:<><h3>Select a message</h3><p>Read client context or a supervisor note. Message contents reflect recorded campaign activity, not a new job or an external conversation.</p></>}</article></div>
 </>}
 </section>
}
