import random
import re
import sys
from datetime import datetime
from pathlib import Path

import pytest

from tests.helpers import card
from war_card.cards import Card
from war_card.game import Flip, GameResult, Length, Mode, Player, Round, play_game
from war_card.match import MatchSettings
from war_card.report import (
    REPORT_FOLDER,
    _card_html,
    default_report_dir,
    format_game,
    format_html,
    format_log,
    format_round,
    match_summary,
    save_match,
)
from war_card.report import documents_dir as real_documents_dir  # before conftest patches it
from war_card.strategies import Difficulty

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


def test_log_header_has_date_time_seed_and_mode():
    text = format_log([play_game(random.Random(1))], STARTED, seed=1)
    assert text.splitlines()[:4] == [
        "Date : 2026-12-07",
        "Time : 10:53:56",
        "Seed : 1",
        "Mode : Classic · Full (until one player has every card)",
    ]
    assert text.splitlines()[-1].startswith("Final score : ")


def test_log_header_shows_tactics_difficulty():
    settings = MatchSettings(Mode.TACTICS, Length.QUICK, Difficulty.EASY)
    text = format_log([play_game(random.Random(1), 50)], STARTED, 1, settings)
    assert "Mode : Tactics · Quick (50 rounds) · Easy computer" in text


def test_html_report():
    results = [play_game(random.Random(7)), GameResult((), 27, 27, True)]
    assert results[0].winner is Player.HUMAN
    page = format_html(results, STARTED, seed=7)

    assert page.startswith("<!DOCTYPE html>")
    assert '<meta charset="utf-8">' in page
    assert "07 December 2026, 10:53" in page
    assert "--seed 7" in page
    assert "Human wins the match!" in page
    assert "Game 1 — " in page and "Game 2 — " in page
    assert page.count("<tr") == len(results[0].rounds) + 2  # rounds + 2 header rows
    assert 'class="tag">WAR' in page
    assert page.count("<section") == page.count("</section>") == 2


@pytest.mark.parametrize(
    ("playing_card", "expected"),
    [
        (Card("K", "♥", 13), '<span class="card red" title="K♥">K♥</span>'),
        (Card("10", "♦", 10), '<span class="card red" title="10♦">10♦</span>'),
        (Card("A", "♠", 14), '<span class="card" title="A♠">A♠</span>'),
        (Card("Joker", "Red", 15), '<span class="card red joker" title="Red Joker">R★</span>'),
        (Card("Joker", "Black", 15), '<span class="card joker" title="Black Joker">B★</span>'),
    ],
)
def test_html_cards_are_coloured_by_suit(playing_card, expected):
    assert _card_html(playing_card) == expected


def test_save_match_writes_txt_and_html(tmp_path):
    results = [play_game(random.Random(1))]
    txt_path, html_path = save_match(results, STARTED, 1, MatchSettings(), tmp_path / "logs")

    assert re.fullmatch(r"\[26-12-07\]_\[10-53\]_\d{4}\.txt", txt_path.name)
    assert html_path.with_suffix(".txt") == txt_path
    assert txt_path.read_text(encoding="utf-8").startswith("Date : 2026-12-07")
    assert "Match Report" in html_path.read_text(encoding="utf-8")


def test_reports_go_in_documents_by_default(documents):
    assert default_report_dir() == documents / REPORT_FOLDER


def test_documents_folder_is_found():
    folder = real_documents_dir()
    assert folder.is_absolute()
    assert folder.name  # e.g. "Documents"


def test_documents_folder_without_platformdirs(monkeypatch):
    monkeypatch.setitem(sys.modules, "platformdirs", None)  # makes the import fail
    assert real_documents_dir() == Path.home() / "Documents"
