// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { type Card, cardLabel, cardName, createDeck } from './cards';
import {
  biggestRound,
  type Chooser,
  flipWinner,
  Game,
  GameOverError,
  gameWinner,
  Holdings,
  type HoldingsByPlayer,
  PLAYERS,
  playGame,
  warCount,
} from './game';
import {
  describeSettings,
  matchScore,
  simulateMatch,
  terminalCommand,
  validateSettings,
} from './match';
import { PythonRandom } from './random';
import { smartStrategy, winChance } from './strategies';

const RANKS: Record<number, string> = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A', 15: 'Joker' };
const card = (value: number, suit: Card['suit'] = '♠'): Card => ({
  rank: RANKS[value] ?? String(value),
  suit: value === 15 ? 'Red' : suit,
  value,
});

function makeGame(
  human: number[],
  computer: number[],
  options: {
    mode?: 'classic' | 'tactics';
    choosers?: Record<string, Chooser>;
    maxRounds?: number;
  } = {},
): Game {
  const handSize = options.mode === 'tactics' ? 3 : 1;
  const holdings: HoldingsByPlayer = {
    human: new Holdings(human.map((v) => card(v, '♠'))),
    computer: new Holdings(computer.map((v) => card(v, '♥'))),
  };
  for (const player of PLAYERS) holdings[player].refill(handSize);
  return new Game({ rng: new PythonRandom(1), holdings, ...options });
}

describe('cards', () => {
  it('builds a 54-card deck with two Jokers', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(54);
    expect(deck.filter((c) => c.rank === 'Joker')).toHaveLength(2);
    expect(new Set(deck.map(cardLabel)).size).toBe(54);
  });

  it('names cards for screen readers', () => {
    expect(cardName(card(12, '♥'))).toBe('Queen of Hearts');
    expect(cardName(card(10, '♣'))).toBe('10 of Clubs');
    expect(cardName(card(15))).toBe('Red Joker');
  });
});

describe('rounds', () => {
  it('gives both cards to the higher card', () => {
    const game = makeGame([10, 2], [5, 3]);
    const round = game.playRound();
    expect(round.winner).toBe('human');
    expect(round.cardsWon).toBe(2);
    expect([round.humanCards, round.computerCards]).toEqual([3, 1]);
  });

  it('plays a war: 3 face down, then the next card decides', () => {
    const game = makeGame([7, 2, 2, 2, 14], [7, 3, 3, 3, 9, 4]);
    const round = game.playRound();
    expect(round.flips.map(flipWinner)).toEqual([null, 'human']);
    expect(round.cardsWon).toBe(10);
    expect([round.humanCards, round.computerCards]).toEqual([10, 1]);
  });

  it('a player without 4 cards for a war loses all their cards', () => {
    const game = makeGame([7, 2, 2], [7, 3, 3, 3, 9]);
    const round = game.playRound();
    expect(round.forfeitedBy).toBe('human');
    expect(round.winner).toBe('computer');
    expect(game.isOver).toBe(true);
    expect(game.result().computerCards).toBe(8);
  });

  it('keeps all 54 cards in play every round', () => {
    const game = new Game({ rng: new PythonRandom(5), mode: 'tactics' });
    while (!game.isOver) {
      game.playRound();
      expect(game.cardsHeld('human') + game.cardsHeld('computer')).toBe(54);
    }
  });

  it('stops at the round limit and the player with more cards wins', () => {
    const result = playGame(new PythonRandom(1), 50);
    expect(result.rounds).toHaveLength(50);
    expect(result.hitRoundLimit).toBe(true);
    expect(gameWinner(result)).not.toBeNull();
  });

  it('refuses to play after the game is over', () => {
    const game = makeGame([5], [3]);
    game.playRound();
    expect(() => game.playRound()).toThrow(GameOverError);
  });
});

describe('step-by-step rounds', () => {
  it('play the same game as whole rounds', () => {
    const whole = new Game({ rng: new PythonRandom(42), mode: 'tactics' }).playToEnd();

    const game = new Game({ rng: new PythonRandom(42), mode: 'tactics' });
    while (!game.isOver) {
      const round = game.beginRound();
      while (!round.done) round.play({ human: 0, computer: 0 });
    }
    expect(game.result()).toEqual(whole);
  });

  it('let the player choose again during a war', () => {
    const game = makeGame([7, 14, 2, 2, 2, 2], [7, 13, 3, 3, 3, 9], { mode: 'tactics' });
    const round = game.beginRound();
    round.play({ human: 0, computer: 0 }); // 7 vs 7
    expect(round.done).toBe(false);
    expect(round.request('human').isWar).toBe(true);

    const hand = round.request('human').hand.map((c) => c.value);
    round.play({ human: hand.indexOf(14), computer: 0 });
    expect(round.done).toBe(true);
    expect(round.result?.winner).toBe('human');
  });

  it('only allows one round at a time', () => {
    const game = makeGame([7, 2, 2, 2, 9], [7, 3, 3, 3, 4]);
    game.beginRound().play({ human: 0, computer: 0 });
    expect(() => game.beginRound()).toThrow('already in progress');
  });

  it('rejects a card the player does not hold', () => {
    const round = makeGame([5, 6], [3, 4]).beginRound();
    expect(() => round.play({ human: 3, computer: 0 })).toThrow('human chose card 3, but holds 1');
  });
});

describe('results', () => {
  it('counts wars and finds the biggest round', () => {
    const game = makeGame([7, 2, 2, 2, 14, 5], [7, 3, 3, 3, 9, 4, 6, 8]);
    game.playRound();
    game.playRound();
    const result = game.result();
    expect(warCount(result)).toBe(1);
    expect(biggestRound(result)?.number).toBe(1);
  });
});

describe('the Hard computer', () => {
  const request = (hand: number[], opponent: number[], isWar = false) => ({
    player: 'computer' as const,
    hand: hand.map((v) => card(v)),
    table: [],
    opponentCards: opponent.map((v) => card(v)),
    isWar,
  });

  it('plays its weakest card that beats at least half of the opponent', () => {
    expect(smartStrategy(request([14, 9, 6], [2, 3, 8, 10]))).toBe(2);
  });

  it('throws away its weakest card when nothing is likely to win', () => {
    expect(smartStrategy(request([5, 3, 4], [10, 12, 14, 2]))).toBe(1);
  });

  it('plays its strongest card in a war', () => {
    expect(smartStrategy(request([5, 13, 4], [2], true))).toBe(1);
  });

  it('works out win chances', () => {
    expect(winChance(card(10), [card(2), card(12)])).toBe(0.5);
    expect(winChance(card(10), [])).toBe(1);
  });
});

describe('matches', () => {
  it('describes settings in the same words as the terminal version', () => {
    expect(
      describeSettings({ mode: 'tactics', length: 'quick', difficulty: 'easy', games: 1 }),
    ).toBe('Tactics · Quick (50 rounds) · Easy computer');
    expect(
      describeSettings({ mode: 'classic', length: 'full', difficulty: 'hard', games: 1 }),
    ).toBe('Classic · Full (until one player has every card)');
  });

  it('allows 1 to 5 games', () => {
    expect(() =>
      validateSettings({ mode: 'classic', length: 'quick', difficulty: 'hard', games: 6 }),
    ).toThrow('games must be 1-5, not 6');
  });

  it('gives the terminal command that replays a Classic match', () => {
    const classic = { mode: 'classic', length: 'quick', difficulty: 'hard', games: 2 } as const;
    expect(terminalCommand(classic, 42)).toBe('war-card --auto 2 --seed 42 --length quick');
    expect(terminalCommand({ ...classic, length: 'full' }, 7)).toBe('war-card --auto 2 --seed 7');
    expect(terminalCommand({ ...classic, mode: 'tactics' }, 7)).toBeNull();
  });

  it('scores a match', () => {
    const results = simulateMatch(
      { mode: 'classic', length: 'full', difficulty: 'hard', games: 3 },
      7,
    );
    expect(matchScore(results)).toEqual([1, 2]);
  });
});
