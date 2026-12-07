/** Match settings and playing a whole match automatically (port of war_card/match.py). */

import {
  type Chooser,
  type GameResult,
  gameWinner,
  LENGTH_ROUNDS,
  type Length,
  type Mode,
  playFirstCard,
  playGame,
} from './game';
import { PythonRandom } from './random';
import { computerStrategy, type Difficulty, smartStrategy } from './strategies';

export const MIN_GAMES = 1;
export const MAX_GAMES = 5;
/** Seeds are picked from 0 to 999,999, like the terminal version. */
export const SEED_LIMIT = 1_000_000;

export interface MatchSettings {
  readonly mode: Mode;
  readonly length: Length;
  readonly difficulty: Difficulty;
  readonly games: number;
}

export const DEFAULT_SETTINGS: MatchSettings = {
  mode: 'classic',
  length: 'full',
  difficulty: 'hard',
  games: 1,
};

export const MODE_LABEL: Record<Mode, string> = { classic: 'Classic', tactics: 'Tactics' };
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'Easy', hard: 'Hard' };

export function lengthLabel(length: Length): string {
  if (length === 'full') return 'Full (until one player has every card)';
  const name = length[0].toUpperCase() + length.slice(1);
  return `${name} (${LENGTH_ROUNDS[length]} rounds)`;
}

/** e.g. "Tactics · Quick (50 rounds) · Easy computer", the same text as Python. */
export function describeSettings(settings: MatchSettings): string {
  const parts = [MODE_LABEL[settings.mode], lengthLabel(settings.length)];
  if (settings.mode === 'tactics') parts.push(`${DIFFICULTY_LABEL[settings.difficulty]} computer`);
  return parts.join(' · ');
}

export function validateSettings(settings: MatchSettings): void {
  const { games } = settings;
  if (!Number.isInteger(games) || games < MIN_GAMES || games > MAX_GAMES) {
    throw new RangeError(`games must be ${MIN_GAMES}-${MAX_GAMES}, not ${games}`);
  }
}

export function computerChooser(settings: MatchSettings, rng: PythonRandom): Chooser {
  return settings.mode === 'classic' ? playFirstCard : computerStrategy(settings.difficulty, rng);
}

/**
 * Play a whole match with the computer on both sides. In Tactics the Human
 * side plays the Hard strategy. One random generator is shared by every game,
 * exactly like the Python version, so the same seed gives the same match.
 */
export function simulateMatch(settings: MatchSettings, seed: number): GameResult[] {
  validateSettings(settings);
  const rng = new PythonRandom(seed);
  const choosers = {
    human: settings.mode === 'classic' ? playFirstCard : smartStrategy,
    computer: computerChooser(settings, rng),
  };
  return Array.from({ length: settings.games }, () =>
    playGame(rng, LENGTH_ROUNDS[settings.length], settings.mode, choosers),
  );
}

/** Games won by each side: [human, computer]. */
export function matchScore(results: readonly GameResult[]): [number, number] {
  let human = 0;
  let computer = 0;
  for (const result of results) {
    const winner = gameWinner(result);
    if (winner === 'human') human++;
    else if (winner === 'computer') computer++;
  }
  return [human, computer];
}

/**
 * The terminal command that plays exactly this Classic match, or null for
 * Tactics (where the result also depends on the player's choices).
 */
export function terminalCommand(settings: MatchSettings, seed: number): string | null {
  if (settings.mode !== 'classic') return null;
  const length = settings.length === 'full' ? '' : ` --length ${settings.length}`;
  return `war-card --auto ${settings.games} --seed ${seed}${length}`;
}

export function randomSeed(): number {
  return Math.floor(Math.random() * SEED_LIMIT);
}
