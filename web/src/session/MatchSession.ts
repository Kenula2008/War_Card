/**
 * Runs one match for the interface, one flip at a time.
 *
 * The engine objects are mutable, so React never sees them directly: after
 * every change the session publishes a new immutable snapshot, which React
 * reads with useSyncExternalStore. The session also records the player's
 * card choices, which (with the seed) are enough to replay the match later.
 */

import type { Card } from '../engine/cards';
import {
  type Chooser,
  type Flip,
  Game,
  type GameResult,
  LENGTH_ROUNDS,
  playFirstCard,
  type Player,
  type Round,
  type RoundInProgress,
} from '../engine/game';
import { computerChooser, type MatchSettings, matchScore, validateSettings } from '../engine/match';
import { PythonRandom } from '../engine/random';

export type SessionPhase = 'playing' | 'game-over' | 'match-over';

export interface SessionSnapshot {
  readonly settings: MatchSettings;
  readonly seed: number;
  readonly phase: SessionPhase;
  /** 1-based number of the game being played (or just finished). */
  readonly gameNumber: number;
  readonly results: readonly GameResult[];
  readonly score: readonly [number, number];
  readonly hand: readonly Card[];
  readonly computerHandSize: number;
  readonly humanCards: number;
  readonly computerCards: number;
  readonly humanDeck: number;
  readonly computerDeck: number;
  readonly roundsPlayed: number;
  readonly maxRounds: number;
  /** The flips of the current round, or of the round just finished. */
  readonly table: readonly Flip[];
  /** The round the last flip finished, if it finished one. */
  readonly lastRound: Round | null;
  /** Who won the most recent finished round of this game (where its cards went). */
  readonly previousWinner: Player | null;
  /** The cards on the table tied and the war continues with the next flip. */
  readonly warPending: boolean;
  /** Goes up by one on every change, so the screen can animate each step. */
  readonly step: number;
}

export class MatchSession {
  readonly settings: MatchSettings;
  readonly seed: number;
  readonly startedAt: Date;
  private readonly rng: PythonRandom;
  private readonly computer: Chooser;
  private readonly results: GameResult[] = [];
  /** Every card the player picked in Tactics, in order (Classic always plays the top card). */
  private readonly choices: number[] = [];
  private game: Game;
  private round: RoundInProgress | null = null;
  private lastRound: Round | null = null;
  private phase: SessionPhase = 'playing';
  private step = 0;
  private snapshot: SessionSnapshot;
  private readonly listeners = new Set<() => void>();

  constructor(settings: MatchSettings, seed: number, startedAt = new Date()) {
    validateSettings(settings);
    this.settings = settings;
    this.seed = seed;
    this.startedAt = startedAt;
    // The same order as the Python version: one generator, the computer's
    // chooser made from it, then each game deals from it.
    this.rng = new PythonRandom(seed);
    this.computer = computerChooser(settings, this.rng);
    this.game = this.newGame();
    this.snapshot = this.makeSnapshot();
  }

  // --- For React's useSyncExternalStore --------------------------------

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): SessionSnapshot => this.snapshot;

  // --- Playing ---------------------------------------------------------

  /** The human plays card `handIndex` (always 0 in Classic). Returns the flip. */
  play(handIndex = 0): Flip {
    const flip = this.flip(handIndex);
    this.publish();
    return flip;
  }

  /** Finish the current round, with the player always playing their first card. */
  finishRound(): void {
    if (this.phase !== 'playing') return;
    do this.flip(0);
    while (this.round && !this.round.done);
    this.publish();
  }

  /** Play the rest of this game instantly (Classic's "skip to the end"). */
  finishGame(): void {
    if (this.settings.mode !== 'classic') throw new Error('Only Classic games can be skipped');
    while (this.phase === 'playing') this.flip(0);
    this.publish();
  }

  /** Deal the next game of the match. */
  nextGame(): void {
    if (this.phase !== 'game-over') throw new Error('The current game is not over');
    this.game = this.newGame();
    this.round = null;
    this.lastRound = null;
    this.phase = 'playing';
    this.publish();
  }

  /** The player's Tactics choices so far, e.g. "0210", for saving and replaying. */
  get choiceLog(): string {
    return this.choices.join('');
  }

  get finishedResults(): readonly GameResult[] {
    return this.results;
  }

  // --- Internals -------------------------------------------------------

  private newGame(): Game {
    return new Game({
      rng: this.rng,
      mode: this.settings.mode,
      maxRounds: LENGTH_ROUNDS[this.settings.length],
      choosers: { human: playFirstCard, computer: this.computer },
    });
  }

  private flip(handIndex: number): Flip {
    if (this.phase !== 'playing') throw new Error('The game is over');
    if (!this.round || this.round.done) {
      this.round = this.game.beginRound();
      this.lastRound = null;
    }
    const round = this.round;
    const humanHand = round.request('human').hand.length;
    if (!Number.isInteger(handIndex) || handIndex < 0 || handIndex >= humanHand) {
      throw new RangeError(`Card ${handIndex} is not in your hand of ${humanHand}`);
    }
    const computerIndex = this.computer(round.request('computer'));
    if (this.settings.mode === 'tactics') this.choices.push(handIndex);
    const flip = round.play({ human: handIndex, computer: computerIndex });
    if (round.done) {
      this.lastRound = round.result;
      if (this.game.isOver) {
        this.results.push(this.game.result());
        this.phase = this.results.length >= this.settings.games ? 'match-over' : 'game-over';
      }
    }
    return flip;
  }

  private publish(): void {
    this.step++;
    this.snapshot = this.makeSnapshot();
    for (const listener of this.listeners) listener();
  }

  private makeSnapshot(): SessionSnapshot {
    const game = this.game;
    return {
      settings: this.settings,
      seed: this.seed,
      phase: this.phase,
      gameNumber: this.results.length + (this.phase === 'playing' ? 1 : 0),
      results: [...this.results],
      score: matchScore(this.results),
      hand: game.hand('human'),
      computerHandSize: game.holdings.computer.hand.length,
      humanCards: game.cardsHeld('human'),
      computerCards: game.cardsHeld('computer'),
      humanDeck: game.holdings.human.deck.length,
      computerDeck: game.holdings.computer.deck.length,
      roundsPlayed: game.rounds.length,
      maxRounds: game.maxRounds,
      table: this.round ? [...this.round.flips] : [],
      lastRound: this.lastRound,
      previousWinner: game.rounds.at(-1)?.winner ?? null,
      warPending: this.round !== null && !this.round.done,
      step: this.step,
    };
  }
}

/**
 * Rebuild a whole match from its seed, settings and the player's choices.
 * The engine is deterministic, so this reproduces every round exactly.
 */
export function replayMatch(
  settings: MatchSettings,
  seed: number,
  choiceLog: string,
): GameResult[] {
  const rng = new PythonRandom(seed);
  const computer = computerChooser(settings, rng);
  const choices = [...choiceLog].map(Number);
  let next = 0;
  const human: Chooser = (request) => {
    if (settings.mode === 'classic') return 0;
    if (next >= choices.length) throw new Error('The saved choices ended before the match did');
    const index = choices[next++];
    if (index >= request.hand.length) throw new Error('A saved choice does not fit the hand');
    return index;
  };
  const results: GameResult[] = [];
  for (let i = 0; i < settings.games; i++) {
    const game = new Game({
      rng,
      mode: settings.mode,
      maxRounds: LENGTH_ROUNDS[settings.length],
      choosers: { human, computer },
    });
    results.push(game.playToEnd());
  }
  return results;
}
