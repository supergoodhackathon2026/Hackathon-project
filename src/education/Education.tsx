import {createContext,useContext,useEffect,useId,useRef,useState,useSyncExternalStore,type ReactNode} from "react";
import {articles,articleById,articleCategories,categories,introductions,searchArticles,type Category,type ToolId} from "./content";
import {dispatchEducation,getEducation,getServerEducation,subscribeEducation,type EducationAction,type EducationPreferences} from "./preferences";
import "./education.css";
type PreferenceControl={preferences:EducationPreferences;onAction:(action:EducationAction)=>void};
const EducationContext=createContext<PreferenceControl|null>(null);
/** RD3 may supply the permanent settings control; the default is independent UI storage. */
export function EducationProvider({preferences,onAction,children}:PreferenceControl&{children:ReactNode}){
 return <EducationContext.Provider value={{preferences,onAction}}>{children}</EducationContext.Provider>
}
export function useEducation(){
 const controlled=useContext(EducationContext);
 const preferences=useSyncExternalStore(controlled?()=>()=>{}:subscribeEducation,controlled?getServerEducation:getEducation,getServerEducation);
 return controlled??{preferences,onAction:dispatchEducation};
}
export function EducationSettings(){
 const {preferences,onAction}=useEducation();
 return <section className="edu-settings" aria-label="Learning preferences"><label><input type="checkbox" checked={preferences.enabled} onChange={e=>onAction({type:"enabled",value:e.target.checked})}/> Show first-use tool introductions</label><button type="button" onClick={()=>onAction({type:"reset-seen"})}>Reset seen introductions</button><p>Manual introductions and the knowledge library remain available. These preferences do not change your campaign.</p></section>
}
export function ConceptList({ids}:{ids:readonly string[]}){
 return <dl className="edu-concepts">{ids.map(id=>{const a=articleById(id);return a?<div key={id}><dt>{a.title}</dt><dd>{a.definition}</dd></div>:null})}</dl>
}
export function KnowledgeLibrary({initialArticleId,onClose}:{initialArticleId?:string;onClose?:()=>void}){
 const [query,setQuery]=useState(""),[category,setCategory]=useState<Category|"All categories">("All categories"),[selected,select]=useState(initialArticleId??"");
 const result=searchArticles(query,category),article=articleById(selected);
 const heading=useRef<HTMLHeadingElement>(null),search=useRef<HTMLInputElement>(null);
 const title=useId(),filterId=useId();
 function open(id:string){select(id);setQuery("");setCategory("All categories");}
 useEffect(()=>{if(selected)heading.current?.focus();else search.current?.focus();},[selected]);
 function reset(){setQuery("");setCategory("All categories");select("");search.current?.focus()}
 return <section className="edu-library" aria-labelledby={title}>
  <header className="edu-library-head"><div><small>SECURITY OPERATIONS / KNOWLEDGE BASE</small><h2 id={title}>Cybersecurity knowledge library</h2></div>{onClose&&<button type="button" onClick={onClose}>Return to tool</button>}</header>
  <p>Free general reference · {articles.length} concepts · no incident answers. All examples are fictional.</p>
  <div className="edu-search"><label>Search concepts<input ref={search} type="search" value={query} onChange={e=>{setQuery(e.target.value);select("")}} placeholder="e.g. MFA, VLAN, recovery"/></label><label htmlFor={filterId}>Category<select id={filterId} aria-label="Category" value={category} onChange={e=>{setCategory(e.target.value as Category|"All categories");select("")}}><option>All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button type="button" onClick={reset}>Clear filters</button></div>
  <p className="edu-meta" role="status">{result.length} of {articles.length} concepts</p>
  <div className="edu-library-layout"><section aria-label="Concept results"><ul className="edu-results">{result.map(a=><li key={a.id}><button type="button" aria-pressed={selected===a.id} onClick={()=>select(a.id)}><strong>{a.title}</strong><small>{articleCategories(a).join(" · ")}</small></button></li>)}</ul>{!result.length&&<p>No matching concepts. Try another term or clear the category filter.</p>}</section>
  <article className="edu-article" aria-label="Selected concept">{article?<><small>{articleCategories(article).join(" · ")}</small><h3 ref={heading} tabIndex={-1}>{article.title}</h3><p>{article.definition}</p><h4>Fictional example</h4><p>{article.example}</p><h4>Related concepts</h4><div className="edu-related">{article.related.map(id=><button key={id} type="button" onClick={()=>open(id)}>{articleById(id)?.title??id}</button>)}</div></>:<><h3>Choose a concept</h3><p>Search or select a topic to read its definition, example and related concepts.</p></>}
  <p className="edu-meta">Night Shift simplifies professional workflows. Real systems require authorization, organization-specific procedures, change control and appropriate verification.</p></article></div>
  <details className="edu-preference-disclosure"><summary>Learning preferences</summary><EducationSettings/></details>
 </section>
}
/** Inline, nonmodal introduction. No campaign dispatch or route change. */
export function ToolEducation({tool}:{tool:ToolId}){
 const {preferences,onAction}=useEducation();
 const intro=introductions[tool],id=useId();
 const [first,setFirst]=useState(()=>preferences.enabled&&!preferences.seen.includes(tool));
 const [expanded,setExpanded]=useState(false),[library,setLibrary]=useState(false),[initialArticle,setInitialArticle]=useState<string|undefined>();
 const returnFocus=useRef<HTMLButtonElement>(null),libraryFocus=useRef<HTMLButtonElement>(null),introHeading=useRef<HTMLHeadingElement>(null);
 const visibleFirst=first&&preferences.enabled;
 useEffect(()=>{if(visibleFirst&&!preferences.seen.includes(tool))onAction({type:"seen",id:tool});},[tool,preferences,onAction,visibleFirst]);
 useEffect(()=>{if(expanded)introHeading.current?.focus();},[expanded]);
 function close(){setExpanded(false);setFirst(false);returnFocus.current?.focus()}
 function openLibrary(article?:string){setInitialArticle(article);setLibrary(true)}
 return <section className="edu-tool" aria-label={intro.title+" guidance"}>
 <div className="edu-tool-bar"><button ref={returnFocus} type="button" aria-expanded={expanded} aria-controls={expanded?id:undefined} onClick={()=>{setExpanded(v=>!v);setFirst(false)}}>{expanded?"Hide introduction":"About "+intro.title}</button><button ref={libraryFocus} type="button" aria-expanded={library} onClick={()=>library?setLibrary(false):openLibrary()}>{library?"Close knowledge library":"Open knowledge library"}</button></div>
 {visibleFirst&&!expanded&&<div className="edu-first"><strong>First use · {intro.title}</strong><p>{intro.purpose} {intro.information}</p><div className="edu-actions"><button type="button" onClick={()=>{setExpanded(true);setFirst(false)}}>Read introduction</button><button type="button" onClick={close}>Dismiss introduction</button><button type="button" onClick={()=>{onAction({type:"enabled",value:false});close()}}>Skip all guidance</button></div></div>}
 {expanded&&<div id={id} className="edu-intro"><h3 ref={introHeading} tabIndex={-1}>{intro.title}</h3><dl><div><dt>Purpose</dt><dd>{intro.purpose}</dd></div><div><dt>Information</dt><dd>{intro.information}</dd></div><div><dt>Controls</dt><dd>{intro.controls}</dd></div><div><dt>Consequences</dt><dd>{intro.consequences}</dd></div></dl><div className="edu-related">{intro.concepts.map(id=><button key={id} type="button" onClick={()=>openLibrary(id)}>{articleById(id)?.title}</button>)}</div><div className="edu-actions"><button type="button" onClick={close}>Dismiss introduction</button>{preferences.enabled&&<button type="button" onClick={()=>{onAction({type:"enabled",value:false});close()}}>Skip all guidance</button>}</div></div>}
 {library&&<KnowledgeLibrary key={initialArticle??"browse"} initialArticleId={initialArticle} onClose={()=>{setLibrary(false);libraryFocus.current?.focus()}}/>}
 </section>
}
