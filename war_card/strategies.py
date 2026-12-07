"""How a player chooses which card to play in Tactics mode.

Each strategy is a :data:`~war_card.game.Chooser`: a function that gets a
:class:`~war_card.game.ChoiceRequest` and returns the index of the card to play.
"""

import random
from enum import Enum

from .cards import Card
from .game import ChoiceRequest, Chooser


class Difficulty(Enum):
    EASY = "easy"
    HARD = "hard"

    @property
    def label(self) -> str:
        return self.value.title()


def win_chance(card: Card, opponent_cards: tuple[Card, ...]) -> float:
    """The share of the opponent's cards that ``card`` would beat."""
    if not opponent_cards:
        return 1.0
    return sum(other.value < card.value for other in opponent_cards) / len(opponent_cards)


def random_strategy(rng: random.Random) -> Chooser:
    """Easy: play a random card from the hand."""

    def choose(request: ChoiceRequest) -> int:
        return rng.randrange(len(request.hand))

    return choose


def smart_strategy(request: ChoiceRequest) -> int:
    """Hard: count cards to decide.

    * In a war, the pot is big, so play the strongest card.
    * Otherwise, play the weakest card that beats at least half of the
      opponent's cards, saving stronger cards for later.
    * If no card is that strong, throw away the weakest card.
    """
    hand = request.hand
    by_value = sorted(range(len(hand)), key=lambda i: hand[i].value)

    if request.is_war:
        return by_value[-1]
    for index in by_value:
        if win_chance(hand[index], request.opponent_cards) >= 0.5:
            return index
    return by_value[0]


def computer_strategy(difficulty: Difficulty, rng: random.Random) -> Chooser:
    if difficulty is Difficulty.EASY:
        return random_strategy(rng)
    return smart_strategy
