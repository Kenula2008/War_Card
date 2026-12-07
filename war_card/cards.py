"""Playing cards and the 54-card deck used in War."""

from dataclasses import dataclass

SUITS = ("♠", "♥", "♦", "♣")
RANKS = ("2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A")
JOKER_VALUE = 15


@dataclass(frozen=True)
class Card:
    """A single playing card.

    ``value`` is what decides a flip: 2-10 are face value, J=11, Q=12,
    K=13, A=14 and a Joker is 15. Suits never affect the value.
    """

    rank: str
    suit: str
    value: int

    @property
    def is_joker(self) -> bool:
        return self.rank == "Joker"

    def __str__(self) -> str:
        if self.is_joker:
            return f"{self.suit} Joker"
        return f"{self.rank}{self.suit}"


def create_deck() -> list[Card]:
    """Return a new, unshuffled 54-card deck: 52 standard cards plus 2 Jokers."""
    deck = [
        Card(rank, suit, value)
        for value, rank in enumerate(RANKS, start=2)
        for suit in SUITS
    ]
    deck += [Card("Joker", "Red", JOKER_VALUE), Card("Joker", "Black", JOKER_VALUE)]
    return deck
