import random

import pytest

from tests.helpers import always, card, make_game
from war_card.cards import create_deck
from war_card.game import (
    MAX_ROUNDS,
    ChoiceRequest,
    Flip,
    Game,
    GameOverError,
    GameResult,
    Length,
    Mode,
    Player,
    deal,
    play_game,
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


@pytest.mark.parametrize(("mode", "hand_size"), [(Mode.CLASSIC, 1), (Mode.TACTICS, 3)])
def test_deal_splits_whole_deck_and_draws_a_hand(mode, hand_size):
    holdings = deal(random.Random(1), mode.hand_size)
    for player in Player:
        assert len(holdings[player]) == 27
        assert len(holdings[player].hand) == hand_size
    all_cards = holdings[HUMAN].cards() + holdings[COMPUTER].cards()
    assert set(all_cards) == set(create_deck())


def test_lengths():
    assert [length.max_rounds for length in Length] == [50, 200, MAX_ROUNDS]
    assert MAX_ROUNDS == 10_000


# --- Classic rounds --------------------------------------------------------


def test_higher_card_wins_both_cards():
    game = make_game(human=[10, 3], computer=[4, 5])

    result = game.play_round()

    assert result.number == 1
    assert result.winner is HUMAN
    assert result.cards_won == 2
    assert result.wars == 0
    assert (result.human_cards, result.computer_cards) == (3, 1)
    # Won cards go to the bottom: the next card to play is still the 3.
    assert game.hand(HUMAN) == (card(3),)
    assert sorted(c.value for c in game.holdings[HUMAN].deck) == [4, 10]


def test_war_winner_takes_all_ten_cards():
    game = make_game(human=[5, 2, 2, 2, 9, 6], computer=[5, 3, 3, 3, 4, 7])

    result = game.play_round()

    assert result.wars == 1
    assert result.flips[1] == Flip(card(9), card(4, "♥"))
    assert result.winner is HUMAN
    assert result.cards_won == 10
    assert result.forfeited_by is None
    assert (result.human_cards, result.computer_cards) == (11, 1)


def test_repeated_war():
    game = make_game(
        human=[5, 2, 2, 2, 9, 2, 2, 2, 14],
        computer=[5, 3, 3, 3, 9, 3, 3, 3, 10, 4],
    )

    result = game.play_round()

    assert result.wars == 2
    assert len(result.flips) == 3
    assert result.winner is HUMAN
    assert result.cards_won == 18
    assert game.cards_held(COMPUTER) == 1


@pytest.mark.parametrize("short_player", [HUMAN, COMPUTER])
def test_player_without_cards_for_war_loses_everything(short_player):
    short, full = [5, 2, 2], [5, 3, 4, 6, 7, 8]
    if short_player is HUMAN:
        game = make_game(human=short, computer=full)
    else:
        game = make_game(human=full, computer=short)

    result = game.play_round()

    assert result.forfeited_by is short_player
    assert result.winner is short_player.opponent
    assert game.cards_held(short_player) == 0
    assert game.cards_held(short_player.opponent) == 9
    assert game.is_over


def test_tie_on_last_cards_ends_in_forfeit():
    game = make_game(human=[8], computer=[8, 2, 3, 4, 5])

    result = game.play_round()

    assert result.forfeited_by is HUMAN
    assert result.winner is COMPUTER
    assert result.computer_cards == 6


def test_cannot_play_after_game_over():
    game = make_game(human=[14], computer=[2])
    game.play_round()
    assert game.is_over
    with pytest.raises(GameOverError):
        game.play_round()


# --- Tactics rounds --------------------------------------------------------


def test_tactics_player_chooses_card_from_hand():
    # Human holds [2, 9, 14] and plays the Ace; computer holds [10, 3, 4] and plays the 10.
    game = make_game(
        human=[2, 9, 14, 5],
        computer=[10, 3, 4, 6],
        mode=Mode.TACTICS,
        choosers={HUMAN: always(2), COMPUTER: always(0)},
    )

    result = game.play_round()

    assert result.flips == (Flip(card(14), card(10, "♥")),)
    assert result.winner is HUMAN
    # Both hands are refilled to 3 from the top of the deck.
    assert game.hand(HUMAN) == (card(2), card(9), card(5))
    assert game.hand(COMPUTER) == (card(3, "♥"), card(4, "♥"), card(6, "♥"))


def test_tactics_war_lets_players_choose_the_war_card():
    requests: list[ChoiceRequest] = []

    def human(request: ChoiceRequest) -> int:
        requests.append(request)
        return len(request.hand) - 1  # last card: 8 first, then the Ace drawn for the war

    game = make_game(
        human=[2, 2, 8, 2, 2, 2, 14],
        computer=[8, 3, 3, 3, 3, 3, 4],
        mode=Mode.TACTICS,
        choosers={HUMAN: human, COMPUTER: always(0)},
    )

    result = game.play_round()

    assert not requests[0].is_war
    assert requests[1].is_war
    assert requests[1].table == (Flip(card(8), card(8, "♥")),)
    assert result.wars == 1
    assert result.flips[1].human == card(14)
    assert result.winner is HUMAN
    assert result.cards_won == 10


def test_choice_request_shows_opponents_cards():
    seen: list[ChoiceRequest] = []

    def human(request: ChoiceRequest) -> int:
        seen.append(request)
        return 0

    game = make_game(
        human=[2, 3, 4, 5],
        computer=[10, 11, 12, 13],
        mode=Mode.TACTICS,
        choosers={HUMAN: human, COMPUTER: always(0)},
    )
    game.play_round()

    request = seen[0]
    assert request.player is HUMAN
    assert request.hand == (card(2), card(3), card(4))
    assert sorted(c.value for c in request.opponent_cards) == [10, 11, 12, 13]


def test_invalid_choice_is_rejected():
    game = make_game(
        human=[2, 3, 4],
        computer=[5, 6, 7],
        mode=Mode.TACTICS,
        choosers={HUMAN: lambda request: 7, COMPUTER: always(0)},
    )
    with pytest.raises(ValueError, match="chose card 7"):
        game.play_round()


def test_war_takes_face_down_cards_from_hand_when_deck_runs_low():
    # Human: hand [8, 2, 3], deck [9, 4]. After the tie only 2 cards are left in the
    # deck, so the 3rd face-down card comes from the hand, leaving the 2 to play.
    game = make_game(
        human=[8, 2, 3, 9, 4],
        computer=[8, 5, 3, 4, 6],
        mode=Mode.TACTICS,
        choosers={HUMAN: always(0), COMPUTER: always(0)},
    )

    result = game.play_round()

    assert result.wars == 1
    assert result.flips[1] == Flip(card(2), card(5, "♥"))
    assert result.winner is COMPUTER
    assert result.cards_won == 10
    assert (result.human_cards, result.computer_cards) == (0, 10)


# --- Whole games -----------------------------------------------------------


def check_no_cards_lost(game: Game) -> None:
    full_deck = set(create_deck())
    while not game.is_over:
        result = game.play_round()
        all_cards = game.holdings[HUMAN].cards() + game.holdings[COMPUTER].cards()
        assert len(all_cards) == 54
        assert set(all_cards) == full_deck
        assert result.human_cards + result.computer_cards == 54


@pytest.mark.parametrize("seed", range(20))
def test_no_cards_lost_in_classic(seed):
    check_no_cards_lost(Game(random.Random(seed), max_rounds=2_000))


@pytest.mark.parametrize("seed", range(20))
def test_no_cards_lost_in_tactics(seed):
    rng = random.Random(seed)
    pick_random = dict.fromkeys(Player, lambda request: rng.randrange(len(request.hand)))
    check_no_cards_lost(Game(rng, Mode.TACTICS, 2_000, pick_random))


@pytest.mark.parametrize("seed", range(20))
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


def test_seed_7_still_plays_the_same_games_as_version_0_2():
    """Guards against accidental rule changes: these were the results before Stage 3."""
    rng = random.Random(7)
    assert [len(play_game(rng).rounds) for _ in range(3)] == [104, 279, 591]


def test_round_limit_decides_by_card_count():
    result = play_game(random.Random(3), max_rounds=10)

    assert len(result.rounds) == 10
    assert result.hit_round_limit
    assert result.human_cards + result.computer_cards == 54
    expected = HUMAN if result.human_cards > result.computer_cards else COMPUTER
    assert result.winner is expected


def test_war_count_and_biggest_round():
    result = play_game(random.Random(7))
    assert result.war_count == sum(r.wars for r in result.rounds)
    assert result.war_count > 0
    assert result.biggest_round is not None
    assert result.biggest_round.cards_won == max(r.cards_won for r in result.rounds)
    assert result.biggest_round.cards_won >= 10


def test_equal_cards_is_a_tied_game():
    result = GameResult(rounds=(), human_cards=27, computer_cards=27, hit_round_limit=True)
    assert result.winner is None
    assert result.biggest_round is None
