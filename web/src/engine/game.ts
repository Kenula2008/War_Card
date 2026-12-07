/**
 * The War game engine (port of war_card/game.py).
 *
 * It only plays the game and records what happened; it knows nothing about
 * the screen. A round can be played in one call (`playRound`) or step by step
 * (`beginRound` then `play` for each flip), so the interface can wait for the
 * player's choice during a war. Both paths run the same rules.
 */

import { type Card, createDeck } from './cards';
import type { PythonRandom } from './random';

export const WAR_FACE_DOWN = 3;
export const MAX_ROUNDS = 10_000;

export type Player = 'human' | 'computer';
/** Always in this order: the Python engine asks the human first, then the computer. */
export const PLAYERS: readonly Player[] = ['human', 'computer'];

export function opponent(player: Player): Player {
  return player === 'human' ? 'computer' : 'human';
}

export type Mode = 'classic' | 'tactics';
export const HAND_SIZE: Record<Mode, number> = { classic: 1, tactics: 3 };

export type Length = 'quick' | 'standard' | 'full';
export const LENGTH_ROUNDS: Record<Length, number> = {
  quick: 50,
  standard: 200,
  full: MAX_ROUNDS,
};

/** The two cards played against each other at one moment in a round. */
export interface Flip {
  readonly human: Card;
  readonly computer: Card;
}

export function flipWinner(flip: Flip): Player | null {
  if (flip.human.value > flip.computer.value) return 'human';
  if (flip.computer.value > flip.human.value) return 'computer';
  return null;
}

/** Everything that happened in one round. */
export interface Round {
  readonly number: number;
  /** The opening flip, followed by one more for each war. */
  readonly flips: readonly Flip[];
  readonly winner: Player;
  readonly cardsWon: number;
  readonly humanCards: number;
  readonly computerCards: number;
  /** Set when a player ran out of cards in the middle of a war. */
  readonly forfeitedBy: Player | null;
}

/** How many wars a round needed (0 if the first flip had a winner). */
export function roundWars(round: Round): number {
  return round.flips.filter((flip) => flipWinner(flip) === null).length;
}

/** The full record of one game. */
export interface GameResult {
  readonly rounds: readonly Round[];
  readonly humanCards: number;
  readonly computerCards: number;
  readonly hitRoundLimit: boolean;
}

export function gameWinner(result: GameResult): Player | null {
  if (result.humanCards > result.computerCards) return 'human';
  if (result.computerCards > result.humanCards) return 'computer';
  return null;
}

export function warCount(result: GameResult): number {
  return result.rounds.reduce((total, round) => total + roundWars(round), 0);
}

/** The round that won the most cards (the first one, if several tie). */
export function biggestRound(result: GameResult): Round | null {
  let biggest: Round | null = null;
  for (const round of result.rounds) {
    if (biggest === null || round.cardsWon > biggest.cardsWon) biggest = round;
  }
  return biggest;
}

/** All the cards one player owns: a hand to play from and a face-down deck. */
export class Holdings {
  hand: Card[];
  deck: Card[];

  constructor(deck: Card[] = [], hand: Card[] = []) {
    this.deck = deck;
    this.hand = hand;
  }

  get size(): number {
    return this.hand.length + this.deck.length;
  }

  cards(): Card[] {
    return [...this.hand, ...this.deck];
  }

  /** Draw from the top of the deck until the hand is full (or the deck is empty). */
  refill(handSize: number): void {
    while (this.hand.length < handSize && this.deck.length > 0) {
      this.hand.push(this.deck.shift()!);
    }
  }

  /** Take cards for a war: from the deck first, then from the hand if needed. */
  takeFaceDown(count: number): Card[] {
    const taken: Card[] = [];
    while (taken.length < count && this.deck.length > 0) taken.push(this.deck.shift()!);
    while (taken.length < count && this.hand.length > 0) taken.push(this.hand.pop()!);
    return taken;
  }

  takeAll(): Card[] {
    const taken = this.cards();
    this.hand = [];
    this.deck = [];
    return taken;
  }
}

export type HoldingsByPlayer = Record<Player, Holdings>;

/** What a player knows when choosing which card to play. */
export interface ChoiceRequest {
  readonly player: Player;
  readonly hand: readonly Card[];
  /** Flips already made this round. Not empty means this choice is for a war. */
  readonly table: readonly Flip[];
  /**
   * Every card the opponent holds. All 54 cards always belong to one of the
   * two players, so this can be worked out by remembering what was played; it
   * doesn't reveal which cards are in the opponent's hand.
   */
  readonly opponentCards: readonly Card[];
  readonly isWar: boolean;
}

/** Picks a card to play: returns an index into `request.hand`. */
export type Chooser = (request: ChoiceRequest) => number;

/** The Classic-mode choice: always play the top card. */
export const playFirstCard: Chooser = () => 0;

/** Shuffle a new deck, split it evenly and draw each player's starting hand. */
export function deal(rng: PythonRandom, handSize = 1): HoldingsByPlayer {
  const deck = createDeck();
  rng.shuffle(deck);
  const half = deck.length / 2;
  const holdings: HoldingsByPlayer = {
    human: new Holdings(deck.slice(0, half)),
    computer: new Holdings(deck.slice(half)),
  };
  for (const player of PLAYERS) holdings[player].refill(handSize);
  return holdings;
}

export class GameOverError extends Error {
  constructor() {
    super('The game is already over');
    this.name = 'GameOverError';
  }
}

export interface GameOptions {
  rng: PythonRandom;
  mode?: Mode;
  maxRounds?: number;
  choosers?: Partial<Record<Player, Chooser>>;
  holdings?: HoldingsByPlayer;
}

/** A game in progress. Play rounds until `isOver` is true. */
export class Game {
  readonly rng: PythonRandom;
  readonly mode: Mode;
  readonly maxRounds: number;
  readonly choosers: Record<Player, Chooser>;
  readonly holdings: HoldingsByPlayer;
  readonly rounds: Round[] = [];
  private current: RoundInProgress | null = null;

  constructor({ rng, mode = 'classic', maxRounds = MAX_ROUNDS, choosers, holdings }: GameOptions) {
    this.rng = rng;
    this.mode = mode;
    this.maxRounds = maxRounds;
    this.choosers = {
      human: choosers?.human ?? playFirstCard,
      computer: choosers?.computer ?? playFirstCard,
    };
    this.holdings = holdings ?? deal(rng, HAND_SIZE[mode]);
  }

  get handSize(): number {
    return HAND_SIZE[this.mode];
  }

  cardsHeld(player: Player): number {
    return this.holdings[player].size;
  }

  hand(player: Player): readonly Card[] {
    return [...this.holdings[player].hand];
  }

  get isOver(): boolean {
    const outOfCards = PLAYERS.some((player) => this.holdings[player].size === 0);
    return outOfCards || this.rounds.length >= this.maxRounds;
  }

  result(): GameResult {
    const humanCards = this.cardsHeld('human');
    const computerCards = this.cardsHeld('computer');
    return {
      rounds: [...this.rounds],
      humanCards,
      computerCards,
      hitRoundLimit: humanCards > 0 && computerCards > 0,
    };
  }

  /** Start a round that is played one flip at a time with `RoundInProgress.play`. */
  beginRound(): RoundInProgress {
    if (this.isOver) throw new GameOverError();
    if (this.current && !this.current.done) throw new Error('A round is already in progress');
    this.current = new RoundInProgress(this);
    return this.current;
  }

  /** Play one whole round (including any wars), asking each player's chooser. */
  playRound(): Round {
    const round = this.beginRound();
    while (!round.done) {
      // Ask in the same order as Python: the human first, then the computer.
      const human = this.choosers.human(round.request('human'));
      const computer = this.choosers.computer(round.request('computer'));
      round.play({ human, computer });
    }
    return round.result!;
  }

  playToEnd(): GameResult {
    while (!this.isOver) this.playRound();
    return this.result();
  }

  /** Called by RoundInProgress when a round is decided. */
  recordRound(round: Round): void {
    this.rounds.push(round);
  }
}

/** A round being played flip by flip, so the screen can show each step. */
export class RoundInProgress {
  private readonly game: Game;
  private readonly pot: Card[] = [];
  readonly flips: Flip[] = [];
  /** The finished round, once a flip has a winner (or a player forfeits). */
  result: Round | null = null;

  constructor(game: Game) {
    this.game = game;
  }

  get done(): boolean {
    return this.result !== null;
  }

  get isWar(): boolean {
    return this.flips.length > 0;
  }

  /** What `player` knows right now, to choose their next card. */
  request(player: Player): ChoiceRequest {
    const holdings = this.game.holdings;
    return {
      player,
      hand: [...holdings[player].hand],
      table: [...this.flips],
      opponentCards: holdings[opponent(player)].cards(),
      isWar: this.isWar,
    };
  }

  /** Both players reveal the cards they chose (indexes into their hands). */
  play(choices: Record<Player, number>): Flip {
    if (this.done) throw new Error('This round is already over');
    const holdings = this.game.holdings;
    for (const player of PLAYERS) {
      const size = holdings[player].hand.length;
      const index = choices[player];
      if (!Number.isInteger(index) || index < 0 || index >= size) {
        throw new RangeError(`${player} chose card ${index}, but holds ${size}`);
      }
    }

    const flip: Flip = {
      human: holdings.human.hand.splice(choices.human, 1)[0],
      computer: holdings.computer.hand.splice(choices.computer, 1)[0],
    };
    this.flips.push(flip);
    this.pot.push(flip.human, flip.computer);

    const winner = flipWinner(flip);
    if (winner !== null) {
      this.finish(winner, null);
      return flip;
    }

    // A tie: war. Each player needs 3 face-down cards plus 1 to play.
    const short = PLAYERS.find((player) => holdings[player].size < WAR_FACE_DOWN + 1);
    if (short !== undefined) {
      this.pot.push(...holdings[short].takeAll());
      this.finish(opponent(short), short);
      return flip;
    }
    for (const player of PLAYERS) {
      this.pot.push(...holdings[player].takeFaceDown(WAR_FACE_DOWN));
      holdings[player].refill(this.game.handSize);
    }
    return flip;
  }

  private finish(winner: Player, forfeitedBy: Player | null): void {
    const game = this.game;
    game.rng.shuffle(this.pot);
    game.holdings[winner].deck.push(...this.pot);
    for (const player of PLAYERS) game.holdings[player].refill(game.handSize);

    this.result = {
      number: game.rounds.length + 1,
      flips: [...this.flips],
      winner,
      cardsWon: this.pot.length,
      humanCards: game.cardsHeld('human'),
      computerCards: game.cardsHeld('computer'),
      forfeitedBy,
    };
    game.recordRound(this.result);
  }
}

/** Deal a new deck and play one full game without stopping. */
export function playGame(
  rng: PythonRandom,
  maxRounds = MAX_ROUNDS,
  mode: Mode = 'classic',
  choosers?: Partial<Record<Player, Chooser>>,
): GameResult {
  return new Game({ rng, mode, maxRounds, choosers }).playToEnd();
}
