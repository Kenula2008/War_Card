"""Tests for the terminal game, driven by scripted answers instead of a keyboard."""

import io
from collections.abc import Callable

import pytest
from rich.console import Console

from tests.helpers import card
from war_card.game import Flip, Player, Round
from war_card.interactive import (
    TerminalGame,
    render_card,
    round_outcome,
    score_bar,
)

Answer = str | Callable[[str], str]


class Script:
    """Answers prompts in order, and records every prompt it was shown.

    An answer can be a string, or a function of the prompt (for answering
    "whatever is asked" during a long game).
    """

    def __init__(self, *answers: Answer, then: Answer | None = None) -> None:
        self.answers = list(answers)
        self.then = then
        self.prompts: list[str] = []

    def __call__(self, prompt: str) -> str:
        self.prompts.append(prompt)
        if self.answers:
            answer = self.answers.pop(0)
        elif self.then is not None:
            answer = self.then
        else:
            raise EOFError  # like pressing Ctrl+D: the game should exit cleanly
        return answer(prompt) if callable(answer) else answer


def make_game(script: Script, tmp_path, seed: int = 7) -> tuple[TerminalGame, io.StringIO]:
    output = io.StringIO()
    console = Console(file=output, width=100, color_system=None, legacy_windows=False)
    game = TerminalGame(console, script, tmp_path / "logs", seed=seed, clear_screen=False)
    return game, output


def answer_tactics(prompt: str) -> str:
    """Play the first card whenever asked for a card; press Enter otherwise."""
    return "1" if "Choose" in prompt and "card" in prompt else ""


# --- Drawing pieces ---------------------------------------------------------


def render(renderable) -> str:
    console = Console(file=io.StringIO(), width=60, color_system=None, legacy_windows=False)
    console.print(renderable)
    return console.file.getvalue()


def test_render_card():
    assert render(render_card(card(13, "♦"))).splitlines() == [
        "╭───────╮",
        "│ K     │",
        "│   ♦   │",
        "│     K │",
        "╰───────╯",
    ]


def test_render_face_down_card():
    assert "▒▒▒▒▒" in render(render_card(None))


def test_score_bar_shows_both_players():
    text = score_bar(40, 14, width=27).plain
    assert text.startswith("You 40 ")
    assert text.endswith(" 14 Computer")
    assert text.count("█") == 20 and text.count("░") == 7


def make_round(winner: Player, flips: list[tuple[int, int]], forfeit: bool = False) -> Round:
    return Round(
        number=1,
        flips=tuple(Flip(card(h), card(c, "♥")) for h, c in flips),
        winner=winner,
        cards_won=10,
        human_cards=30,
        computer_cards=24,
        forfeited_by=winner.opponent if forfeit else None,
    )


@pytest.mark.parametrize(
    ("round_", "expected"),
    [
        (make_round(Player.HUMAN, [(9, 3)]), "You win the round!"),
        (make_round(Player.COMPUTER, [(3, 9)]), "The computer wins the round."),
        (make_round(Player.HUMAN, [(5, 5), (9, 3)]), "You win the war! +10 cards"),
        (make_round(Player.COMPUTER, [(5, 5), (3, 9)]), "The computer wins the war and 10 cards."),
        (make_round(Player.HUMAN, [(5, 5)], forfeit=True), "you take everything"),
    ],
)
def test_round_outcome(round_, expected):
    assert expected in round_outcome(round_).plain


# --- Menus and matches ----------------------------------------------------------


def test_quit_from_main_menu(tmp_path):
    game, output = make_game(Script("5"), tmp_path)
    game.run()
    assert "Thanks for playing War!" in output.getvalue()


def test_invalid_menu_choice_asks_again(tmp_path):
    game, output = make_game(Script("9", "hello", "5"), tmp_path)
    game.run()
    assert output.getvalue().count("Please enter a number from 1 to 5") == 2


def test_end_of_input_exits_cleanly(tmp_path):
    game, output = make_game(Script(), tmp_path)
    game.run()  # no answers at all: must not crash
    assert "Thanks for playing War!" in output.getvalue()


def test_rules_screen(tmp_path):
    game, output = make_game(Script("4", "", "5"), tmp_path)
    game.run()
    assert "How to play" in output.getvalue()
    assert "WAR" in output.getvalue()


def test_classic_game_flip_then_auto_play_and_save(tmp_path):
    script = Script(
        "1",  # Play Classic
        "1",  # Quick (50 rounds)
        "",  # 1 game (default)
        "",  # flip the first card
        "a",  # auto-play to the end
        "y",  # save a report
        "",  # back to menu
        "5",  # quit
    )
    game, output = make_game(script, tmp_path)
    game.run()

    text = output.getvalue()
    assert "Shuffled and dealt: 27 cards each" in text
    assert "Round 1 / 50" in text
    assert "Round 50 / 50" in text
    assert "Game 1 over" in text
    assert "Match summary" in text
    assert "Classic · Quick (50 rounds) · Seed 7" in text
    assert len(list((tmp_path / "logs").glob("*.html"))) == 1
    assert "Saved " in text


def test_classic_war_is_shown(tmp_path):
    # With seed 7 the first war is in round 9.
    script = Script("1", "3", "", *[""] * 9, "q", "", "5")
    game, output = make_game(script, tmp_path)
    game.run()

    text = output.getvalue()
    assert "WAR!" in text
    assert "You win the war! +10 cards" in text
    assert "Match abandoned" in text


def test_tactics_game_asks_for_cards(tmp_path):
    def answer(prompt: str) -> str:
        if "Save a match report" in prompt:
            return "n"
        if "Choose 1-5" in prompt:  # back at the main menu: quit
            return "5"
        return answer_tactics(prompt)

    script = Script("2", "1", "2", "", then=answer)  # Tactics, Quick, Hard, 1 game
    game, output = make_game(script, tmp_path)
    game.run()

    card_prompts = [p for p in script.prompts if "a card to play" in p]
    assert 1 <= len(card_prompts) <= 50
    text = output.getvalue()
    assert "Your hand" in text
    assert "[1]" in text and "[3]" in text
    assert "Game 1 over" in text
    assert not (tmp_path / "logs").exists()


def test_tactics_rejects_invalid_card_then_quits(tmp_path):
    script = Script("2", "1", "1", "", "7", "q", "", "5")  # Easy computer
    game, output = make_game(script, tmp_path)
    game.run()

    text = output.getvalue()
    assert "Type a number from 1 to 3" in text
    assert "Match abandoned" in text


def test_simulated_match_with_several_games(tmp_path):
    script = Script("3", "2", "1", "2", "3", "n", "", "5")  # Tactics, Quick, Hard, 3 games
    game, output = make_game(script, tmp_path)
    game.run()

    text = output.getvalue()
    assert "Match summary" in text
    assert "Tactics · Quick (50 rounds) · Hard computer · Seed 7" in text
    assert "You win the match" not in text  # nobody played: it's computer vs computer


def test_seed_is_only_used_for_the_first_match(tmp_path):
    game, _ = make_game(Script(), tmp_path, seed=123)
    assert game.new_seed() == 123
    assert game._first_seed is None  # later matches get a new random seed
