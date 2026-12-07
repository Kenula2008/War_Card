import io
import sys

import pytest

from war_card import __version__
from war_card.cli import main, parse_game_count, use_utf8_output
from war_card.interactive import TerminalGame


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("1", 1),
        ("3", 3),
        ("5", 5),
        (None, 1),  # no argument
        ("0", 1),  # too low
        ("6", 1),  # too high
        ("-2", 1),
        ("abc", 1),  # not a number
        ("2.5", 1),
    ],
)
def test_parse_game_count(value, expected):
    assert parse_game_count(value) == expected


def game_lines(output: str) -> int:
    """How many "Game N: ..." result lines were printed."""
    return sum(line.startswith("Game ") for line in output.splitlines())


@pytest.fixture
def in_tmp_dir(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    return tmp_path


def test_main_plays_games_and_saves_logs(in_tmp_dir, capsys):
    assert main(["3", "--seed", "7"]) == 0

    out = capsys.readouterr().out
    assert game_lines(out) == 3
    assert "Final score : Human" in out
    assert "Seed : 7" in out

    logs = in_tmp_dir / "logs"
    assert len(list(logs.glob("*.txt"))) == 1
    assert len(list(logs.glob("*.html"))) == 1


def test_single_game_has_no_final_score(in_tmp_dir, capsys):
    main(["--auto", "--seed", "7"])
    out = capsys.readouterr().out
    assert game_lines(out) == 1
    assert "Final score" not in out


def test_same_seed_gives_same_result(in_tmp_dir, capsys):
    main(["2", "--seed", "99"])
    first = capsys.readouterr().out.splitlines()[:3]
    main(["2", "--seed", "99"])
    second = capsys.readouterr().out.splitlines()[:3]
    assert first == second


def test_random_seed_is_shown_when_not_given(in_tmp_dir, capsys):
    main(["--auto"])
    assert "Seed : " in capsys.readouterr().out


def test_help(capsys):
    with pytest.raises(SystemExit) as exit_info:
        main(["--help"])
    assert exit_info.value.code == 0
    assert "--seed" in capsys.readouterr().out


def test_no_log_saves_nothing(in_tmp_dir, capsys):
    main(["--auto", "--no-log", "--seed", "7"])
    assert "Logs saved" not in capsys.readouterr().out
    assert not (in_tmp_dir / "logs").exists()


def test_tactics_simulation(in_tmp_dir, capsys):
    assert (
        main(["2", "--mode", "tactics", "--length", "quick", "--difficulty", "easy", "--seed", "3"])
        == 0
    )
    out = capsys.readouterr().out
    assert game_lines(out) == 2
    log = next((in_tmp_dir / "logs").glob("*.txt")).read_text(encoding="utf-8")
    assert "Mode : Tactics · Quick (50 rounds) · Easy computer" in log


def test_classic_simulation_matches_earlier_versions(in_tmp_dir, capsys):
    main(["3", "--seed", "7", "--no-log"])
    out = capsys.readouterr().out
    assert "(104 rounds)" in out and "(279 rounds)" in out and "(591 rounds)" in out


def test_no_options_starts_the_interactive_game(monkeypatch):
    started = {}

    def fake_run(self):
        started["seed"] = self._first_seed

    monkeypatch.setattr(TerminalGame, "run", fake_run)
    assert main(["--seed", "5"]) == 0
    assert started == {"seed": 5}


@pytest.mark.parametrize("option", [["--mode", "tactics"], ["--length", "quick"], ["--no-log"]])
def test_simulation_options_need_auto(option, capsys):
    with pytest.raises(SystemExit) as exit_info:
        main(option)
    assert exit_info.value.code == 2
    assert "only work with --auto" in capsys.readouterr().err


def test_version(capsys):
    with pytest.raises(SystemExit):
        main(["--version"])
    assert __version__ in capsys.readouterr().out


def test_output_switches_to_utf8_when_needed(monkeypatch):
    # Like Windows output to a pipe: an encoding without card suits.
    old_style = io.TextIOWrapper(io.BytesIO(), encoding="cp1252")
    monkeypatch.setattr(sys, "stdout", old_style)

    use_utf8_output()

    assert sys.stdout.encoding == "utf-8"
    print("A♠ ╦ ╔═╗")  # would raise UnicodeEncodeError with cp1252
