import { create } from 'zustand';
import { GameConfig } from '../constants/gameConfig';
import { TOTAL_LEVELS, getBand } from '../constants/levels';
import {
  getDailyConfig,
  getEndlessConfig,
  getEndlessTimeLimit,
  getLevelDefinition,
  getPar,
} from '../engine/difficultyManager';
import {
  beginDrag,
  canUseHint,
  computeHint,
  createSession,
  dragTo,
  endDrag,
  grantHints,
  restartSession,
  spendHint,
  undo,
  type GameSession,
} from '../engine/gameController';
import { generatePuzzle } from '../engine/graphGenerator';
import { calculateEndlessRoundScore, calculateScore } from '../engine/scoreCalculator';
import { analyticsService } from '../services/analyticsService';
import { audioService, type HapticKind, type SoundName } from '../services/audioService';
import type { GameMode, Hint, Point, PuzzleConfig } from '../types/game.types';
import { dateKey } from '../utils/formatting';
import { submitBattle } from '../services/arenaService';
import { didWin, rivalFor } from '../engine/battleEngine';
import { hashString, newSeed } from '../utils/random';
import { useProgressStore } from './progressStore';
import { useSettingsStore } from './settingsStore';

export type RunStatus = 'idle' | 'playing' | 'paused' | 'won' | 'lost';

export interface RoundSummary {
  score: number;
  stars: 1 | 2 | 3;
  coins: number;
  timeSeconds: number;
  moves: number;
  hintsUsed: number;
  isNewBest: boolean;
  streakBonus: number;
  /** XP earned by this solve. */
  xp: number;
  /** Gems awarded (player level milestones). */
  gems: number;
  /** New player level if this solve levelled the player up, otherwise null. */
  newPlayerLevel: number | null;
}

export interface BattleState {
  rivalName: string;
  /** Seconds to beat. */
  rivalTime: number;
  result: { won: boolean; delta: number; trophies: number } | null;
}

export interface EndlessRunState {
  round: number;
  score: number;
  streak: number;
  bestStreak: number;
  lives: number;
  isNewHighScore: boolean;
  /** True once all lives are lost. */
  over: boolean;
}

interface GameState {
  mode: GameMode | null;
  level: number;
  config: PuzzleConfig | null;
  parTime: number;
  parMoves: number;
  seed: number;
  session: GameSession | null;
  status: RunStatus;
  elapsed: number;
  /** Seconds allowed for the current round (endless only, otherwise 0). */
  timeLimit: number;
  activeHint: Hint | null;
  summary: RoundSummary | null;
  endless: EndlessRunState;
  /** A puzzle battle against a simulated rival, or null. */
  battle: BattleState | null;
  /** Increments for each new puzzle so UI can reset animations. */
  puzzleId: number;

  startLevel: (level: number) => void;
  startEndless: () => void;
  startDaily: () => void;
  startBattle: (level: number) => void;
  nextEndlessRound: () => void;
  retryEndlessRound: () => void;
  restart: () => void;
  pause: () => void;
  resume: () => void;
  quit: () => void;
  tick: (dt: number) => void;
  grab: (nodeId: number) => void;
  drag: (p: Point) => void;
  release: () => void;
  undo: () => void;
  requestHint: () => 'ok' | 'none' | 'solved';
}

const freshEndless = (): EndlessRunState => ({
  round: 1,
  score: 0,
  streak: 0,
  bestStreak: 0,
  lives: GameConfig.endlessLives,
  isNewHighScore: false,
  over: false,
});

function fx(sound: SoundName | null, haptic: HapticKind | null): void {
  const { sound: soundOn, vibration } = useSettingsStore.getState();
  if (sound) audioService.play(sound, soundOn);
  if (haptic) audioService.haptic(haptic, vibration);
}

let hintTimer: ReturnType<typeof setTimeout> | null = null;
let unsavedPlaytime = 0;

function flushPlaytime(): void {
  if (unsavedPlaytime > 0) {
    useProgressStore.getState().addPlaytime(unsavedPlaytime);
    unsavedPlaytime = 0;
  }
}

export const useGameStore = create<GameState>((set, get) => {
  const clearHint = () => {
    if (hintTimer) clearTimeout(hintTimer);
    hintTimer = null;
    if (get().activeHint) set({ activeHint: null });
  };

  const load = (
    mode: GameMode,
    config: PuzzleConfig,
    seed: number,
    extra: Partial<GameState>,
    hints: number,
    par?: { parTime: number; parMoves: number },
  ) => {
    clearHint();
    const puzzle = generatePuzzle(config, seed);
    const p = par ?? getPar(config);
    set({
      mode,
      config,
      seed,
      parTime: p.parTime,
      parMoves: p.parMoves,
      session: createSession(puzzle, hints),
      status: 'playing',
      elapsed: 0,
      timeLimit: 0,
      activeHint: null,
      summary: null,
      battle: null,
      puzzleId: get().puzzleId + 1,
      ...extra,
    });
  };

  const loadEndlessRound = () => {
    const { round } = get().endless;
    const config = getEndlessConfig(round);
    load(
      'endless',
      config,
      newSeed(),
      { timeLimit: getEndlessTimeLimit(config), level: round },
      GameConfig.hintsPerEndlessRound,
    );
  };

  /** Records a battle result once and returns the battle with its outcome. */
  const finishBattle = (
    battle: BattleState | null,
    level: number,
    yourTime: number | null,
  ): BattleState | null => {
    if (!battle || battle.result) return battle;
    const won = didWin(yourTime, battle.rivalTime);
    const { delta, trophies } = useProgressStore.getState().recordBattle({
      at: Date.now(),
      level,
      rival: battle.rivalName,
      rivalTime: battle.rivalTime,
      yourTime,
      won,
    });
    // The server re-decides the result and owns the trophies; it overwrites the local count.
    void submitBattle({
      level,
      rival: battle.rivalName,
      rivalTime: battle.rivalTime,
      yourTime,
    });
    return { ...battle, result: { won, delta, trophies } };
  };

  /** Handles the moment the puzzle becomes solved. */
  const onSolved = () => {
    const s = get();
    const session = s.session;
    if (!session || !s.config || !session.solved) return;
    flushPlaytime();
    const progress = useProgressStore.getState();
    const input = {
      timeSeconds: s.elapsed,
      parTimeSeconds: s.parTime,
      moves: session.moves,
      parMoves: s.parMoves,
      hintsUsed: session.hintsUsed,
      difficulty: s.config.difficulty,
      nodeCount: s.config.nodeCount,
    };
    progress.recordSolve(session.moves, session.hintsUsed);

    let summary: RoundSummary;
    if (s.mode === 'endless') {
      const streak = s.endless.streak + 1;
      const r = calculateEndlessRoundScore(input, streak);
      progress.addCoins(Math.ceil(r.coins / 2));
      progress.recordEndlessRound(s.endless.round, streak);
      summary = {
        score: r.score,
        stars: r.stars,
        coins: Math.ceil(r.coins / 2),
        timeSeconds: s.elapsed,
        moves: session.moves,
        hintsUsed: session.hintsUsed,
        isNewBest: false,
        streakBonus: r.streakBonus,
        xp: 0,
        gems: 0,
        newPlayerLevel: null,
      };
      set({
        endless: {
          ...s.endless,
          score: s.endless.score + r.score,
          streak,
          bestStreak: Math.max(s.endless.bestStreak, streak),
        },
      });
    } else if (s.mode === 'daily') {
      const r = calculateScore(input);
      const first = progress.completeDaily(r.coins + GameConfig.dailyBonusCoins);
      analyticsService.track('daily_complete', { score: r.score });
      summary = {
        score: r.score,
        stars: r.stars,
        coins: first ? r.coins + GameConfig.dailyBonusCoins : 0,
        timeSeconds: s.elapsed,
        moves: session.moves,
        hintsUsed: session.hintsUsed,
        isNewBest: first,
        streakBonus: 0,
        xp: 0,
        gems: 0,
        newPlayerLevel: null,
      };
    } else {
      const r = calculateScore(input);
      const { isNewBest, coins: paid } = progress.completeLevel(
        s.level,
        { stars: r.stars, score: r.score, moves: session.moves, timeSeconds: s.elapsed },
        r.coins,
      );
      analyticsService.track('level_complete', { level: s.level, stars: r.stars });
      summary = {
        score: r.score,
        stars: r.stars,
        coins: paid,
        timeSeconds: s.elapsed,
        moves: session.moves,
        hintsUsed: session.hintsUsed,
        isNewBest,
        streakBonus: 0,
        xp: 0,
        gems: 0,
        newPlayerLevel: null,
      };
    }
    const reward = progress.awardSolve({
      mode: s.mode ?? 'level',
      difficulty: s.config.difficulty,
      stars: summary.stars,
      hintsUsed: session.hintsUsed,
      coinsEarned: summary.coins,
    });
    summary = {
      ...summary,
      xp: reward.xp,
      gems: reward.gems,
      newPlayerLevel: reward.levelAfter > reward.levelBefore ? reward.levelAfter : null,
    };
    clearHint();
    set({ status: 'won', summary, battle: finishBattle(s.battle, s.level, s.elapsed) });
    fx('victory', 'success');
  };

  /** Level / daily run: the countdown reached zero before the puzzle was solved. */
  const onRunOutOfTime = () => {
    flushPlaytime();
    clearHint();
    set({
      status: 'lost',
      elapsed: get().timeLimit,
      battle: finishBattle(get().battle, get().level, null),
    });
    fx('fail', 'warning');
  };

  const onTimeout = () => {
    const s = get();
    flushPlaytime();
    const lives = s.endless.lives - 1;
    const over = lives <= 0;
    let isNewHighScore = false;
    if (over) {
      isNewHighScore = useProgressStore
        .getState()
        .finishEndlessRun(s.endless.score, s.endless.round, s.endless.bestStreak).isNewHighScore;
      analyticsService.track('endless_game_over', {
        round: s.endless.round,
        score: s.endless.score,
      });
    }
    clearHint();
    set({
      status: 'lost',
      endless: { ...s.endless, lives, streak: 0, over, isNewHighScore },
    });
    fx('fail', 'warning');
  };

  return {
    mode: null,
    level: 1,
    config: null,
    parTime: 0,
    parMoves: 0,
    seed: 0,
    session: null,
    status: 'idle',
    elapsed: 0,
    timeLimit: 0,
    activeHint: null,
    summary: null,
    endless: freshEndless(),
    battle: null,
    puzzleId: 0,

    startLevel: (levelNumber) => {
      const level = Math.min(TOTAL_LEVELS, Math.max(1, Math.floor(levelNumber)));
      const def = getLevelDefinition(level);
      analyticsService.track('level_start', { level });
      load(
        'level',
        def.config,
        def.seed,
        { level, timeLimit: getBand(def.difficulty).timeLimit },
        def.hints,
        {
          parTime: def.parTime,
          parMoves: def.parMoves,
        },
      );
    },

    startEndless: () => {
      analyticsService.track('endless_start');
      set({ endless: freshEndless() });
      loadEndlessRound();
    },

    startBattle: (levelNumber) => {
      get().startLevel(levelNumber);
      const s = get();
      if (!s.config) return;
      const rival = rivalFor(
        useProgressStore.getState().trophies,
        s.parTime,
        s.timeLimit,
        `battle-${s.level}-${Date.now()}`,
      );
      set({ battle: { rivalName: rival.name, rivalTime: rival.time, result: null } });
    },

    startDaily: () => {
      analyticsService.track('daily_start');
      const config = getDailyConfig();
      load(
        'daily',
        config,
        hashString(`untangle-daily-${dateKey()}`),
        { level: 0, timeLimit: getBand(config.difficulty).timeLimit },
        3,
      );
    },

    nextEndlessRound: () => {
      set({ endless: { ...get().endless, round: get().endless.round + 1 } });
      loadEndlessRound();
    },

    retryEndlessRound: () => {
      const s = get();
      if (s.endless.over) {
        set({ endless: freshEndless() });
      }
      loadEndlessRound();
    },

    restart: () => {
      const s = get();
      if (!s.session) return;
      clearHint();
      const hints =
        s.mode === 'endless' ? GameConfig.hintsPerEndlessRound : GameConfig.hintsPerLevel;
      set({
        session: restartSession(s.session, hints),
        status: 'playing',
        elapsed: 0,
        summary: null,
        battle: null,
        puzzleId: s.puzzleId + 1,
      });
    },

    pause: () => {
      if (get().status === 'playing') {
        flushPlaytime();
        set({ status: 'paused' });
      }
    },

    resume: () => {
      if (get().status === 'paused') set({ status: 'playing' });
    },

    quit: () => {
      const s = get();
      flushPlaytime();
      if (s.mode === 'endless' && !s.endless.over && s.endless.score > 0) {
        useProgressStore
          .getState()
          .finishEndlessRun(s.endless.score, s.endless.round, s.endless.bestStreak);
      }
      clearHint();
      set({ status: 'idle', session: null, summary: null, battle: null });
    },

    tick: (dt) => {
      const s = get();
      if (s.status !== 'playing') return;
      const elapsed = s.elapsed + dt;
      set({ elapsed });
      unsavedPlaytime += dt;
      if (unsavedPlaytime >= 15) flushPlaytime();
      if (s.timeLimit > 0 && elapsed >= s.timeLimit) {
        if (s.mode === 'endless') onTimeout();
        else onRunOutOfTime();
      }
    },

    grab: (nodeId) => {
      const s = get();
      if (s.status !== 'playing' || !s.session) return;
      set({ session: beginDrag(s.session, nodeId) });
      fx(null, 'select');
    },

    drag: (p) => {
      const s = get();
      if (s.status !== 'playing' || !s.session) return;
      const next = dragTo(s.session, p);
      if (next !== s.session) set({ session: next });
    },

    release: () => {
      const s = get();
      if (!s.session || s.session.draggingId === null) return;
      const prevMoves = s.session.moves;
      const next = endDrag(s.session);
      set({ session: next });
      if (next.moves !== prevMoves) {
        fx('move', 'light');
        if (get().activeHint) clearHint();
      }
      if (next.solved) onSolved();
    },

    undo: () => {
      const s = get();
      if (s.status !== 'playing' || !s.session) return;
      const next = undo(s.session);
      if (next !== s.session) {
        set({ session: next });
        clearHint();
        fx('click', 'light');
      }
    },

    requestHint: () => {
      const s = get();
      if (s.status !== 'playing' || !s.session) return 'none';
      let session = s.session;
      if (session.intersections === 0) return 'solved';
      if (session.hintsLeft <= 0) {
        // Buy an extra hint with coins.
        if (!useProgressStore.getState().spendCoins(GameConfig.hintCost)) return 'none';
        session = grantHints(session, 1);
      }
      if (!canUseHint(session)) return 'none';
      const hint = computeHint(session);
      if (!hint) return 'none';
      session = spendHint(session);
      if (hintTimer) clearTimeout(hintTimer);
      hintTimer = setTimeout(() => {
        hintTimer = null;
        set({ activeHint: null });
      }, 5000);
      set({ session, activeHint: hint });
      analyticsService.track('hint_used');
      fx('hint', 'medium');
      return 'ok';
    },
  };
});
