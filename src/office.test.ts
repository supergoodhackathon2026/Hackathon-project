import { describe, expect, it } from "vitest";
import {
  clampWallPosition,
  COSMETIC_CATALOGUE,
  DEFAULT_EQUIPPED,
  getCosmetic,
  SAMPLE_PLAQUES,
  type OfficeItem,
} from "./office";

describe("office cosmetic catalogue", () => {
  it("offers multiple cosmetic-only options for every major item", () => {
    const items: OfficeItem[] = ["desk", "computer", "monitor", "chair", "wall", "decoration"];
    for (const item of items) {
      expect(COSMETIC_CATALOGUE.filter((cosmetic) => cosmetic.item === item).length).toBeGreaterThanOrEqual(2);
    }
  });

  it("resolves every default equipped selection to a matching item", () => {
    for (const item of Object.keys(DEFAULT_EQUIPPED) as OfficeItem[]) {
      expect(getCosmetic(item, DEFAULT_EQUIPPED[item]).item).toBe(item);
    }
  });

  it("does not grant functional attributes to catalogue entries", () => {
    for (const cosmetic of COSMETIC_CATALOGUE) {
      expect(Object.keys(cosmetic).sort()).toEqual(["description", "id", "item", "name", "price", "swatch"]);
    }
  });
});

describe("wall plaque placement", () => {
  it("clamps positions to the wall, including the plaque footprint", () => {
    expect(clampWallPosition({ x: -12, y: -4 })).toEqual({ x: 0, y: 0 });
    expect(clampWallPosition({ x: 120, y: 140 })).toEqual({ x: 86, y: 82 });
  });

  it("supports custom plaque footprints", () => {
    expect(clampWallPosition({ x: 98, y: 99 }, 20, 25)).toEqual({ x: 80, y: 75 });
  });

  it("uses distinct sample plaque IDs and retains unplaced ownership", () => {
    expect(new Set(SAMPLE_PLAQUES.map((plaque) => plaque.id)).size).toBe(SAMPLE_PLAQUES.length);
    expect(SAMPLE_PLAQUES.some((plaque) => !plaque.placed)).toBe(true);
  });
});
