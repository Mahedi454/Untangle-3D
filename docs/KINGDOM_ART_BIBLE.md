# UNTANGLE 3D – kingdom art bible and asset status

## What exists today (honest status)

| Item | Status |
| --- | --- |
| Catalogue of 15 buildings x 10 levels with the feature of each level | Done – `src/constants/kingdomCatalog.ts` |
| Manifest of all 150 reference files | Done – `assets/kingdom/manifest.json` (regenerate with `KINGDOM_ASSETS=1 npx jest kingdomAssets`) |
| Reference images | **150 of 150** rendered and checked: all 15 buildings x 10 levels in `assets/kingdom/references/`; contact sheets in `assets/kingdom/contact_sheets/` |
| Pending references | None: all 150 are rendered (2D vector) and visually verified |
| 3D models (GLB) | **150 of 150 exported and loaded back.** All 15 buildings x 10 levels exist as real 3D GLB files in `assets/kingdom/models/`, built by `tools/kingdom-3d-generator/` (no Blender) and checked by loading each file back with GLTFLoader. They are code-generated approximations of the 2D references, not identical copies. The Kingdom screen now draws them in-game (Skia, `src/components/kingdom/model3d/`); a building shows its 2D art until its model has loaded, and the shop/compare previews stay 2D. Buildings are rendered with a depth-buffered software rasteriser (`raster.ts`); the camera fits the whole kingdom into the area the HUD leaves free (`camera.ts`). Not yet checked on a physical device. |

The renders come from the same code the game draws with (`src/components/kingdom/art/`), so what you
see in the files is exactly what appears in the app. They are not AI images and not 3D models.

## Camera and scale
- Isometric three-quarter view, 2:1 tile diamond (64 x 32 px at zoom 1).
- Footprints: 1x1 = 64 px diamond, 2x2 = 128 px, 3x3 = 192 px. Ground centre is the drawing origin.
- Light comes from the upper left: top face lightest, left face base colour, right face darkest.
- Soft ground shadow ellipse under every building.

## Palette (`ART` in `artKit.tsx`)
Grass #70C94B, Dark Forest #245B35, Royal Blue #2878E5, Sky Blue #36B8FF, Gold #FFC857,
Royal Purple #6C4BFF, Stone #929BA9, Wood #98613B, Warm White #F5F1E8, Crystal #83E9FF.

## Level progression rule
Levels 1-3 are wood and thatch, 4-5 stone and blue roofs, 6-8 gold trim, towers and clocks, 9-10
palace materials, gold roofs and crystal. Each level adds a real feature from the catalogue; the
silhouette stays recognisable.

## Pipeline for the remaining buildings
1. Add `art/<Name>Art.tsx` with a 10-row spec, using `artKit` primitives.
2. Add the building to `buildings.ts` (`TEN_LEVELS`, limits, costs) and to the `BuildingArt` switch.
3. Run `KINGDOM_ASSETS=1 npx jest kingdomAssets`, look at the sheet, fix, repeat.
4. For true 3D: model in Blender from these references, export GLB, load with a runtime that supports
   it (react-native-filament or expo-three). That is a separate production step.

## Peaceful design note
The brief says no defensive buildings. The game currently still has Wall, Gate and Guard Tower (added
earlier) and a trophy Arena. They are not part of the 15-building set and can be removed or turned
into purely decorative items on request.
