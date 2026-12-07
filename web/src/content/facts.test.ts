// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

import { PARITY_ROUNDS } from './facts';

it('quotes the real number of rounds in the parity fixture', () => {
  const fixture = JSON.parse(readFileSync('../shared/engine-parity.json', 'utf-8')) as {
    matches: { games: { rounds: string[] }[] }[];
  };
  const rounds = fixture.matches.flatMap((m) => m.games).reduce((n, g) => n + g.rounds.length, 0);
  expect(rounds).toBe(PARITY_ROUNDS);
});
