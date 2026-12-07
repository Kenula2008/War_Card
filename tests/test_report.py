import random
import re
from datetime import datetime

from tests.helpers import card
from war_card.game import Flip, GameResult, Player, Round, play_game
from war_card.report import (
    format_game,
    format_log,
    format_round,
    match_summary,
    save_log,
    to_html,
)

HUMAN, COMPUTER = Player.HUMAN, Player.COMPUTER
STARTED = datetime(2026, 12, 7, 10, 53, 56)


def make_round(flips, winner, forfeited_by=None, cards_won=2):
    return Round(
        number=3,
        flips=tuple(Flip(card(h), card(c, "♥")) for h, c in flips),
        winner=winner,
        cards_won=cards_won,
        human_cards=30,
        computer_cards=24,
        forfeited_by=forfeited_by,
    )


def test_normal_round_text():
    lines = format_round(make_round([(13, 9)], HUMAN))
    assert lines == [
        "03. K♠ vs 9♥",
        "    Human wins the round",
        "    Decks : Human = 30, Computer = 24",
    ]


def test_war_round_text():
    lines = format_round(make_round([(5, 5), (7, 7), (3, 12)], COMPUTER, cards_won=18))
    assert lines == [
        "03. 5♠ vs 5♥",
        "    Tie - WAR begins",
        "    Both sides place 3 cards face down",
        "    Reveal : 7♠ vs 7♥",
        "    Another tie - the war continues",
        "    Both sides place 3 cards face down",
        "    Reveal : 3♠ vs Q♥",
        "    Computer wins the war (18 cards)",
        "    Decks : Human = 30, Computer = 24",
    ]


def test_forfeit_round_text():
    lines = format_round(make_round([(8, 8)], HUMAN, forfeited_by=COMPUTER))
    assert "    Computer can't continue the war. Human takes everything" in lines


def test_game_text_has_totals_and_winner():
    result = play_game(random.Random(7))
    text = "\n".join(format_game(1, result))

    assert text.startswith(" = = =  Game  1  = = =")
    assert f"Game over in {len(result.rounds)} rounds" in text
    assert f"War count : {result.war_count}" in text
    assert f"{result.winner} wins the game" in text


def test_round_limit_is_reported():
    result = play_game(random.Random(3), max_rounds=10)
    assert "Round limit reached after 10 rounds" in format_game(1, result)


def test_tied_game_text():
    result = GameResult(rounds=(), human_cards=27, computer_cards=27, hit_round_limit=True)
    assert "Game is a tie" in format_game(1, result)


def test_match_summary():
    human_win = GameResult((), 54, 0, False)
    computer_win = GameResult((), 0, 54, False)
    tie = GameResult((), 27, 27, True)
    summary = match_summary([human_win, computer_win, computer_win, tie])
    assert summary == "Final score : Human 1 - 2 Computer"


def test_log_header_has_date_time_and_seed():
    text = format_log([play_game(random.Random(1))], STARTED, seed=1)
    assert text.startswith("Date : 2026-12-07\nTime : 10:53:56\nSeed : 1\n")
    assert text.splitlines()[-1].startswith("Final score : ")


def test_html_is_utf8_and_escaped():
    page = to_html("<b>A♠ & K♥</b>")
    assert '<meta charset="utf-8">' in page
    assert "&lt;b&gt;A♠ &amp; K♥&lt;/b&gt;" in page
    assert "<b>" not in page


def test_save_log_writes_txt_and_html(tmp_path):
    txt_path, html_path = save_log("hello ♠", tmp_path / "logs", STARTED)

    assert re.fullmatch(r"\[26-12-07\]_\[10-53\]_\d{4}\.txt", txt_path.name)
    assert html_path.with_suffix(".txt") == txt_path
    assert txt_path.read_text(encoding="utf-8") == "hello ♠"
    assert "hello ♠" in html_path.read_text(encoding="utf-8")
