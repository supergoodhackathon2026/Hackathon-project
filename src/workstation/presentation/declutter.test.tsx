import {describe,it,expect,vi} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {CareerMapView,displayMapTitle,type CareerMapEntry} from "./CareerMapView";
import {careerMap,emptyPuzzle,requirements,members} from "../../puzzle/rules";
import {AchievementPage} from "../../recognition/Recognition";
import {deriveAchievements} from "../../recognition/achievements";
import {initial} from "../../game";
import {WorkstationDesktop} from "../desktop/WorkstationDesktop";
const props={titleFor:(id:string)=>displayMapTitle(id,x=>x.startsWith("side-")?undefined:x),onSelect:vi.fn(),onRecovery:vi.fn(),onResume:vi.fn(),onReport:vi.fn(),onClose:vi.fn()};
const projection=careerMap({balance:1000,status:"available",activeJobId:null,puzzle:emptyPuzzle()},requirements.map(g=>g.main));
describe("controlled career and decluttered presentation",()=>{
 it("renders all thirteen projected entries and six unregistered alternatives without granting actions",()=>{
 const html=renderToStaticMarkup(<CareerMapView {...props} entries={projection}/>);
 expect((html.match(/data-job="/g)||[])).toHaveLength(13);
 expect((html.match(/Awaiting integration/g)||[])).toHaveLength(6);
 expect((html.match(/Choose assignment/g)||[])).toHaveLength(1);
 expect(html).toContain("Requires credit for");expect(html).not.toContain("Unpaid recovery</button>");expect(html).not.toContain("Replay");
 });
 it("renders status and action permission independently without inferring eligibility",()=>{
 const statuses=["locked","available","in-progress","completed","failed","recovery-available","recovered"] as const;
 const entries:CareerMapEntry[]=statuses.map((status,i)=>({...projection[i],id:"test-"+i,registered:true,status,canStartPaid:false,canStartRecovery:status==="recovery-available"}));
 const html=renderToStaticMarkup(<CareerMapView {...props} entries={entries}/>);
 for(const status of statuses)expect(html).toContain('data-job-status="'+status+'"');
 expect((html.match(/Unpaid recovery<\/button>/g)||[])).toHaveLength(1);expect(html).not.toContain("Choose assignment");
 });
 it("renders thirteen existing achievement entries directly rather than requiring disclosure",()=>{
 const html=renderToStaticMarkup(<AchievementPage achievements={deriveAchievements(initial())} onClose={()=>{}}/>);
 expect((html.match(/data-achievement="/g)||[])).toHaveLength(13);expect(html).toContain('aria-label="Achievements"');expect(html).not.toContain("<details");
 });
 it("places documentation and records before investigation applications, retains all verification markers",()=>{
 const apps=["Identity desk","Verify & file","Client records","Supervisor hints"].map(title=>({id:title,title,description:"tool",available:true}));
 const html=renderToStaticMarkup(<WorkstationDesktop applications={apps} activeApplicationId="Identity desk" onApplicationChange={()=>{}} job={{title:"Ticket",status:"active",objectives:[{id:"a",title:"check",achieved:false,verificationStatus:"attention"}]}} documentation={<p>Ticket instructions</p>}/>);
 expect(html.indexOf('aria-label="Documentation"')).toBeLessThan(html.indexOf('aria-label="Workstation applications"'));
 expect(html.indexOf(">Desktop<")).toBeLessThan(html.indexOf(">Client records<"));
 expect(html.indexOf(">Client records<")).toBeLessThan(html.indexOf(">INVESTIGATION<"));
 expect(html).toContain('data-verification="attention"');expect(html).toContain("need attention");
 });
});
