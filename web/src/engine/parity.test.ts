// @vitest-environment node
/**
 * The TypeScript engine must play exactly the same games as the Python one.
 * shared/engine-parity.json is written by scripts/make_parity_cases.py from
 * the real Python engine.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { cardLabel } from './cards';
import { type GameResult, type Length, type Mode, type Round, warCount } from './game';
import { simulateMatch } from './match';
import { PythonRandom } from './random';
import type { Difficulty } from './strategies';

interface Fixture {
  randbelow_limits: number[];
  random: { seed: number; bits32: number[]; randbelow: number[]; shuffle54: number[] }[];
  matches: {
    seed: number;
    mode: Mode;
    length: Length;
    difficulty: Difficulty;
    games: {
      rounds: string[];
      human_cards: number;
      computer_cards: number;
      hit_round_limit: boolean;
      war_count: number;
    }[];
  }[];
}

const fixture: Fixture = JSON.parse(
  readFileSync(new URL('../../../shared/engine-parity.json', import.meta.url), 'utf-8'),
);

/** The same compact line as describe_round() in the Python script. */
function describeRound(round: Round): string {
  const flips = round.flips.map((f) => `${cardLabel(f.human)}/${cardLabel(f.computer)}`).join(',');
  const initial = (player: string) => player[0].toUpperCase();
  let line = `${round.number}|${flips}|${initial(round.winner)}|${round.cardsWon}|${round.humanCards}-${round.computerCards}`;
  if (round.forfeitedBy) line += `|forfeit:${initial(round.forfeitedBy)}`;
  return line;
}

function describeGame(result: GameResult) {
  return {
    rounds: result.rounds.map(describeRound),
    human_cards: result.humanCards,
    computer_cards: result.computerCards,
    hit_round_limit: result.hitRoundLimit,
    war_count: warCount(result),
  };
}

describe('random numbers match Python', () => {
  it.each(fixture.random)('seed $seed', ({ seed, bits32, randbelow, shuffle54 }) => {
    const rng = new PythonRandom(seed);
    expect(bits32.map(() => rng.getrandbits(32))).toEqual(bits32);
    expect(fixture.randbelow_limits.map((n) => rng.randrange(n))).toEqual(randbelow);
    const deck = Array.from({ length: 54 }, (_, i) => i);
    rng.shuffle(deck);
    expect(deck).toEqual(shuffle54);
  });
});

describe('whole matches match Python round by round', () => {
  it.each(fixture.matches)(
    '$mode / $length / $difficulty, seed $seed',
    ({ seed, mode, length, difficulty, games }) => {
      const results = simulateMatch({ mode, length, difficulty, games: games.length }, seed);
      expect(results.map(describeGame)).toEqual(games);
    },
  );

  it('includes the classic seed-7 games from the terminal version', () => {
    const results = simulateMatch(
      { mode: 'classic', length: 'full', difficulty: 'hard', games: 3 },
      7,
    );
    expect(results.map((r) => r.rounds.length)).toEqual([104, 279, 591]);
  });
});
