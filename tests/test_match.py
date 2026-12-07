import pytest

from war_card.game import Length, Mode
from war_card.match import MatchSettings, simulate_match
from war_card.strategies import Difficulty


def test_default_settings_match_the_original_game():
    settings = MatchSettings()
    assert settings.mode is Mode.CLASSIC
    assert settings.length is Length.FULL
    assert settings.games == 1


@pytest.mark.parametrize("games", [0, 6, -1])
def test_games_must_be_1_to_5(games):
    with pytest.raises(ValueError, match="games must be 1-5"):
        MatchSettings(games=games)


def test_describe():
    assert MatchSettings().describe() == "Classic · Full (until one player has every card)"
    tactics = MatchSettings(Mode.TACTICS, Length.STANDARD, Difficulty.EASY)
    assert tactics.describe() == "Tactics · Standard (200 rounds) · Easy computer"


@pytest.mark.parametrize("mode", list(Mode))
def test_simulate_match_plays_every_game(mode):
    results = simulate_match(MatchSettings(mode, Length.QUICK, games=3), seed=1)
    assert len(results) == 3
    assert all(len(result.rounds) <= 50 for result in results)


@pytest.mark.parametrize("mode", list(Mode))
def test_simulation_is_repeatable(mode):
    settings = MatchSettings(mode, Length.STANDARD, Difficulty.EASY, games=2)
    assert simulate_match(settings, seed=3) == simulate_match(settings, seed=3)
