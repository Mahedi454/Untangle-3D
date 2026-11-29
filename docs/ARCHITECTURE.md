# UNTANGLE 3D – Architecture, Design System and Roadmap

Status legend: **Done** (implemented and tested), **Partial**, **Planned** (not built), **Needs backend**.

## 1. Architecture

```
app/                 Expo Router routes (thin wrappers around src/screens)
src/
  components/        common (buttons, cards, modal, splash...), game, layout
  screens/           screen implementations
  engine/            pure TypeScript puzzle engine (unit tested, no React)
  store/             Zustand: game, progress, settings
  services/          storage, audio/haptics, username, local analytics
  hooks/             timer, sound, theme/i18n, progress selectors
  constants/         colors (tokens), typography, spacing, levels, i18n, achievements
  types/             shared types
__tests__/           Jest tests
docs/                this file
```

Principles: game logic never lives in components; `engine/` has no React imports; stores call
services; screens only compose components and read stores. Everything that talks to a server will go
through a single `src/api/` layer (Phase 6) so offline play keeps working.

### Backend boundary (not built yet)

The client must never decide rewards or ranks. Planned server responsibilities: authentication,
reward validation (puzzle attempts are re-verified from the submitted move log and solve time),
leaderboard computation, currency transaction ledger with idempotency keys, rate limiting, unique
usernames, guilds and the Global Wonder Project counter. Firebase or Supabase can host this; the choice
is **open** and is required before Phase 5/6.

## 2. Design system

### Color tokens (`src/constants/colors.ts`)

| Token | Hex | Use |
| --- | --- | --- |
| `Brand.primary` | #6C4BFF | Primary actions, selected navigation |
| `Brand.primaryLight` | #9B7BFF | Secondary purple |
| `Brand.blue` | #36B8FF | Interactive puzzle elements |
| `Brand.cyan` | #45E6D2 | Secondary highlights, progress |
| `Brand.success` | #36D99A | Completion, success |
| `Brand.accent` | #FFC857 | Coins, rewards, achievements |
| `Brand.secondary` | #FF6B9A | Special events, premium accents |
| `Brand.danger` | #FF647C | Errors, crossing lines |
| dark `background` | #10152B | Default background |
| dark `card` / `surface` | #1B2340 / #252F50 | Cards, secondary surfaces |
| dark `text` / `textMuted` | #FFFFFF / #B7C1DC | Text |

Gradients (`Gradients`): primary purple→blue, progress blue→cyan, coin gold→orange, premium purple→pink,
success cyan→mint. Dark is the default theme; a light theme with the same brand colors is available in
Settings.

### Typography (`src/constants/typography.ts`)

Poppins (700/800/600) for headings and numbers, Inter (500/600/700) for body and captions, loaded in
`app/_layout.tsx`. Scale: display 38, title 26, heading 21, subheading 16, body 14, caption 12.

### Components

`CustomButton` (gradient, 3D lip, press animation, click sound), `IconButton`, `GlassCard`,
`ProgressBar`, `Modal`, `StarRating`, `CoinBadge`, `Logo`, `SplashView`, `UntangleAnimation`,
`FeatureRoadmap` (honest "not available yet" panel), `BottomNavigation`, `AppHeader`, `Screen`.

## 3. Navigation flow

```
index (animated splash)
 ├─ first launch → onboarding (3 slides) → username (permanent) → home
 └─ returning    → home
Bottom tabs: Home · Play · Kingdom · Compete · Profile
Home    → levels → game/[mode]   (level | endless | daily)
Play    → levels / endless / daily
Kingdom → (Phase 4)
Compete → local leaderboard now; global competition (Phase 5–6)
Profile → achievements · statistics · settings
```

## 4. Screen plan and status

| Screen | Status |
| --- | --- |
| Splash | **Done** – animated untangling lines, loader |
| Onboarding | **Done** – 3 slides with illustrations |
| Home dashboard | **Partial** – avatar, player level + XP bar, coins, gems, total score, missions card, modes, daily. Hero art, weekly/event/achievement carousels: Phase 5 |
| Puzzle screen | **Done** (drag, live crossings, hints, undo, restart, pause, countdown). Reward screen shows coins/stars; XP and best-time status are Phase 3 |
| Level select | **Done** – 1000 levels, 5 stages (Master/Legendary stages: Phase 2) |
| Endless | **Partial** – score, streak, lives, timer. Combo multiplier, global board: Phase 2/5 |
| Profile | **Done (local)** – avatar colour, level/XP, gems, stats, username change, links. Frames: later |
| Settings | **Partial** – sound, music, vibration, theme, language, reset, privacy link. Volume sliders, reduced motion, account, restore purchases, logout: Phase 6/7 |
| Kingdom + building shop | **Done (local)** – isometric island, 10 buildings, place/move/flip/upgrade/sell, coin factory income, land growth, 4 island themes. Skins/avatar items/decorations shop: later |
| Compete, Guilds, Wonder Project | **Planned, needs backend** (Phase 5–6) |
| Missions | **Done (local)** – 5 daily + 3 weekly, claim rewards, reset timers. Wonder Project mission needs Phase 5 |

## 5. Roadmap

1. **Foundation** – done: theme tokens, fonts, 5-tab navigation, splash, onboarding, base components.
2. **Core puzzle** – largely done; remaining: Master/Legendary stages, difficulty score and reward config per level, combo scoring, visual themes.
3. **Progression** – done (local): XP/levels, gems, missions, avatars, profile, extra achievements. Rewards are client-calculated; server validation comes with Phase 6.
4. **Kingdom** – done (local, client-trusted): island, buildings, upgrades, shop, themes, factory income. Server validation of spending comes with Phase 6.
5. **Competition** – leaderboards, daily/weekly competition, Wonder Project (server).
6. **Online** – auth, cloud saves, guilds, server validation, anti-cheat, unique usernames.
7. **Polish** – audio/animation pass, performance, device testing, store builds.
