/** How the computer chooses a card in Tactics mode (port of war_card/strategies.py). */

import type { Card } from './cards';
import type { ChoiceRequest, Chooser } from './game';
import type { PythonRandom } from './random';

export type Difficulty = 'easy' | 'hard';

/** The share of the opponent's cards that `card` would beat. */
export function winChance(card: Card, opponentCards: readonly Card[]): number {
  if (opponentCards.length === 0) return 1;
  const beaten = opponentCards.filter((other) => other.value < card.value).length;
  return beaten / opponentCards.length;
}

/** Easy: play a random card from the hand. */
export function randomStrategy(rng: PythonRandom): Chooser {
  return (request) => rng.randrange(request.hand.length);
}

/**
 * Hard: count cards to decide.
 * - In a war the pot is big, so play the strongest card.
 * - Otherwise play the weakest card that beats at least half of the
 *   opponent's cards, saving stronger cards for later.
 * - If no card is that strong, throw away the weakest card.
 */
export function smartStrategy(request: ChoiceRequest): number {
  const { hand } = request;
  // A stable sort, like Python's sorted(): equal values keep their order.
  const byValue = hand.map((_, index) => index).sort((a, b) => hand[a].value - hand[b].value);

  if (request.isWar) return byValue[byValue.length - 1];
  for (const index of byValue) {
    if (winChance(hand[index], request.opponentCards) >= 0.5) return index;
  }
  return byValue[0];
}

export function computerStrategy(difficulty: Difficulty, rng: PythonRandom): Chooser {
  return difficulty === 'easy' ? randomStrategy(rng) : smartStrategy;
}
