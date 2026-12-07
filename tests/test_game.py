import random

import pytest

from tests.helpers import card, make_hands
from war_card.cards import create_deck
from war_card.game import (
    MAX_ROUNDS,
    Flip,
    GameResult,
    Player,
    deal,
    play_game,
    play_round,
)

HUMAN, COMPUTER = Player.HUMAN, Player.COMPUTER


def test_opponent():
    assert HUMAN.opponent is COMPUTER
    assert COMPUTER.opponent is HUMAN


@pytest.mark.parametrize(
    ("human", "computer", "winner"),
    [(14, 2, HUMAN), (2, 14, COMPUTER), (15, 14, HUMAN), (7, 7, None)],
)
def test_flip_winner(human, computer, winner):
    assert Flip(card(human), card(computer)).winner is winner


def test_deal_splits_whole_deck_evenly():
    hands = deal(random.Random(1))
    assert len(hands[HUMAN]) == len(hands[COMPUTER]) == 27
    assert set(hands[HUMAN]) | set(hands[COMPUTER]) == set(create_deck())


# --- Single rounds ---------------------------------------------------------


def test_higher_card_wins_both_cards():
    hands = make_hands(human=[10, 3], computer=[4, 5])

    result = play_round(1, hands, random.Random(0))

    assert result.winner is HUMAN
    assert result.cards_won == 2
    assert result.wars == 0
    assert (result.human_cards, result.computer_cards) == (3, 1)
    # Won cards go to the bottom: the next card to play is still the 3.
    assert hands[HUMAN][0].value == 3
    assert sorted(c.value for c in list(hands[HUMAN])[1:]) == [4, 10]


def test_war_winner_takes_all_ten_cards():
    hands = make_hands(
        human=[5, 2, 2, 2, 9, 6],
        computer=[5, 3, 3, 3, 4, 7],
    )

    result = play_round(1, hands, random.Random(0))

    assert result.wars == 1
    assert result.winner is HUMAN
    assert result.cards_won == 10
    assert result.forfeited_by is None
    assert (result.human_cards, result.computer_cards) == (11, 1)


def test_repeated_war():
    hands = make_hands(
        human=[5, 2, 2, 2, 9, 2, 2, 2, 14],
        computer=[5, 3, 3, 3, 9, 3, 3, 3, 10, 4],
    )

    result = play_round(1, hands, random.Random(0))

    assert result.wars == 2
    assert len(result.flips) == 3
    assert result.winner is HUMAN
    assert result.cards_won == 18
    assert len(hands[COMPUTER]) == 1


@pytest.mark.parametrize("short_player", [HUMAN, COMPUTER])
def test_player_without_cards_for_war_loses_everything(short_player):
    short, full = [5, 2, 2], [5, 3, 4, 6, 7, 8]
    if short_player is HUMAN:
        hands = make_hands(human=short, computer=full)
    else:
        hands = make_hands(human=full, computer=short)

    result = play_round(1, hands, random.Random(0))

    assert result.forfeited_by is short_player
    assert result.winner is short_player.opponent
    assert len(hands[short_player]) == 0
    assert len(hands[short_player.opponent]) == 9


def test_tie_on_last_cards_ends_in_forfeit():
    hands = make_hands(human=[8], computer=[8, 2, 3, 4, 5])

    result = play_round(1, hands, random.Random(0))

    assert result.forfeited_by is HUMAN
    assert result.winner is COMPUTER
    assert result.computer_cards == 6


# --- Whole games -----------------------------------------------------------


@pytest.mark.parametrize("seed", range(25))
def test_no_cards_are_lost_or_duplicated(seed):
    rng = random.Random(seed)
    hands = deal(rng)
    full_deck = set(create_deck())

    for number in range(1, 2_000):
        if not hands[HUMAN] or not hands[COMPUTER]:
            break
        result = play_round(number, hands, rng)
        all_cards = list(hands[HUMAN]) + list(hands[COMPUTER])
        assert len(all_cards) == 54
        assert set(all_cards) == full_deck
        assert result.human_cards + result.computer_cards == 54


@pytest.mark.parametrize("seed", range(25))
def test_game_ends_with_one_player_holding_every_card(seed):
    result = play_game(random.Random(seed))

    assert not result.hit_round_limit
    assert sorted([result.human_cards, result.computer_cards]) == [0, 54]
    assert result.winner is not None
    assert [r.number for r in result.rounds] == list(range(1, len(result.rounds) + 1))


def test_same_seed_plays_the_same_game():
    assert play_game(random.Random(42)) == play_game(random.Random(42))


def test_different_seeds_play_different_games():
    assert play_game(random.Random(1)) != play_game(random.Random(2))


def test_round_limit_decides_by_card_count():
    result = play_game(random.Random(3), max_rounds=10)

    assert len(result.rounds) == 10
    assert result.hit_round_limit
    assert result.human_cards + result.computer_cards == 54
    expected = HUMAN if result.human_cards > result.computer_cards else COMPUTER
    assert result.winner is expected


def test_default_round_limit():
    assert MAX_ROUNDS == 10_000


def test_war_count_adds_up_wars_from_every_round():
    result = play_game(random.Random(7))
    assert result.war_count == sum(r.wars for r in result.rounds)
    assert result.war_count > 0


def test_equal_cards_is_a_tied_game():
    result = GameResult(rounds=(), human_cards=27, computer_cards=27, hit_round_limit=True)
    assert result.winner is None
