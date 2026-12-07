"""Small builders that make test cards and games easy to read."""

import random
from collections import deque

from war_card.cards import Card
from war_card.game import Chooser, Game, Holdings, Mode, Player


def card(value: int, suit: str = "♠") -> Card:
    """Make a card from its value, e.g. card(14) is the Ace of spades."""
    ranks = {11: "J", 12: "Q", 13: "K", 14: "A"}
    return Card(ranks.get(value, str(value)), suit, value)


def make_holdings(
    human: list[int], computer: list[int], hand_size: int = 1
) -> dict[Player, Holdings]:
    """Build both players' cards from values, top card first.

    The first ``hand_size`` cards go into the hand, the rest into the deck.
    """
    holdings = {
        Player.HUMAN: Holdings(deck=deque(card(v, "♠") for v in human)),
        Player.COMPUTER: Holdings(deck=deque(card(v, "♥") for v in computer)),
    }
    for player_holdings in holdings.values():
        player_holdings.refill(hand_size)
    return holdings


def make_game(
    human: list[int],
    computer: list[int],
    mode: Mode = Mode.CLASSIC,
    choosers: dict[Player, Chooser] | None = None,
    max_rounds: int = 1_000,
) -> Game:
    """A game with exactly these cards (for testing specific situations)."""
    holdings = make_holdings(human, computer, mode.hand_size)
    return Game(random.Random(0), mode, max_rounds, choosers, holdings)


def always(index: int) -> Chooser:
    """A chooser that always plays the card at ``index`` (or the last card)."""
    return lambda request: min(index, len(request.hand) - 1)
