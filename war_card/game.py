"""The War game engine.

This module only plays the game and records what happened. It never prints
or writes files, so the same engine can be used by the terminal, tests, or
any future interface.

Rules (classic War):
    * Each player starts with half of a shuffled 54-card deck.
    * Each round both players flip their top card; the higher value wins.
      The winner puts all cards from the round at the bottom of their deck
      (shuffled, which stops games from looping forever).
    * A tie starts a war: each player places 3 cards face down and flips
      1 more. The higher flip takes everything; another tie repeats the war.
    * A player who doesn't have 4 cards for a war loses all their cards.
    * The game ends when one player has every card. If it reaches
      ``MAX_ROUNDS`` first, the player holding more cards wins.
"""

import random
from collections import deque
from dataclasses import dataclass
from enum import Enum

from .cards import Card, create_deck

WAR_FACE_DOWN = 3
MAX_ROUNDS = 10_000


class Player(Enum):
    HUMAN = "Human"
    COMPUTER = "Computer"

    @property
    def opponent(self) -> "Player":
        return Player.COMPUTER if self is Player.HUMAN else Player.HUMAN

    def __str__(self) -> str:
        return self.value


@dataclass(frozen=True)
class Flip:
    """The two face-up cards compared at one moment in a round."""

    human: Card
    computer: Card

    @property
    def winner(self) -> Player | None:
        """The player with the higher card, or ``None`` on a tie."""
        if self.human.value > self.computer.value:
            return Player.HUMAN
        if self.computer.value > self.human.value:
            return Player.COMPUTER
        return None


@dataclass(frozen=True)
class Round:
    """Everything that happened in one round."""

    number: int
    flips: tuple[Flip, ...]
    """The opening flip, followed by one reveal for each war."""
    winner: Player
    cards_won: int
    human_cards: int
    computer_cards: int
    forfeited_by: Player | None = None
    """Set when a player ran out of cards in the middle of a war."""

    @property
    def wars(self) -> int:
        """How many wars this round needed (0 if the first flip had a winner)."""
        return sum(1 for flip in self.flips if flip.winner is None)


@dataclass(frozen=True)
class GameResult:
    """The full record of one game."""

    rounds: tuple[Round, ...]
    human_cards: int
    computer_cards: int
    hit_round_limit: bool

    @property
    def war_count(self) -> int:
        return sum(round_.wars for round_ in self.rounds)

    @property
    def winner(self) -> Player | None:
        """The player holding more cards, or ``None`` if it's a tie."""
        if self.human_cards > self.computer_cards:
            return Player.HUMAN
        if self.computer_cards > self.human_cards:
            return Player.COMPUTER
        return None


Hands = dict[Player, deque[Card]]


def deal(rng: random.Random) -> Hands:
    """Shuffle a new deck and split it evenly between the two players."""
    deck = create_deck()
    rng.shuffle(deck)
    half = len(deck) // 2
    return {
        Player.HUMAN: deque(deck[:half]),
        Player.COMPUTER: deque(deck[half:]),
    }


def play_round(number: int, hands: Hands, rng: random.Random) -> Round:
    """Play one round (including any wars) and move the won cards."""
    pot: list[Card] = []
    flips: list[Flip] = []
    forfeited_by: Player | None = None

    while True:
        flip = Flip(hands[Player.HUMAN].popleft(), hands[Player.COMPUTER].popleft())
        flips.append(flip)
        pot += [flip.human, flip.computer]

        winner = flip.winner
        if winner is not None:
            break

        # Tie: a war. Each player needs 3 face-down cards plus 1 to flip.
        short = next(
            (p for p in Player if len(hands[p]) < WAR_FACE_DOWN + 1), None
        )
        if short is not None:
            forfeited_by = short
            winner = short.opponent
            pot += hands[short]
            hands[short].clear()
            break

        for player in Player:
            pot += [hands[player].popleft() for _ in range(WAR_FACE_DOWN)]

    rng.shuffle(pot)
    hands[winner].extend(pot)

    return Round(
        number=number,
        flips=tuple(flips),
        winner=winner,
        cards_won=len(pot),
        human_cards=len(hands[Player.HUMAN]),
        computer_cards=len(hands[Player.COMPUTER]),
        forfeited_by=forfeited_by,
    )


def play_game(rng: random.Random, max_rounds: int = MAX_ROUNDS) -> GameResult:
    """Deal a new deck and play one full game of War."""
    hands = deal(rng)
    rounds: list[Round] = []

    while hands[Player.HUMAN] and hands[Player.COMPUTER] and len(rounds) < max_rounds:
        rounds.append(play_round(len(rounds) + 1, hands, rng))

    human_cards = len(hands[Player.HUMAN])
    computer_cards = len(hands[Player.COMPUTER])
    return GameResult(
        rounds=tuple(rounds),
        human_cards=human_cards,
        computer_cards=computer_cards,
        hit_round_limit=human_cards > 0 and computer_cards > 0,
    )
