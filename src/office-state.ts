import { COSMETIC_CATALOGUE, DEFAULT_EQUIPPED, type EquippedCosmetics, type CompletionPlaque } from "./office";
import type { State, Transaction } from "./game";

export type OfficeState = {
  ownedCosmeticIds: string[];
  equipped: EquippedCosmetics;
  plaques: CompletionPlaque[];
};
export type OfficeAction =
  | { type: "buyCosmetic"; cosmeticId: string }
  | { type: "equipCosmetic"; cosmeticId: string };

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
  const cosmetic = COSMETIC_CATALOGUE.find(c => c.id === a.cosmeticId);
  if (!cosmetic) return s;
  const office = s.office;
  const owned = office.ownedCosmeticIds.includes(cosmetic.id);
  if (a.type === "equipCosmetic") {
    if (!owned || office.equipped[cosmetic.item] === cosmetic.id) return s;
    return { ...s, office: { ...office, equipped: { ...office.equipped, [cosmetic.item]: cosmetic.id } } };
  }
  if (a.type !== "buyCosmetic" || owned || !Number.isSafeInteger(cosmetic.price) ||
      cosmetic.price <= 0 || cosmetic.price > s.balance) return s;
  const next = transact(s, {
    id: "cosmetic/" + cosmetic.id, label: "Office · " + cosmetic.name, amount: -cosmetic.price,
  });
  if (next === s) return s;
  return { ...next, office: { ...office, ownedCosmeticIds: [...office.ownedCosmeticIds, cosmetic.id],
    equipped: { ...office.equipped, [cosmetic.item]: cosmetic.id } } };
}
