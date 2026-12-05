# Authoritative cosmetic projection (#66)

Call mapWorkstationAppearance(office) with the existing OfficeState shape (equipped, ownedCosmeticIds, plaques). The mapper reads the existing catalogue and starter IDs and outputs WorkstationAppearance. Invalid or unowned selections fall back to starter; no catalogue, ownership, ledger, rank or persistence is duplicated. All six existing categories map to local CSS variants. Keyboard/mouse geometry is unchanged because the catalogue has no independent IDs; the ultrawide variant preserves monitor aperture for usability.

Saved plaque positions are percentages of the wider office wall, clamped by existing clampWallPosition to x=0..86 and y=0..82. projectPlaques normalizes these ranges; x chooses the left/right visible rail, y positions within it, and nearby positions are deterministically spaced for display only. The monitor hides the middle wall, so this is not a pixel-identical projection of wider office placement; narrow view hides decorative rails. No changes to source plaque placement, ownership or awards. Very crowded rails may still overlap physically at small heights; browser verification needed.

Pure mapping tests authored for default/owned/unknown/unowned, movement/removal, collision handling, non-mutation. No execution claim. CSS and SVG are original local procedural artwork; no external services.
