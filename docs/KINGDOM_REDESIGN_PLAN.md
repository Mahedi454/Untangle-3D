# Kingdom redesign – audit, decisions and plan

## 1. Audit of the current code

| Area | What exists |
| --- | --- |
| Rendering | `react-native-svg` scene (`KingdomWorld`, `BuildingArt`, `WorldProps`): ~2,000 static shapes (terrain, forest, tiles) memoised once, plus buildings. Camera is a Reanimated transform on the whole SVG view. |
| Rules | `engine/kingdomEngine.ts`: 15x15 grid, land growth by kingdom level, place/move/flip/upgrade/sell, coin-factory income. Pure functions, unit tested. |
| Catalogue | 10 buildings (`constants/buildings.ts`), 3 levels each, instant construction. |
| Economy | Coins, gems, XP in `progressStore`. Level reward = 10 coins + 5 per star. No ads, no coin packs, no ad-free purchase, no Master/Legendary stages. |
| Backend | Supabase: email-OTP login, unique usernames, cloud save (client written). No kingdom tables, no server-side validation. |

## 2. Rendering decision

SVG is fine for a static village but has real limits for what the brief asks:

- Every animated thing (smoke, spinning towers, coin pops, water, swaying trees) would need its own Reanimated binding per SVG element; hundreds of them stall the JS/UI thread.
- No viewport culling: all shapes are drawn even when off-screen.
- A 44x44-style map (1,900 tiles) is far beyond what SVG can draw.

**Decision:** keep SVG for Phase 1 (UI, camera, selection) and migrate the map renderer to
`@shopify/react-native-skia` (GPU canvas, ships with Expo, supports culling and cheap per-frame
animation) before Phase 2 adds animated buildings and a bigger map. Unity and a WebGL engine are not
justified: they would replace the whole stack for a 2.5D isometric scene that Skia handles.

## 3. Phases

1. **Phase 1 – immersive UI and camera** (done): landscape Kingdom, new HUD, momentum panning, zoom
   limits, centre-on-building, contextual building actions, info panel, notifications, menu back to
   the main game.
2. **Phase 1b – Skia terrain** (done): ground, forest and fence draw as one GPU picture; buildings still SVG.
3. **Phase 2 – construction**: catalogue categories, durations, builders and job queue, footprints
   preview and confirm/cancel, walls that connect.
4. **Phase 3 – progression**: Town Hall gating, land expansion with costs, decorations.
5. **Phase 4 – puzzle challenges**: trophies, history, defence effects (foundation).
6. **Phase 5 – Supabase authority**: kingdom tables, server-validated placement, timers, coin ledger,
   RLS, anti-cheat.

## 4. Conflicts with the brief (need a decision)

- **Coin rewards (5/8/12/15/20/25 by difficulty), rewarded ads (3 x 25 coins), coin packages and
  lifetime ad-free entitlement** do not exist in this codebase, and Master/Legendary stages are not
  built. Adopting the per-difficulty values would cut income by about 60%, which breaks current
  building prices.
- **Server-authorised placement and timers** require Phase 5; until then costs and timers are
  client-calculated and tamperable.
- **Walls, defence buildings and a builder queue** need construction jobs, so they start in Phase 2.
