export type OfficeItem = "desk" | "computer" | "monitor" | "chair" | "wall" | "decoration";

export type Cosmetic = {
  id: string;
  item: OfficeItem;
  name: string;
  description: string;
  price: number;
  swatch: string;
};

export type EquippedCosmetics = Record<OfficeItem, string>;

export type CompletionPlaque = {
  id: string;
  level: number;
  title: string;
  completedAt: string;
  placed: boolean;
  x: number;
  y: number;
};

export type WallPosition = { x: number; y: number };

// Catalogue prices are display/sample data only. The shared economy owns all real transactions.
export const COSMETIC_CATALOGUE: Cosmetic[] = [
  { id: "desk-oak", item: "desk", name: "Warm oak", description: "Natural wood grain and a clean edge.", price: 80, swatch: "#a87548" },
  { id: "desk-carbon", item: "desk", name: "Carbon black", description: "Dark, understated workstation.", price: 120, swatch: "#303b42" },
  { id: "desk-white", item: "desk", name: "Arctic white", description: "Bright minimalist finish.", price: 150, swatch: "#d8dedb" },
  { id: "computer-classic", item: "computer", name: "Classic tower", description: "A compact charcoal desktop.", price: 60, swatch: "#47545a" },
  { id: "computer-neon", item: "computer", name: "Neon case", description: "A subtle illuminated front panel.", price: 110, swatch: "#385c55" },
  { id: "computer-retro", item: "computer", name: "Retro beige", description: "A nostalgic warm-grey tower.", price: 130, swatch: "#b7aa91" },
  { id: "monitor-studio", item: "monitor", name: "Studio display", description: "A slim professional screen.", price: 70, swatch: "#293b43" },
  { id: "monitor-ultrawide", item: "monitor", name: "Ultrawide", description: "A wider cinematic silhouette.", price: 140, swatch: "#243e46" },
  { id: "monitor-amber", item: "monitor", name: "Amber glass", description: "A warm-toned display frame.", price: 125, swatch: "#79543b" },
  { id: "chair-mesh", item: "chair", name: "Mesh task chair", description: "A breathable everyday seat.", price: 65, swatch: "#344b4a" },
  { id: "chair-leather", item: "chair", name: "Executive leather", description: "A rich leather-look finish.", price: 135, swatch: "#68483d" },
  { id: "chair-violet", item: "chair", name: "Violet edition", description: "A confident accent colour.", price: 115, swatch: "#655477" },
  { id: "wall-slate", item: "wall", name: "Slate panels", description: "Deep architectural wall panels.", price: 90, swatch: "#34434a" },
  { id: "wall-sage", item: "wall", name: "Quiet sage", description: "A softer green office backdrop.", price: 100, swatch: "#536b5b" },
  { id: "wall-midnight", item: "wall", name: "Midnight", description: "A dark, atmospheric finish.", price: 145, swatch: "#202d3d" },
  { id: "decor-plants", item: "decoration", name: "Desk greenery", description: "A little life beside the workstation.", price: 35, swatch: "#5e986b" },
  { id: "decor-lamp", item: "decoration", name: "Architect lamp", description: "A warm pool of task lighting.", price: 55, swatch: "#d7ad66" },
  { id: "decor-books", item: "decoration", name: "Reference stack", description: "A stack of well-used field guides.", price: 40, swatch: "#9b7655" },
];

export const DEFAULT_EQUIPPED: EquippedCosmetics = {
  desk: "desk-oak",
  computer: "computer-classic",
  monitor: "monitor-studio",
  chair: "chair-mesh",
  wall: "wall-slate",
  decoration: "decor-plants",
};

export const SAMPLE_OWNED_COSMETICS = [
  "desk-oak", "computer-classic", "monitor-studio", "chair-mesh", "wall-slate", "decor-plants",
  "desk-carbon", "monitor-ultrawide", "chair-leather", "decor-lamp",
];

export const SAMPLE_PLAQUES: CompletionPlaque[] = [
  { id: "level-1", level: 1, title: "First Response", completedAt: "2026-11-12", placed: true, x: 12, y: 20 },
  { id: "level-2", level: 2, title: "Network Guardian", completedAt: "2026-11-18", placed: false, x: 0, y: 0 },
];

export function clampWallPosition(position: WallPosition, plaqueWidth = 14, plaqueHeight = 18): WallPosition {
  return {
    x: Math.min(Math.max(position.x, 0), 100 - plaqueWidth),
    y: Math.min(Math.max(position.y, 0), 100 - plaqueHeight),
  };
}

export function getCosmetic(item: OfficeItem, id: string): Cosmetic {
  return COSMETIC_CATALOGUE.find((cosmetic) => cosmetic.item === item && cosmetic.id === id)
    ?? COSMETIC_CATALOGUE.find((cosmetic) => cosmetic.id === DEFAULT_EQUIPPED[item])!;
}
