import random

import pytest

from tests.helpers import card
from war_card.game import ChoiceRequest, Flip, Mode, Player, play_game
from war_card.strategies import (
    Difficulty,
    computer_strategy,
    random_strategy,
    smart_strategy,
    win_chance,
)


def request(hand, opponent=(), war=False):
    table = (Flip(card(5), card(5, "♥")),) if war else ()
    return ChoiceRequest(
        player=Player.COMPUTER,
        hand=tuple(card(v) for v in hand),
        table=table,
        opponent_cards=tuple(card(v, "♥") for v in opponent),
    )


def test_win_chance():
    opponent = tuple(card(v) for v in (2, 5, 9, 14))
    assert win_chance(card(10), opponent) == 0.75
    assert win_chance(card(2), opponent) == 0.0  # a tie is not a win
    assert win_chance(card(15), ()) == 1.0


def test_smart_plays_weakest_card_that_usually_wins():
    # The 9 beats 3 of the 4 opponent cards, so the King is saved for later.
    assert smart_strategy(request(hand=[13, 9, 2], opponent=[3, 4, 8, 12])) == 1


def test_smart_throws_away_weakest_card_when_nothing_wins():
    assert smart_strategy(request(hand=[6, 3, 7], opponent=[10, 11, 12, 14])) == 1


def test_smart_plays_strongest_card_in_a_war():
    assert smart_strategy(request(hand=[6, 14, 3], opponent=[2, 3], war=True)) == 1


def test_smart_with_one_card():
    assert smart_strategy(request(hand=[4], opponent=[10])) == 0


def test_random_strategy_picks_every_card_sometimes():
    choose = random_strategy(random.Random(0))
    picks = {choose(request(hand=[2, 3, 4])) for _ in range(100)}
    assert picks == {0, 1, 2}


@pytest.mark.parametrize(
    ("difficulty", "is_smart"), [(Difficulty.EASY, False), (Difficulty.HARD, True)]
)
def test_computer_strategy_by_difficulty(difficulty, is_smart):
    chooser = computer_strategy(difficulty, random.Random(0))
    assert (chooser is smart_strategy) is is_smart


def test_hard_beats_random_play_most_of_the_time():
    wins = 0
    for seed in range(60):
        rng = random.Random(seed)
        choosers = {Player.HUMAN: random_strategy(rng), Player.COMPUTER: smart_strategy}
        result = play_game(rng, 200, Mode.TACTICS, choosers)
        wins += result.winner is Player.COMPUTER
    assert wins >= 40  # about 75% in longer runs
