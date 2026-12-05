/** Local synthesized audio only. No network, assets, persistence or game authority. */
export interface AudioSettings {muted:boolean;masterVolume:number;effectVolume:number;ambientEnabled:boolean}
export type WorkstationSound='startup'|'application'|'message'|'verification'|'warning'|'completion'|'promotion'|'purchase'|'achievement'|'victory';
export const SOUND_LABELS:Record<WorkstationSound,string>={startup:'Computer startup',application:'Open application',message:'Client message',verification:'Successful verification',warning:'Security warning',completion:'Job completion',promotion:'Career promotion',purchase:'Cosmetic purchase',achievement:'Achievement recognition',victory:'Career victory'};
export const DEFAULT_AUDIO:AudioSettings={muted:true,masterVolume:.5,effectVolume:.6,ambientEnabled:false};
const clamp=(n:number)=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;
export function normalizeAudioSettings(s:AudioSettings):AudioSettings{return {muted:s.muted,masterVolume:clamp(s.masterVolume),effectVolume:clamp(s.effectVolume),ambientEnabled:s.ambientEnabled};}
export function audioLevels(s:AudioSettings){const n=normalizeAudioSettings(s);return {effect:n.muted?0:n.masterVolume*n.effectVolume,ambient:n.muted||!n.ambientEnabled?0:n.masterVolume*.045};}
type Tone=readonly [frequency:number,offset:number,duration:number,amplitude:number];
const tones:Record<WorkstationSound,readonly Tone[]>={
 startup:[[330,0,.11,.17],[440,.10,.13,.13],[660,.22,.18,.12]],
 application:[[620,0,.036,.075]],
 message:[[620,0,.095,.15],[830,.12,.10,.12]],
 verification:[[523.25,0,.085,.10],[783.99,.085,.14,.10]],
 warning:[[330,0,.12,.15],[294,.17,.15,.12]],
 completion:[[392,0,.13,.11],[523.25,.12,.18,.12],[659.25,.26,.28,.11]],
 promotion:[[349.23,0,.13,.11],[440,.13,.15,.11],[587.33,.27,.17,.10],[698.46,.41,.28,.10]],
 purchase:[[740,0,.07,.09],[988,.09,.12,.08]],
 achievement:[[659.25,0,.10,.10],[880,.09,.12,.09],[1046.5,.18,.19,.075]],
 victory:[[261.63,0,.38,.075],[392,.12,.36,.09],[523.25,.29,.4,.1],[659.25,.42,.38,.075],[783.99,.56,.32,.07]]
};
export interface WorkstationAudio {unlock:()=>Promise<boolean>;setSettings:(settings:AudioSettings)=>void;play:(sound:WorkstationSound)=>boolean;dispose:()=>void;isReady:()=>boolean}
export function createWorkstationAudio(initial:AudioSettings=DEFAULT_AUDIO,makeContext:()=>AudioContext=()=>new AudioContext()):WorkstationAudio{
 let settings=normalizeAudioSettings(initial),ctx:AudioContext|undefined,output:GainNode|undefined,ambient:OscillatorNode|undefined,ambientGain:GainNode|undefined,disposed=false,unlocking:Promise<boolean>|undefined;
 const active=new Set<OscillatorNode>();
 let lastEffectAt=-Infinity;
 function stopAmbient(){try{ambient?.stop();ambient?.disconnect();ambientGain?.disconnect()}catch{}ambient=undefined;ambientGain=undefined;}
 function sync(){if(!ctx||!output)return;try{const levels=audioLevels(settings);output.gain.setValueAtTime(levels.effect,ctx.currentTime);if(levels.ambient>0&&ctx.state==='running'){
  if(!ambient){ambient=ctx.createOscillator();ambient.type='sine';ambient.frequency.value=56;ambientGain=ctx.createGain();ambientGain.gain.value=0;ambient.connect(ambientGain);ambientGain.connect(ctx.destination);ambient.start();}
  ambientGain?.gain.setTargetAtTime(levels.ambient,ctx.currentTime,.04);
 }else stopAmbient();}catch{stopAmbient();}}
 const api:WorkstationAudio={
 unlock(){if(disposed)return Promise.resolve(false);if(unlocking)return unlocking;
  unlocking=(async()=>{try{if(!ctx){ctx=makeContext();output=ctx.createGain();output.connect(ctx.destination);}if(ctx.state!=='running')await ctx.resume();if(disposed)return false;sync();return ctx.state==='running';}catch{return false;}})().finally(()=>{unlocking=undefined;});return unlocking;},
 setSettings(s){settings=normalizeAudioSettings(s);sync();},
 isReady(){return !disposed&&ctx?.state==='running';},
 play(sound){if(!ctx||!output||!api.isReady()||audioLevels(settings).effect===0||!tones[sound])return false;try{
  const now=ctx.currentTime;
  // Selection is deliberately sparse; do not interrupt a stronger cue.
  if(sound==='application'&&(active.size>0||now-lastEffectAt<.18))return false;
  lastEffectAt=now;
  // Bound concurrent effects and prevent accidental sound storms.
  for(const oscillator of active){try{oscillator.stop();}catch{}}
  active.clear();
  for(const [freq,offset,duration,amp] of tones[sound]){const osc=ctx.createOscillator(),gain=ctx.createGain(),start=now+offset,end=start+duration;osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(amp,start+.012);gain.gain.exponentialRampToValueAtTime(.001,end);osc.connect(gain);gain.connect(output);active.add(osc);osc.onended=()=>{active.delete(osc);osc.disconnect();gain.disconnect();};osc.start(start);osc.stop(end+.005);}return true;
 }catch{return false;}},
 dispose(){disposed=true;stopAmbient();for(const oscillator of active){try{oscillator.stop();}catch{}}active.clear();try{output?.disconnect();void ctx?.close().catch(()=>{});}catch{}ctx=undefined;output=undefined;}
 };return api;
}
