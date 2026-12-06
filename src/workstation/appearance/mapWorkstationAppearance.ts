import { DEFAULT_EQUIPPED, COSMETIC_CATALOGUE, type OfficeItem, type EquippedCosmetics, type CompletionPlaque } from '../../office';
import type { WorkstationAppearance, WorkstationPlaque } from '../scene/WorkstationScene';

export interface AppearanceInput {
  equipped: Readonly<Partial<EquippedCosmetics>>;
  ownedCosmeticIds: readonly string[];
  plaques: readonly CompletionPlaque[];
}
const normalized = (value: number, maximum: number) => Number.isFinite(value) ? Math.max(0, Math.min(1, value / maximum)) : 0.5;

/** Preserve authoritative normalized wall coordinates in every view.
 * Monitor occlusion is physical; do not relocate or separate overlapping plaques. */
export function projectPlaques(plaques: readonly CompletionPlaque[]): WorkstationPlaque[] {
  const seen = new Set<string>();
  const projected: WorkstationPlaque[] = [];
  for (const plaque of plaques) {
    if (!plaque.placed || !plaque.id || seen.has(plaque.id)) continue;
    seen.add(plaque.id);
    projected.push({id:plaque.id,label:plaque.title || 'Completion plaque',
      x:normalized(plaque.x,86),y:normalized(plaque.y,82),level:plaque.level});
  }
  return projected;
}

/** Maps existing catalogue IDs only. Unknown/unowned selections fall back to starter equipment.
 * No reward, speed, tool eligibility, inventory or save effects.
 */
export function mapWorkstationAppearance(input: AppearanceInput): WorkstationAppearance {
  const owned = new Set(input.ownedCosmeticIds);
  const pick = (item: OfficeItem): string => {
    const id=input.equipped[item];
    return id && owned.has(id) && COSMETIC_CATALOGUE.some(c=>c.id===id && c.item===item) ? id : DEFAULT_EQUIPPED[item];
  };
  const desk=pick('desk'), monitor=pick('monitor'), computer=pick('computer'),
    chair=pick('chair'), wall=pick('wall'), decoration=pick('decoration');
  return {
    desk:desk==='desk-carbon'?'carbon':desk==='desk-white'?'white':'oak',
    monitor:monitor==='monitor-ultrawide'?'ultrawide':monitor==='monitor-amber'?'amber':'standard',
    computer:computer==='computer-neon'?'neon':computer==='computer-retro'?'retro':'classic',
    chair:chair==='chair-leather'?'leather':chair==='chair-violet'?'violet':'mesh',
    wall:wall==='wall-sage'?'sage':wall==='wall-midnight'?'midnight':'slate',
    decoration:decoration==='decor-lamp'?'lamp':decoration==='decor-books'?'books':'plants',
    lighting:decoration==='decor-lamp'?'warm':wall==='wall-midnight'?'cool':'neutral',
    plant:decoration==='decor-plants',
    plaques:projectPlaques(input.plaques)
  };
}
