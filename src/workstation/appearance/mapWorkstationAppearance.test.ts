import { describe, expect, it } from 'vitest';
import { DEFAULT_EQUIPPED, SAMPLE_PLAQUES, type CompletionPlaque } from '../../office';
import { mapWorkstationAppearance, projectPlaques } from './mapWorkstationAppearance';
const starter={equipped:DEFAULT_EQUIPPED,ownedCosmeticIds:Object.values(DEFAULT_EQUIPPED),plaques:[]};
describe('cosmetic-only workstation projection',()=>{
  it('maps authoritative starter IDs',()=>{
    expect(mapWorkstationAppearance(starter)).toMatchObject({desk:'oak',monitor:'standard',computer:'classic',chair:'mesh',wall:'slate',decoration:'plants',lighting:'neutral'});
  });
  it('maps owned upgrades and leaves source intact',()=>{
    const equipped={...DEFAULT_EQUIPPED,desk:'desk-white',monitor:'monitor-ultrawide',computer:'computer-retro',chair:'chair-leather',wall:'wall-sage',decoration:'decor-lamp'};
    const input={equipped,ownedCosmeticIds:Object.values(equipped),plaques:SAMPLE_PLAQUES};
    const before=JSON.stringify(input);
    expect(mapWorkstationAppearance(input)).toMatchObject({desk:'white',monitor:'ultrawide',computer:'retro',chair:'leather',wall:'sage',decoration:'lamp',lighting:'warm',plant:false});
    expect(JSON.stringify(input)).toBe(before);
  });
  it('falls back for unknown, unowned and cross-category IDs',()=>{
    expect(mapWorkstationAppearance({...starter,equipped:{desk:'desk-carbon',wall:'unknown',monitor:'desk-oak'}})).toMatchObject({desk:'oak',wall:'slate',monitor:'standard'});
  });
  it('projects placed plaques only and handles movement/removal',()=>{
    expect(projectPlaques(SAMPLE_PLAQUES)).toEqual([{id:'level-1',label:'First Response',x:12/86,y:20/82,level:SAMPLE_PLAQUES[0].level}]);
    const moved:CompletionPlaque={...SAMPLE_PLAQUES[0],x:86,y:82};
    expect(projectPlaques([moved])).toEqual([{id:'level-1',label:'First Response',x:1,y:1,level:moved.level}]);
    expect(projectPlaques([{...moved,placed:false}])).toEqual([]);
  });
  it('clamps malformed coordinates without moving valid overlapping plaques',()=>{
    const base=SAMPLE_PLAQUES[0];
    const plaques=[{...base,x:NaN,y:Infinity},{...base,id:'second',x:43,y:41},{...base,id:'second'}];
    const result=projectPlaques(plaques);
    expect(result).toHaveLength(2);
    expect(result.every(p=>p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)).toBe(true);
    expect(result.map(p=>[p.x,p.y])).toEqual([[.5,.5],[.5,.5]]);
  });
});
