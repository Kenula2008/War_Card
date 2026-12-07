/**
 * Finished matches, saved in the browser.
 *
 * A record keeps a short summary of each game (for the stats page) plus the
 * seed, settings and the player's choices, which are enough to rebuild every
 * round for a full match report (see replayMatch).
 */

import {
  biggestRound,
  type GameResult,
  gameWinner,
  type Mode,
  type Player,
  warCount,
} from '../engine/game';
import type { MatchSettings } from '../engine/match';
import type { Difficulty } from '../engine/strategies';
import { isSettings } from './prefs';
import { isObject, readJson, removeKey, writeJson } from './storage';

export const HISTORY_LIMIT = 200;

export interface GameSummary {
  winner: Player | null;
  rounds: number;
  wars: number;
  biggestWin: number;
  humanCards: number;
  computerCards: number;
  hitRoundLimit: boolean;
}

export interface MatchRecord {
  id: string;
  /** ISO date and time the match started. */
  playedAt: string;
  seed: number;
  settings: MatchSettings;
  /** The player's Tactics choices, one digit per card played. */
  choices: string;
  games: GameSummary[];
}

export type Outcome = 'win' | 'loss' | 'draw';

export function summarizeGame(result: GameResult): GameSummary {
  return {
    winner: gameWinner(result),
    rounds: result.rounds.length,
    wars: warCount(result),
    biggestWin: biggestRound(result)?.cardsWon ?? 0,
    humanCards: result.humanCards,
    computerCards: result.computerCards,
    hitRoundLimit: result.hitRoundLimit,
  };
}

export function createRecord(
  settings: MatchSettings,
  seed: number,
  startedAt: Date,
  choices: string,
  results: readonly GameResult[],
): MatchRecord {
  return {
    id: `${startedAt.getTime().toString(36)}-${seed.toString(36)}`,
    playedAt: startedAt.toISOString(),
    seed,
    settings,
    choices,
    games: results.map(summarizeGame),
  };
}

export function recordScore(record: MatchRecord): [number, number] {
  let human = 0;
  let computer = 0;
  for (const game of record.games) {
    if (game.winner === 'human') human++;
    else if (game.winner === 'computer') computer++;
  }
  return [human, computer];
}

export function outcome(record: MatchRecord): Outcome {
  const [human, computer] = recordScore(record);
  if (human > computer) return 'win';
  if (computer > human) return 'loss';
  return 'draw';
}

const isGameSummary = (value: unknown): value is GameSummary =>
  isObject(value) &&
  (value.winner === null || value.winner === 'human' || value.winner === 'computer') &&
  ['rounds', 'wars', 'biggestWin', 'humanCards', 'computerCards'].every((key) =>
    Number.isInteger(value[key]),
  ) &&
  typeof value.hitRoundLimit === 'boolean';

export const isRecord = (value: unknown): value is MatchRecord =>
  isObject(value) &&
  typeof value.id === 'string' &&
  typeof value.playedAt === 'string' &&
  Number.isSafeInteger(value.seed) &&
  isSettings(value.settings) &&
  typeof value.choices === 'string' &&
  /^[0-2]*$/.test(value.choices) &&
  Array.isArray(value.games) &&
  value.games.length > 0 &&
  value.games.every(isGameSummary);

const isArray = (value: unknown): value is unknown[] => Array.isArray(value);

/** Saved matches, newest first. Damaged entries are skipped. */
export function loadHistory(): MatchRecord[] {
  return readJson('history', [], isArray).filter(isRecord);
}

/** Add a match to the front of the history, keeping at most HISTORY_LIMIT. */
export function saveRecord(record: MatchRecord): MatchRecord[] {
  const history = [record, ...loadHistory().filter((r) => r.id !== record.id)].slice(
    0,
    HISTORY_LIMIT,
  );
  writeJson('history', history);
  return history;
}

export function clearHistory(): void {
  removeKey('history');
}

// --- Stats --------------------------------------------------------------

export interface WinCount {
  played: number;
  won: number;
}

export interface Stats {
  matches: number;
  wins: number;
  losses: number;
  draws: number;
  /** Share of matches won, or null before any match. */
  winRate: number | null;
  gamesPlayed: number;
  gamesWon: number;
  rounds: number;
  wars: number;
  biggestWin: number;
  longestGame: number;
  currentStreak: number;
  bestStreak: number;
  byMode: Record<Mode, WinCount>;
  byDifficulty: Record<Difficulty, WinCount>;
}

/** Work out the stats from the history (newest first). */
export function computeStats(history: readonly MatchRecord[]): Stats {
  const stats: Stats = {
    matches: history.length,
    wins: 0,
    losses: 0,
    draws: 0,
    winRate: null,
    gamesPlayed: 0,
    gamesWon: 0,
    rounds: 0,
    wars: 0,
    biggestWin: 0,
    longestGame: 0,
    currentStreak: 0,
    bestStreak: 0,
    byMode: { classic: { played: 0, won: 0 }, tactics: { played: 0, won: 0 } },
    byDifficulty: { easy: { played: 0, won: 0 }, hard: { played: 0, won: 0 } },
  };

  for (const record of history) {
    const result = outcome(record);
    const won = result === 'win';
    stats[result === 'win' ? 'wins' : result === 'loss' ? 'losses' : 'draws']++;
    stats.byMode[record.settings.mode].played++;
    if (won) stats.byMode[record.settings.mode].won++;
    if (record.settings.mode === 'tactics') {
      stats.byDifficulty[record.settings.difficulty].played++;
      if (won) stats.byDifficulty[record.settings.difficulty].won++;
    }
    for (const game of record.games) {
      stats.gamesPlayed++;
      if (game.winner === 'human') stats.gamesWon++;
      stats.rounds += game.rounds;
      stats.wars += game.wars;
      stats.biggestWin = Math.max(stats.biggestWin, game.biggestWin);
      stats.longestGame = Math.max(stats.longestGame, game.rounds);
    }
  }
  if (stats.matches > 0) stats.winRate = stats.wins / stats.matches;

  // Streaks of match wins: the current one counts back from the newest match.
  let run = 0;
  for (const record of [...history].reverse()) {
    run = outcome(record) === 'win' ? run + 1 : 0;
    stats.bestStreak = Math.max(stats.bestStreak, run);
  }
  for (const record of history) {
    if (outcome(record) !== 'win') break;
    stats.currentStreak++;
  }
  return stats;
}
