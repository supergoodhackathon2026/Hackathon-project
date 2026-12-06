import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {articles,articleById,categories,introductions,searchArticles,toolIds} from "./content";
import {defaultEducation,parseEducation,changeEducation} from "./preferences";
import {EducationProvider,ToolEducation,KnowledgeLibrary} from "./Education";
import {identityGlossary} from "../simulations/identity/IdentityHelp";

describe("contextual education",()=>{
 it("covers all 12 tools and six categories with valid stable article links",()=>{
  expect(toolIds).toHaveLength(12);expect(articles).toHaveLength(44);
  expect(new Set(articles.map(a=>a.id)).size).toBe(articles.length);
  for(const c of categories)expect(articles.filter(a=>a.category===c).length).toBeGreaterThanOrEqual(4);
  for(const a of articles){expect(a.definition.length).toBeGreaterThan(30);expect(a.example).toContain("fictional");for(const id of a.related)expect(articleById(id)).toBeDefined();}
  for(const t of Object.values(introductions)){for(const field of [t.purpose,t.information,t.controls,t.consequences])expect(field.length).toBeGreaterThan(12);for(const id of t.concepts)expect(articleById(id)).toBeDefined();}
  expect(identityGlossary.leastPrivilege.text).toBe(articleById("least-privilege")!.definition);
 });
 it("searches case-insensitively across terms and honors category filters",()=>{
  expect(searchArticles("  VLaN  ").some(a=>a.id==="vlan")).toBe(true);
  expect(searchArticles("service identity","Automation security").some(a=>a.id==="service-identities")).toBe(true);
  expect(searchArticles("MFA","Network security")).toEqual([]);
  expect(searchArticles("zzzz impossible")).toEqual([]);
  expect(searchArticles("","Identity security").every(a=>a.category==="Identity security")).toBe(true);
  expect(searchArticles("","General principles").map(a=>a.id)).toEqual(expect.arrayContaining(["integrity","availability","risk","confidentiality","defense-in-depth","verification"]));
 });
 it("round-trips permanent preferences, rejects invalid values and preserves immutable state",()=>{
  const a=changeEducation(defaultEducation,{type:"seen",id:"auth-logs"});
  const b=changeEducation(a,{type:"enabled",value:false});
  expect(parseEducation(JSON.stringify(b))).toEqual(b);
  expect(changeEducation(a,{type:"seen",id:"auth-logs"})).toBe(a);
  expect(defaultEducation.seen).toEqual([]);
  expect(parseEducation('{"version":99,"enabled":false,"seen":[]}')).toBe(defaultEducation);
  expect(parseEducation("broken")).toBe(defaultEducation);
  expect(parseEducation('{"version":1,"enabled":true,"seen":["auth-logs","auth-logs","unknown"]}').seen).toEqual(["auth-logs"]);
  expect(changeEducation(b,{type:"reset-seen"})).toEqual({version:1,enabled:false,seen:[]});
 });
 it("renders first-use offer only when enabled and unseen, always retains manual reference",()=>{
  const render=(preferences:typeof defaultEducation)=>renderToStaticMarkup(<EducationProvider preferences={preferences} onAction={()=>{}}><ToolEducation tool="auth-logs"/></EducationProvider>);
  expect(render(defaultEducation)).toContain("First use");
  expect(render(changeEducation(defaultEducation,{type:"seen",id:"auth-logs"}))).not.toContain("First use");
  const disabled=render(changeEducation(defaultEducation,{type:"enabled",value:false}));
  expect(disabled).not.toContain("First use");expect(disabled).toContain("About Authentication logs");expect(disabled).toContain("Open knowledge library");
 });
 it("renders reference with no paid hint procedures or incident identifiers",()=>{
  const html=renderToStaticMarkup(<KnowledgeLibrary initialArticleId="vlan"/>);
  expect(html).toContain("Cybersecurity knowledge library");expect(html).toContain("Related concepts");expect(html).toContain("Fictional example");
  const all=JSON.stringify({articles,introductions});
  for(const secret of ["C-77","HV-29","NX-41","G-41","U03","U06","U08","Guest VLAN","R-16","Morgan Vale","Avery"])expect(all).not.toContain(secret);
 });
});
