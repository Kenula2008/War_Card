"""The War game engine.

This module only plays the game and records what happened. It never prints
or writes files, so the same engine can be used by the terminal, tests, or
any future interface.

Rules:
    * Each player starts with half of a shuffled 54-card deck.
    * Each player holds a hand of cards drawn from the top of their deck:
      1 card in Classic mode (so you just flip the top card) and 3 cards in
      Tactics mode (you choose which one to play).
    * Each round both players play a card; the higher value wins. The winner
      puts all cards from the round at the bottom of their deck (shuffled,
      which stops games from looping forever).
    * A tie starts a war: each player places 3 cards face down and plays
      1 more. The higher card takes everything; another tie repeats the war.
    * A player who doesn't have 4 cards for a war loses all their cards.
    * The game ends when one player has every card. If it reaches the round
      limit first, the player holding more cards wins.
"""

import random
from collections import deque
from collections.abc import Callable
from dataclasses import dataclass, field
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


class Mode(Enum):
    """How the game is played."""

    CLASSIC = "classic"
    TACTICS = "tactics"

    @property
    def hand_size(self) -> int:
        return 1 if self is Mode.CLASSIC else 3

    @property
    def label(self) -> str:
        return self.value.title()


class Length(Enum):
    """The round limit for a game."""

    QUICK = 50
    STANDARD = 200
    FULL = MAX_ROUNDS

    @property
    def max_rounds(self) -> int:
        return self.value

    @property
    def label(self) -> str:
        if self is Length.FULL:
            return "Full (until one player has every card)"
        return f"{self.name.title()} ({self.value} rounds)"


@dataclass(frozen=True)
class Flip:
    """The two cards played against each other at one moment in a round."""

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
    """The opening flip, followed by one more for each war."""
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

    @property
    def biggest_round(self) -> Round | None:
        """The round that won the most cards (the biggest war), if any."""
        return max(self.rounds, key=lambda round_: round_.cards_won, default=None)


@dataclass
class Holdings:
    """All the cards one player owns: a hand to play from and a face-down deck."""

    hand: list[Card] = field(default_factory=list)
    deck: deque[Card] = field(default_factory=deque)

    def __len__(self) -> int:
        return len(self.hand) + len(self.deck)

    def cards(self) -> list[Card]:
        return [*self.hand, *self.deck]

    def refill(self, hand_size: int) -> None:
        """Draw from the top of the deck until the hand is full (or the deck is empty)."""
        while len(self.hand) < hand_size and self.deck:
            self.hand.append(self.deck.popleft())

    def take_face_down(self, count: int) -> list[Card]:
        """Take cards for a war: from the deck first, then from the hand if needed."""
        taken: list[Card] = []
        while len(taken) < count and self.deck:
            taken.append(self.deck.popleft())
        while len(taken) < count and self.hand:
            taken.append(self.hand.pop())
        return taken

    def take_all(self) -> list[Card]:
        taken = self.cards()
        self.hand.clear()
        self.deck.clear()
        return taken


@dataclass(frozen=True)
class ChoiceRequest:
    """What a player knows when choosing which card to play."""

    player: Player
    hand: tuple[Card, ...]
    table: tuple[Flip, ...]
    """Flips already made this round. Not empty means this choice is for a war."""
    opponent_cards: tuple[Card, ...]
    """Every card the opponent holds. All 54 cards are always owned by one of
    the two players, so a player can work this out by remembering what has
    been played; it does not reveal which cards are in the opponent's hand."""

    @property
    def is_war(self) -> bool:
        return bool(self.table)


Chooser = Callable[[ChoiceRequest], int]
"""A function that picks a card to play: it returns an index into ``request.hand``."""


def play_first_card(request: ChoiceRequest) -> int:
    """The Classic-mode choice: always play the top card."""
    return 0


def deal(rng: random.Random, hand_size: int = 1) -> dict[Player, Holdings]:
    """Shuffle a new deck, split it evenly and draw each player's starting hand."""
    deck = create_deck()
    rng.shuffle(deck)
    half = len(deck) // 2
    holdings = {
        Player.HUMAN: Holdings(deck=deque(deck[:half])),
        Player.COMPUTER: Holdings(deck=deque(deck[half:])),
    }
    for player_holdings in holdings.values():
        player_holdings.refill(hand_size)
    return holdings


class GameOverError(Exception):
    """Raised when trying to play a round after the game has ended."""


class Game:
    """A game in progress. Call :meth:`play_round` until :attr:`is_over` is true."""

    def __init__(
        self,
        rng: random.Random,
        mode: Mode = Mode.CLASSIC,
        max_rounds: int = MAX_ROUNDS,
        choosers: dict[Player, Chooser] | None = None,
        holdings: dict[Player, Holdings] | None = None,
    ) -> None:
        self.rng = rng
        self.mode = mode
        self.max_rounds = max_rounds
        self.choosers = choosers or dict.fromkeys(Player, play_first_card)
        self.holdings = holdings if holdings is not None else deal(rng, mode.hand_size)
        self.rounds: list[Round] = []

    def cards_held(self, player: Player) -> int:
        return len(self.holdings[player])

    def hand(self, player: Player) -> tuple[Card, ...]:
        return tuple(self.holdings[player].hand)

    @property
    def is_over(self) -> bool:
        out_of_cards = any(len(h) == 0 for h in self.holdings.values())
        return out_of_cards or len(self.rounds) >= self.max_rounds

    def result(self) -> GameResult:
        human = self.cards_held(Player.HUMAN)
        computer = self.cards_held(Player.COMPUTER)
        return GameResult(
            rounds=tuple(self.rounds),
            human_cards=human,
            computer_cards=computer,
            hit_round_limit=human > 0 and computer > 0,
        )

    def _choose(self, player: Player, table: list[Flip]) -> int:
        """Ask a player's chooser which card to play, and check the answer."""
        own = self.holdings[player]
        request = ChoiceRequest(
            player=player,
            hand=tuple(own.hand),
            table=tuple(table),
            opponent_cards=tuple(self.holdings[player.opponent].cards()),
        )
        index = self.choosers[player](request)
        if not 0 <= index < len(own.hand):
            raise ValueError(f"{player} chose card {index}, but holds {len(own.hand)}")
        return index

    def play_round(self) -> Round:
        """Play one round (including any wars), move the won cards and record it."""
        if self.is_over:
            raise GameOverError("The game is already over")

        hand_size = self.mode.hand_size
        pot: list[Card] = []
        flips: list[Flip] = []
        forfeited_by: Player | None = None

        while True:
            # Both players choose before either card is revealed.
            choices = {player: self._choose(player, flips) for player in Player}
            played = {player: self.holdings[player].hand.pop(i) for player, i in choices.items()}
            flip = Flip(played[Player.HUMAN], played[Player.COMPUTER])
            flips.append(flip)
            pot += [flip.human, flip.computer]

            winner = flip.winner
            if winner is not None:
                break

            # Tie: a war. Each player needs 3 face-down cards plus 1 to play.
            short = next((p for p in Player if len(self.holdings[p]) < WAR_FACE_DOWN + 1), None)
            if short is not None:
                forfeited_by = short
                winner = short.opponent
                pot += self.holdings[short].take_all()
                break

            for player in Player:
                pot += self.holdings[player].take_face_down(WAR_FACE_DOWN)
                self.holdings[player].refill(hand_size)

        self.rng.shuffle(pot)
        self.holdings[winner].deck.extend(pot)
        for player_holdings in self.holdings.values():
            player_holdings.refill(hand_size)

        round_ = Round(
            number=len(self.rounds) + 1,
            flips=tuple(flips),
            winner=winner,
            cards_won=len(pot),
            human_cards=self.cards_held(Player.HUMAN),
            computer_cards=self.cards_held(Player.COMPUTER),
            forfeited_by=forfeited_by,
        )
        self.rounds.append(round_)
        return round_

    def play_to_end(self) -> GameResult:
        while not self.is_over:
            self.play_round()
        return self.result()


def play_game(
    rng: random.Random,
    max_rounds: int = MAX_ROUNDS,
    mode: Mode = Mode.CLASSIC,
    choosers: dict[Player, Chooser] | None = None,
) -> GameResult:
    """Deal a new deck and play one full game without stopping."""
    return Game(rng, mode, max_rounds, choosers).play_to_end()
