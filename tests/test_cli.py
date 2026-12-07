import pytest

from war_card.cli import main, parse_game_count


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


@pytest.fixture
def in_tmp_dir(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    return tmp_path


def test_main_plays_games_and_saves_logs(in_tmp_dir, capsys):
    assert main(["3", "--seed", "7"]) == 0

    out = capsys.readouterr().out
    assert out.count("Game ") == 3
    assert "Final score : Human" in out
    assert "Seed : 7" in out

    logs = in_tmp_dir / "logs"
    assert len(list(logs.glob("*.txt"))) == 1
    assert len(list(logs.glob("*.html"))) == 1


def test_single_game_has_no_final_score(in_tmp_dir, capsys):
    main(["--seed", "7"])
    out = capsys.readouterr().out
    assert out.count("Game ") == 1
    assert "Final score" not in out


def test_same_seed_gives_same_result(in_tmp_dir, capsys):
    main(["2", "--seed", "99"])
    first = capsys.readouterr().out.splitlines()[:3]
    main(["2", "--seed", "99"])
    second = capsys.readouterr().out.splitlines()[:3]
    assert first == second


def test_random_seed_is_shown_when_not_given(in_tmp_dir, capsys):
    main([])
    assert "Seed : " in capsys.readouterr().out


def test_help(capsys):
    with pytest.raises(SystemExit) as exit_info:
        main(["--help"])
    assert exit_info.value.code == 0
    assert "--seed" in capsys.readouterr().out
