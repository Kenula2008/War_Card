"""Small builders that make test cards and decks easy to read."""

from collections import deque

from war_card.cards import Card
from war_card.game import Hands, Player


def card(value: int, suit: str = "♠") -> Card:
    """Make a card from its value, e.g. card(14) is the Ace of spades."""
    ranks = {11: "J", 12: "Q", 13: "K", 14: "A"}
    return Card(ranks.get(value, str(value)), suit, value)


def make_hands(human: list[int], computer: list[int]) -> Hands:
    """Build both players' decks from card values, top card first."""
    return {
        Player.HUMAN: deque(card(v, "♠") for v in human),
        Player.COMPUTER: deque(card(v, "♥") for v in computer),
    }
