/** Playing cards and the 54-card deck used in War (port of war_card/cards.py). */

export const SUITS = ['♠', '♥', '♦', '♣'] as const;
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
export const JOKER_VALUE = 15;

export type Suit = (typeof SUITS)[number];
export type JokerColour = 'Red' | 'Black';

export interface Card {
  /** "2"-"10", "J", "Q", "K", "A" or "Joker". */
  readonly rank: string;
  /** A suit symbol, or "Red" / "Black" for a Joker. */
  readonly suit: Suit | JokerColour;
  /** What decides a flip: 2-10 face value, J=11, Q=12, K=13, A=14, Joker=15. */
  readonly value: number;
}

/** A new, unshuffled deck in the same order as the Python version. */
export function createDeck(): Card[] {
  const deck: Card[] = [];
  RANKS.forEach((rank, index) => {
    for (const suit of SUITS) deck.push({ rank, suit, value: index + 2 });
  });
  deck.push({ rank: 'Joker', suit: 'Red', value: JOKER_VALUE });
  deck.push({ rank: 'Joker', suit: 'Black', value: JOKER_VALUE });
  return deck;
}

export function isJoker(card: Card): boolean {
  return card.rank === 'Joker';
}

export function isRed(card: Card): boolean {
  return card.suit === '♥' || card.suit === '♦' || card.suit === 'Red';
}

/** Short text such as "K♦" or "Red Joker" (the same as Python's `str(card)`). */
export function cardLabel(card: Card): string {
  return isJoker(card) ? `${card.suit} Joker` : `${card.rank}${card.suit}`;
}

const RANK_NAMES: Record<string, string> = { J: 'Jack', Q: 'Queen', K: 'King', A: 'Ace' };
const SUIT_NAMES: Record<string, string> = {
  '♠': 'Spades',
  '♥': 'Hearts',
  '♦': 'Diamonds',
  '♣': 'Clubs',
};

/** Full name for screen readers, such as "Queen of Hearts". */
export function cardName(card: Card): string {
  if (isJoker(card)) return `${card.suit} Joker`;
  return `${RANK_NAMES[card.rank] ?? card.rank} of ${SUIT_NAMES[card.suit]}`;
}
