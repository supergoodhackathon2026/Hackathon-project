import type {WorkstationSound} from "./workstationAudio";
export type CueSnapshot=Readonly<{career:string;completed:number;victory:boolean;attempt:number;application:string|null;verified:readonly string[];recognition:readonly string[]}>;
/** Pure presentation policy; one cue at most per committed state transition.
 * Never replay cues merely because a view mounted, a save loaded, or mute changed. */
export function chooseCue(previous:CueSnapshot,next:CueSnapshot):WorkstationSound|null {
 if(next.victory&&!previous.victory)return "victory";
 if(next.career!==previous.career&&next.completed>previous.completed)return "promotion";
 if(next.completed>previous.completed)return "completion";
 if(next.recognition.some(id=>!previous.recognition.includes(id)))return "achievement";
 if(next.attempt!==previous.attempt)return null;
 if(next.verified.some(id=>!previous.verified.includes(id)))return "verification";
 if(next.application&&next.application!==previous.application)return "application";
 return null;
}
