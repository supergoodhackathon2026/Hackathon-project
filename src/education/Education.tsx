import {createContext,useContext,useEffect,useId,useRef,useState,useSyncExternalStore,type ReactNode} from "react";
import {useReadingState} from "./reading-session";
import {articles,articleById,articleCategories,categories,introductions,type Category,type ToolId} from "./content";
import {dispatchEducation,getEducation,getServerEducation,subscribeEducation,type EducationAction,type EducationPreferences} from "./preferences";
import "./education.css";
import "./ticket-documentation.css";
import {type KnowledgeView,type Level,legacyKnowledge,levels,articleLevel,canRead,isRelevant,libraryResults,lockedArticles} from "./progression";
const KnowledgeContext=createContext<KnowledgeView>(legacyKnowledge);
export function KnowledgeProvider({view,children}:{view:KnowledgeView;children:ReactNode}){return <KnowledgeContext.Provider value={view}>{children}</KnowledgeContext.Provider>}
export const useKnowledge=()=>useContext(KnowledgeContext);
type PreferenceControl={preferences:EducationPreferences;onAction:(action:EducationAction)=>void};
const EducationContext=createContext<PreferenceControl|null>(null);
/** RD3 may supply the permanent settings control; the default is independent UI storage. */
export function EducationProvider({preferences,onAction,children,knowledge}:PreferenceControl&{children:ReactNode;knowledge?:KnowledgeView}){
 return <EducationContext.Provider value={{preferences,onAction}}>{knowledge?<KnowledgeProvider view={knowledge}>{children}</KnowledgeProvider>:children}</EducationContext.Provider>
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
 const view=useKnowledge();
 return <dl className="edu-concepts">{ids.filter(id=>canRead(view,id)).map(id=>{const a=articleById(id);return a?<div key={id}><dt>{a.title}</dt><dd>{a.definition}</dd></div>:null})}</dl>
}
export function KnowledgeLibrary({initialArticleId,onClose,knowledge,startRelevant=false,readingKey}:{initialArticleId?:string;onClose?:()=>void;knowledge?:KnowledgeView;startRelevant?:boolean;readingKey?:string}){
 const inherited=useKnowledge(),view=knowledge??inherited;
 const prefix=readingKey?"library/"+readingKey+"/":undefined;
 const key=(suffix:string)=>prefix?prefix+suffix:undefined;
 const [query,setQuery]=useReadingState(key("query"),""),[category,setCategory]=useReadingState<Category|"All categories">(key("category"),"All categories"),[selected,select]=useReadingState(key("selected"),initialArticleId??"");
 const [level,setLevel]=useReadingState<Level|"all">(key("level"),"all"),[relevantOnly,setRelevant]=useReadingState(key("relevant"),startRelevant&&!!view.jobId);
 const [resultScroll,setResultScroll]=useReadingState(key("scroll"),0);
 const resultsRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(resultsRef.current)resultsRef.current.scrollTop=resultScroll;},[]);
 useEffect(()=>{if(selected&&!canRead(view,selected))select("");if(level!=="all"&&!view.unlockedLevels.includes(level))setLevel("all");},[view,selected,level]);
 const result=libraryResults(view,{query,category,level,relevantOnly}),locked=lockedArticles(view),article=canRead(view,selected)?articleById(selected):undefined;
 const heading=useRef<HTMLHeadingElement>(null),search=useRef<HTMLInputElement>(null);
 const title=useId(),filterId=useId();
 function open(id:string){if(!canRead(view,id))return;select(id)}
 useEffect(()=>{if(article)heading.current?.focus({preventScroll:true});else if(!query)search.current?.focus({preventScroll:true});},[article?.id]);
 function reset(){setQuery("");setCategory("All categories");setLevel("all");setRelevant(false);select("");search.current?.focus()}
 return <section className="edu-library" aria-labelledby={title}>
  <header className="edu-library-head"><div><small>SECURITY OPERATIONS / KNOWLEDGE BASE</small><h2 id={title}>Cybersecurity knowledge library</h2></div>{onClose&&<button type="button" onClick={onClose}>Return to tool</button>}</header>
  <p>Free general reference · {articles.length-locked.length} of {articles.length} concepts unlocked. ★ Relevant reading marks a short list of useful concepts for the current assignment, not answers or required settings. All unlocked concepts remain available.</p>
  {view.developer&&<p className="edu-meta">Developer Mode · all knowledge available in this isolated environment.</p>}
  {view.legacy&&<p className="edu-meta">Compatibility view · all levels accessible for historical campaigns and independent training.</p>}
  <div className="edu-search"><label>Search concepts<input ref={search} type="search" value={query} onChange={e=>{setQuery(e.target.value);select("")}} placeholder="e.g. MFA, VLAN, recovery"/></label><label htmlFor={filterId}>Category<select id={filterId} aria-label="Category" value={category} onChange={e=>{setCategory(e.target.value as Category|"All categories");select("")}}><option>All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button type="button" onClick={reset}>Clear filters</button></div>
  <div className="edu-level-filter"><label>Knowledge level<select aria-label="Knowledge level" value={level} onChange={e=>{setLevel(e.target.value==="all"?"all":Number(e.target.value) as Level);select("")}}><option value="all">All unlocked levels</option>{levels.map((name,i)=><option key={name} value={i+1} disabled={!view.unlockedLevels.includes((i+1) as Level)}>Level {i+1} · {name}{view.unlockedLevels.includes((i+1) as Level)?"":" (locked)"}</option>)}</select></label>{view.jobId&&<label><input type="checkbox" checked={relevantOnly} onChange={e=>{setRelevant(e.target.checked);select("")}}/> Relevant reading only</label>}</div>
  <p className="edu-meta" role="status">{result.length} matching unlocked concepts</p>
  <div className="edu-library-layout"><section aria-label="Concept results"><div className="edu-results" ref={resultsRef} onScroll={e=>setResultScroll(e.currentTarget.scrollTop)}>{([1,2,3] as const).map(l=>{const group=result.filter(a=>articleLevel(a.id)===l);return group.length?<section key={l}><h3 className="edu-level-heading">Level {l} · {levels[l-1]}</h3><ul className="edu-concept-group">{group.map(a=><li key={a.id}><button type="button" aria-pressed={selected===a.id} onClick={()=>select(a.id)}><strong>{a.title}</strong>{isRelevant(view,a.id)&&<span className="edu-star">★ Relevant reading</span>}<small>{articleCategories(a).join(" · ")}</small></button></li>)}</ul></section>:null})}</div>{!result.length&&<p>No matching concepts. Try another term or clear the category filter.</p>}{locked.length>0&&<details className="edu-locked"><summary>Locked material ({locked.length})</summary><p>Additional levels become available as the campaign advances.</p>{([1,2,3] as const).filter(l=>!view.unlockedLevels.includes(l)).map(l=><section key={l}><h3>Level {l} · {levels[l-1]}</h3><ul>{locked.filter(a=>articleLevel(a.id)===l).map(a=><li key={a.id}>{a.title} · Locked</li>)}</ul></section>)}</details>}</section>
  <article className="edu-article" aria-label="Selected concept">{article?<><small>Level {articleLevel(article.id)} · {articleCategories(article).join(" · ")}</small><h3 ref={heading} tabIndex={-1}>{article.title}</h3>{isRelevant(view,article.id)&&<p className="edu-star">★ Relevant reading — not a solution</p>}<p>{article.definition}</p><h4>Fictional example</h4><p>{article.example}</p><h4>Related concepts</h4><div className="edu-related">{article.related.map(id=>canRead(view,id)?<button key={id} type="button" onClick={()=>open(id)}>{articleById(id)?.title??id}</button>:<span key={id} className="edu-meta">{articleById(id)?.title??id} · Locked</span>)}</div></>:<><h3>Choose a concept</h3><p>{selected?"This concept is not available at your current knowledge level.":"Search or select a topic to read its definition, example and related concepts."}</p></>}
  <p className="edu-meta">Help Desk simplifies professional workflows. Real systems require authorization, organization-specific procedures, change control and appropriate verification.</p></article></div>
  <details className="edu-preference-disclosure"><summary>Learning preferences</summary><EducationSettings/></details>
 </section>
}
/** Inline, nonmodal introduction. No campaign dispatch or route change. */
export function ToolEducation({tool}:{tool:ToolId}){
 const {preferences,onAction}=useEducation();
 const view=useKnowledge();
 const intro=introductions[tool],id=useId();
 const [first,setFirst]=useState(()=>preferences.enabled&&!preferences.seen.includes(tool));
 const [expanded,setExpanded]=useReadingState("tool/"+tool+"/introduction",false),[library,setLibrary]=useReadingState("tool/"+tool+"/library-open",false),[initialArticle,setInitialArticle]=useReadingState<string|undefined>("tool/"+tool+"/article",undefined);
 const returnFocus=useRef<HTMLButtonElement>(null),libraryFocus=useRef<HTMLButtonElement>(null),introHeading=useRef<HTMLHeadingElement>(null);
 const visibleFirst=first&&preferences.enabled;
 useEffect(()=>{if(visibleFirst&&!preferences.seen.includes(tool))onAction({type:"seen",id:tool});},[tool,preferences,onAction,visibleFirst]);
 useEffect(()=>{if(expanded)introHeading.current?.focus();},[expanded]);
 function close(){setExpanded(false);setFirst(false);returnFocus.current?.focus()}
 function openLibrary(article?:string){setInitialArticle(article);setLibrary(true)}
 return <section className="edu-tool" aria-label={intro.title+" guidance"}>
 <div className="edu-tool-bar"><button ref={returnFocus} type="button" aria-expanded={expanded} aria-controls={expanded?id:undefined} onClick={()=>{setExpanded(v=>!v);setFirst(false)}}>{expanded?"Hide introduction":"About "+intro.title}</button><button ref={libraryFocus} type="button" aria-expanded={library} onClick={()=>library?setLibrary(false):openLibrary()}>{library?"Close knowledge library":"Open knowledge library"}</button></div>
 {visibleFirst&&!expanded&&<div className="edu-first"><strong>First use · {intro.title}</strong><p>{intro.purpose} {intro.information}</p><div className="edu-actions"><button type="button" onClick={()=>{setExpanded(true);setFirst(false)}}>Read introduction</button><button type="button" onClick={close}>Dismiss introduction</button><button type="button" onClick={()=>{onAction({type:"enabled",value:false});close()}}>Skip all guidance</button></div></div>}
 {expanded&&<div id={id} className="edu-intro"><h3 ref={introHeading} tabIndex={-1}>{intro.title}</h3><dl><div><dt>Purpose</dt><dd>{intro.purpose}</dd></div><div><dt>Information</dt><dd>{intro.information}</dd></div><div><dt>Controls</dt><dd>{intro.controls}</dd></div><div><dt>Consequences</dt><dd>{intro.consequences}</dd></div></dl><div className="edu-related">{intro.concepts.filter(id=>canRead(view,id)).map(id=><button key={id} type="button" onClick={()=>openLibrary(id)}>{articleById(id)?.title}</button>)}</div><div className="edu-actions"><button type="button" onClick={close}>Dismiss introduction</button>{preferences.enabled&&<button type="button" onClick={()=>{onAction({type:"enabled",value:false});close()}}>Skip all guidance</button>}</div></div>}
 {library&&<KnowledgeLibrary key={initialArticle??"browse"} readingKey={"tool/"+tool+"/"+(initialArticle??"browse")} initialArticleId={initialArticle} onClose={()=>{setLibrary(false);libraryFocus.current?.focus()}}/>}
 </section>
}
