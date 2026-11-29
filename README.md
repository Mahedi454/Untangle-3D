# UNTANGLE 3D

A colourful, 3D-inspired casual puzzle game for Android and iOS, built with React Native, Expo (SDK 58),
Expo Router and TypeScript (strict). Drag the glossy nodes around the board until no connecting lines cross.

## Features

- **Level Mode** – 1000 deterministic levels (Beginner 1–100, Easy 101–300, Medium 301–600, Hard 601–800, Expert 801–1000),
  locked/unlocked levels, 3-star scoring, best-score tracking, next level and replay.
- **Endless Mode** – infinite procedurally generated puzzles with growing node counts and edge density, per-round
  time limit, 3 lives, streaks, session score, high score and a game-over screen with retry.
- **Daily Challenge** – a date-seeded puzzle (same for everyone each day) with a bonus reward and streak.
- **Interactive SVG board** – drag with `react-native-gesture-handler`; intersections are recomputed live while dragging.
  Edge colours animate (normal → red when crossing → green when solved).
- **Hints, undo, restart, pause, sound toggle**; hints can be bought with coins once used up.
- **Persistence** – AsyncStorage with validation/sanitisation: unlocked levels, stars, best scores, coins, playtime,
  endless stats, settings and achievement progress survive restarts, and corrupted data falls back to safe defaults.
- **14 achievements**, statistics screen, local leaderboard (best endless runs and best level results on the device).
- **Settings** – sound effects, music, vibration (all independent), light/dark/system theme, language (EN/ES/FR/DE),
  reset progress, privacy policy link.
- **Audio & haptics** – generated sound effects and music loop (`npm run gen:sounds`), `expo-haptics` feedback.

## The puzzle engine (`src/engine`)

| File | Responsibility |
| --- | --- |
| `intersectionDetector.ts` | Segment intersection with orientation tests. Handles parallel, collinear and touching segments; edges that share an endpoint are ignored (unless they overlap collinearly). `isSolved` is true only with 0 crossings. |
| `graphGenerator.ts` | Generates a **planar straight-line graph** first (this is the known solution), then scrambles node positions to create the tangled start. Seeded and deterministic, so every puzzle is solvable by construction. |
| `puzzleSolver.ts` | Verifies puzzles (well-formed, solution has 0 crossings, start is tangled) and replays the constructive solution. |
| `difficultyManager.ts` | Level bands, endless difficulty curve, par values, time limits. |
| `scoreCalculator.ts` | Score from time, moves, hints used and difficulty; star thresholds; coins. |
| `hintEngine.ts` | Finds the single-node move that removes the most crossings, falling back to the node's solution spot. Following hints always terminates in a solved board. |
| `gameController.ts` | Pure functions for the live session: drag, undo, hint, solved detection. |

## Getting started

Requirements: Node 20+ (tested with 22), npm, and either the Expo Go app, an Android emulator, or an iOS simulator (macOS).

```bash
npm install          # .npmrc enables legacy-peer-deps, which this Expo SDK needs
npx expo start       # then press a (Android), i (iOS), or scan the QR code with Expo Go
```

Useful scripts:

```bash
npm test             # Jest unit tests (engine, scoring, storage, progress)
npm run typecheck    # tsc --noEmit (strict)
npm run lint         # ESLint
npm run format       # Prettier
npm run gen:sounds   # regenerate WAV files in src/assets/sounds
```

> Reanimated and the gesture handler work in Expo Go. If you later add native modules, use a development build.

## Building an Android APK

The easiest route is EAS Build (cloud), configured in `eas.json` (`preview` profile produces an APK):

```bash
npm install -g eas-cli
eas login
eas build:configure                        # first time only
eas build --platform android --profile preview   # outputs a downloadable .apk
```

For a Play Store release use `eas build --platform android --profile production` (builds an `.aab`).

Local build (needs Android Studio, JDK 17 and the Android SDK):

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease     # APK in android/app/build/outputs/apk/release/
```

(Configure your own signing key for a distributable release build.)

## Building for iOS

iOS binaries must be built with Apple tooling:

```bash
# Cloud build (no Mac needed, Apple Developer account required for devices/TestFlight)
eas build --platform ios --profile preview        # internal distribution
eas build --platform ios --profile production     # App Store build
eas submit --platform ios

# Local build (macOS + Xcode)
npx expo prebuild --platform ios
npx expo run:ios --configuration Release
```

Bundle identifier and Android package are `com.untangle3d.game` (change them in `app.json` before publishing).

## Before publishing

- Replace `privacyPolicyUrl` in `src/constants/gameConfig.ts` with your real policy URL.
- Replace the placeholder icon/splash images in `assets/` with your artwork.
- The "leaderboard" is local to the device; there is no server component.

## Project structure

```
app/            Expo Router routes (thin wrappers around src/screens)
src/components  common UI, game board pieces, layout
src/screens     screen implementations
src/engine      puzzle engine (pure TypeScript, unit tested)
src/store       Zustand stores (game, progress, settings)
src/services    storage, audio/haptics, local analytics
src/hooks       timer, sound, theme/i18n, progress selectors
src/constants   colours, typography, spacing, level bands, i18n, achievements
__tests__       Jest tests
scripts         sound generator
```

## Online services (Supabase + email code sign-in)

The game works fully offline when no Supabase project is configured (no sign-in screen then).
With a project configured, players sign in with their **email and a 6-digit code**; progress, username
and rewards belong to that account, so a new phone or a reinstall restores everything.

Full step-by-step instructions (project, SQL, email template with the code, SMTP, `.env`, testing):
**[docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md)**.

Short version: create a Supabase project, run `supabase/migrations/0001_init.sql`, put `{{ .Token }}`
in the *Magic Link* and *Confirm signup* email templates, fill `.env` (see `.env.example`), restart with
`npx expo start -c`.

What is connected: email-code sign-in, atomic case-insensitive unique usernames (`claim_username`),
cloud save merge/upload, sign-out (clears this device, the cloud copy stays). Not yet: server-validated
rewards, leaderboards, guilds, the Wonder Project (see `docs/ARCHITECTURE.md`).
