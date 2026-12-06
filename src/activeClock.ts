// Separate from assistant work time. A single foreground tab owns a Web Lock.
// Sample and checkpoint every five seconds; discard suspended/sleep gaps.
export const inactivityMs=60_000,checkpointMs=5_000,maxSampleMs=6_500;
export function elapsedWindow(previous:number,now:number,wallElapsed:number,lastActivity:number,eligible:boolean):number{
 const elapsed=now-previous;
 if(!eligible||!Number.isFinite(elapsed)||elapsed<=0||elapsed>maxSampleMs||wallElapsed<0||wallElapsed>maxSampleMs)return 0;
 return Math.max(0,Math.floor(Math.min(now,lastActivity+inactivityMs)-previous));
}
export function startActiveClock(lockName:string,persist:(delta:number)=>void):()=>void{
 if(!navigator.locks)return ()=>{};
 let stopped=false,owned=false,requesting=false,release:(()=>void)|undefined;
 let last=performance.now(),wall=Date.now(),activity=last;
 const visible=()=>document.visibilityState==="visible"&&document.hasFocus();
 function reset(){last=performance.now();wall=Date.now();}
 function releaseLock(){owned=false;release?.();release=undefined;}
 function acquire(){
  if(stopped||owned||requesting||!visible())return;
  requesting=true;
  void navigator.locks.request(lockName,{ifAvailable:true},async lock=>{
   requesting=false;
   if(!lock||stopped||!visible())return;
   owned=true;reset();activity=last;
   await new Promise<void>(resolve=>{release=resolve;});
  }).catch(()=>{requesting=false;});
 }
 function visibility(){if(!visible())releaseLock();else {activity=performance.now();reset();acquire();}}
 function input(){if(visible()){activity=performance.now();acquire();}}
 const timer=window.setInterval(()=>{
  if(stopped)return;
  if(!visible()){releaseLock();reset();return;}
  if(!owned){acquire();return;}
  const now=performance.now(),today=Date.now();
  const delta=elapsedWindow(last,now,today-wall,activity,true);last=now;wall=today;
  if(delta>0)persist(delta);
 },checkpointMs);
 for(const event of ["pointerdown","keydown","wheel","touchstart"])window.addEventListener(event,input,{passive:true});
 window.addEventListener("focus",visibility);window.addEventListener("blur",visibility);document.addEventListener("visibilitychange",visibility);
 acquire();
 return ()=>{stopped=true;window.clearInterval(timer);releaseLock();for(const event of ["pointerdown","keydown","wheel","touchstart"])window.removeEventListener(event,input);window.removeEventListener("focus",visibility);window.removeEventListener("blur",visibility);document.removeEventListener("visibilitychange",visibility);};
}
