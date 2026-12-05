# Office feature integration contract

The office studio is intentionally self-contained. Its sample wallet, owned cosmetics, equipped selections and plaque collection live in component state and are not authoritative game data.

## Shared economy / cosmetics

The future integration should inject the current balance and owned cosmetic IDs and delegate purchase validation to the existing economy purchase contract (#17). The office UI only needs a small adapter:

```ts
type OfficeCosmeticAdapter = {
  balance: number;
  ownedCosmeticIds: string[];
  equipped: EquippedCosmetics;
  purchase: (cosmeticId: string) => Promise<{ ok: boolean; balance: number }>;
  equip: (item: OfficeItem, cosmeticId: string) => Promise<boolean>;
};
```

The adapter should reject purchases for insufficient funds or duplicate ownership and persist equipped IDs through the existing save contract (#25). No catalogue entry contains functional upgrade statistics.

## Completion plaques

The achievement/game-state layer should award a unique plaque when a career level is completed. The award operation should be idempotent by stable plaque ID (for example `level-<levelId>`). The office expects the shared layer to provide:

```ts
type OfficePlaqueAdapter = {
  plaques: CompletionPlaque[];
  awardCompletedLevel: (levelId: string, title: string) => Promise<void>;
  savePlacements: (placements: Array<Pick<CompletionPlaque, "id" | "placed" | "x" | "y">>) => Promise<void>;
};
```

The office handles visual placement and bounds only. Coordinates are normalized percentages relative to the wall; clamp each plaque by its rendered footprint. Removing a plaque changes `placed` only and must not delete its ownership/achievement record. The shared persistence contract restores both the collection and placement.

## Integration boundaries

- The office studio does not import or mutate investigation, scoring, campaign, or shared game-state modules.
- No changes are made to the investigation engine or current save implementation.
- The sample balance and sample inventory are development fixtures only; replace them with adapters before connecting the live shop.
- Navigation currently lives in the app shell. A later office route can host the same `Office` component.
