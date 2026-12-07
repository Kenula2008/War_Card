"""Settings for a match (a series of 1-5 games) and playing one without a player."""

import random
from dataclasses import dataclass

from .game import Chooser, GameResult, Length, Mode, Player, play_first_card, play_game
from .strategies import Difficulty, computer_strategy, smart_strategy

MIN_GAMES = 1
MAX_GAMES = 5


@dataclass(frozen=True)
class MatchSettings:
    mode: Mode = Mode.CLASSIC
    length: Length = Length.FULL
    difficulty: Difficulty = Difficulty.HARD
    games: int = 1

    def __post_init__(self) -> None:
        if not MIN_GAMES <= self.games <= MAX_GAMES:
            raise ValueError(f"games must be {MIN_GAMES}-{MAX_GAMES}, not {self.games}")

    def describe(self) -> str:
        parts = [self.mode.label, self.length.label]
        if self.mode is Mode.TACTICS:
            parts.append(f"{self.difficulty.label} computer")
        return " · ".join(parts)


def computer_chooser(settings: MatchSettings, rng: random.Random) -> Chooser:
    if settings.mode is Mode.CLASSIC:
        return play_first_card
    return computer_strategy(settings.difficulty, rng)


def simulate_match(settings: MatchSettings, seed: int) -> list[GameResult]:
    """Play a whole match automatically, with the computer playing both sides.

    In Tactics mode the Human side uses the Hard strategy, so a simulation
    shows how the chosen computer difficulty does against good play.
    """
    rng = random.Random(seed)
    human: Chooser = play_first_card if settings.mode is Mode.CLASSIC else smart_strategy
    choosers = {Player.HUMAN: human, Player.COMPUTER: computer_chooser(settings, rng)}
    return [
        play_game(rng, settings.length.max_rounds, settings.mode, choosers)
        for _ in range(settings.games)
    ]
