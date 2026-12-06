import {policyFor} from "./economy/policy";
import { clampWallPosition, COSMETIC_CATALOGUE, DEFAULT_EQUIPPED, type EquippedCosmetics, type CompletionPlaque } from "./office";
import { careers, jobs, type JobDefinition } from "./jobs";
import type { State, Transaction } from "./game";

export type OfficeState = {
  ownedCosmeticIds: string[];
  equipped: EquippedCosmetics;
  plaques: CompletionPlaque[];
};
export type OfficeAction =
  | { type: "buyCosmetic"; cosmeticId: string }
  | { type: "equipCosmetic"; cosmeticId: string }
  | { type: "placePlaque"; plaqueId: string; x: number; y: number }
  | { type: "removePlaque"; plaqueId: string };

export function initialOffice(): OfficeState {
  return {
    ownedCosmeticIds: Object.values(DEFAULT_EQUIPPED),
    equipped: { ...DEFAULT_EQUIPPED },
    plaques: [],
  };
}

// Game state owns the balance and ledger. Office transitions never maintain a second wallet.
export function transitionOffice(s: State, a: OfficeAction, transact: (s: State, t: Transaction) => State): State {
  if (s.balance <= 0) return s;
  if (a.type === "placePlaque" || a.type === "removePlaque") {
    const plaque = s.office.plaques.find(p => p.id === a.plaqueId);
    if (!plaque) return s;
    let updated: CompletionPlaque;
    if (a.type === "removePlaque") {
      if (!plaque.placed) return s;
      updated = { ...plaque, placed: false };
    } else {
      if (!Number.isFinite(a.x) || !Number.isFinite(a.y)) return s;
      const position = clampWallPosition({ x: a.x, y: a.y });
      if (plaque.placed && plaque.x === position.x && plaque.y === position.y) return s;
      updated = { ...plaque, ...position, placed: true };
    }
    return { ...s, office: { ...s.office, plaques: s.office.plaques.map(p => p.id === plaque.id ? updated : p) } };
  }
  const cosmetic = COSMETIC_CATALOGUE.find(c => c.id === a.cosmeticId);
  if (!cosmetic) return s;
  const office = s.office;
  const owned = office.ownedCosmeticIds.includes(cosmetic.id);
  if (a.type === "equipCosmetic") {
    if (!owned || office.equipped[cosmetic.item] === cosmetic.id) return s;
    return { ...s, office: { ...office, equipped: { ...office.equipped, [cosmetic.item]: cosmetic.id } } };
  }
  const price=s.mode==="developer"?0:policyFor(s.economyVersion??1).cosmetics[cosmetic.id];
  if (a.type !== "buyCosmetic" || owned || !Number.isSafeInteger(price) ||
      price < 0 || (s.mode!=="developer"&&price===0) || price > s.balance) return s;
  const next = transact(s, {
    id: "cosmetic/" + cosmetic.id, label: "Office · " + cosmetic.name, amount: -price,
  });
  if (next === s) return s;
  return { ...next, office: { ...office, ownedCosmeticIds: [...office.ownedCosmeticIds, cosmetic.id],
    equipped: { ...office.equipped, [cosmetic.item]: cosmetic.id } } };
}

// Derived only from validated player-job completions; never from assistant income or UI events.
// The final configured position is complete only when it has at least one implemented job
// and all its implemented jobs are complete. Do not award empty, future positions.
export function awardCompletedPlaques(office: OfficeState, completed: readonly string[], completedAt: string,
    catalog: readonly JobDefinition[] = jobs): OfficeState {
  const awarded: CompletionPlaque[] = [];
  for (const [index, career] of careers.entries()) {
    const levelJobs = catalog.filter(j => j.career === career.name);
    const required = career.completedRequired ?? levelJobs.length;
    const count = levelJobs.filter(j => completed.includes(j.id)).length;
    const id = "career-" + career.name.toLowerCase();
    if (required <= 0 || count < required || office.plaques.some(p => p.id === id)) continue;
    const position = clampWallPosition({ x: 8 + index * 17, y: 12 });
    awarded.push({ id, level: index + 1, title: career.name + " completion", completedAt, placed: false, ...position });
  }
  return awarded.length ? { ...office, plaques: [...office.plaques, ...awarded] } : office;
}
