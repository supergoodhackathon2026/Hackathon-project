import {describe,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {audioLevels,createWorkstationAudio,DEFAULT_AUDIO,normalizeAudioSettings,SOUND_LABELS} from './workstationAudio';
import {AudioControls,AudioPreview} from './AudioControls';
describe('optional local audio',()=>{
 it('starts muted, normalizes invalid levels and respects independent volumes',()=>{expect(audioLevels(DEFAULT_AUDIO)).toEqual({effect:0,ambient:0});expect(normalizeAudioSettings({...DEFAULT_AUDIO,masterVolume:NaN,effectVolume:2})).toMatchObject({masterVolume:0,effectVolume:1});expect(audioLevels({muted:false,masterVolume:.5,effectVolume:.6,ambientEnabled:true})).toEqual({effect:.3,ambient:.0225});});
 it('never constructs audio before explicit unlock and handles unavailable API',async()=>{const factory=vi.fn(()=>{throw Error('unsupported')});const engine=createWorkstationAudio(DEFAULT_AUDIO,factory);expect(engine.play('startup')).toBe(false);expect(factory).not.toHaveBeenCalled();expect(await engine.unlock()).toBe(false);expect(engine.isReady()).toBe(false);engine.dispose();expect(await engine.unlock()).toBe(false);});
 it('provides all eight effects and controlled settings without autoplay',()=>{expect(Object.keys(SOUND_LABELS)).toHaveLength(8);const html=renderToStaticMarkup(<AudioPreview settings={DEFAULT_AUDIO} onChange={()=>{}}/>);expect(html).toContain('Audio not initialized');expect(html).toContain('Enable preview audio');expect(html).toContain('Career promotion');expect(renderToStaticMarkup(<AudioControls settings={DEFAULT_AUDIO} onChange={()=>{}}/>)).toContain('checked=""');});
});
