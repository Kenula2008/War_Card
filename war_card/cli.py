"""Command-line entry point.

* ``war-card`` (or ``python war.py``) starts the interactive game.
* ``war-card --auto`` (or giving a number of games, as in the original
  coursework version) plays a whole match automatically and saves a log.
"""

import argparse
import random
import sys
from datetime import datetime
from pathlib import Path

from . import __version__
from .game import Length, Mode
from .match import MAX_GAMES, MIN_GAMES, MatchSettings, simulate_match
from .report import default_report_dir, game_winner_text, match_summary, save_match
from .strategies import Difficulty

DEFAULT_GAMES = 1


def use_utf8_output() -> None:
    """Make sure card suits and box drawings can be printed.

    A Windows console window already accepts any character, but when the
    output goes to a pipe or a file, Windows Python falls back to an old
    encoding (such as cp1252) that has no ♠ ♥ ♦ ♣ and would crash.
    """
    for stream in (sys.stdout, sys.stderr):
        encoding = (getattr(stream, "encoding", None) or "").lower().replace("-", "")
        if encoding != "utf8" and hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")


def parse_game_count(value: str | None) -> int:
    """Turn the games argument into a number from 1 to 5.

    Anything missing, non-numeric or out of range falls back to 1 game,
    which is how the original coursework version behaved.
    """
    try:
        count = int(value)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return DEFAULT_GAMES
    return count if MIN_GAMES <= count <= MAX_GAMES else DEFAULT_GAMES


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="war-card",
        description=(
            "Play the War card game: Human vs Computer. "
            "Run with no options for the interactive game."
        ),
    )
    parser.add_argument(
        "games",
        nargs="?",
        help=(
            f"simulate a match of this many games ({MIN_GAMES}-{MAX_GAMES}) "
            "instead of playing interactively"
        ),
    )
    parser.add_argument(
        "--auto",
        action="store_true",
        help="simulate a match automatically and save a log (no menus)",
    )
    parser.add_argument(
        "--seed",
        type=int,
        help="replay an exact match by using the same seed (shown in every log)",
    )
    parser.add_argument(
        "--log-dir",
        type=Path,
        metavar="FOLDER",
        help="where to save match reports (default: Documents/War Card reports)",
    )

    simulation = parser.add_argument_group("simulation options (with --auto)")
    simulation.add_argument("--mode", choices=[m.value for m in Mode], help="default: classic")
    simulation.add_argument(
        "--length", choices=[length.name.lower() for length in Length], help="default: full"
    )
    simulation.add_argument(
        "--difficulty",
        choices=[d.value for d in Difficulty],
        help="computer difficulty in tactics mode (default: hard)",
    )
    simulation.add_argument("--no-log", action="store_true", help="don't save the .txt / .html log")
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    return parser


def run_simulation(args: argparse.Namespace) -> int:
    settings = MatchSettings(
        mode=Mode(args.mode or Mode.CLASSIC.value),
        length=Length[(args.length or "full").upper()],
        difficulty=Difficulty(args.difficulty or Difficulty.HARD.value),
        games=parse_game_count(args.games),
    )
    seed = args.seed if args.seed is not None else random.randrange(1_000_000)
    started_at = datetime.now()
    results = simulate_match(settings, seed)

    for number, result in enumerate(results, start=1):
        print(f"Game {number}: {game_winner_text(result)} ({len(result.rounds)} rounds)")
    if settings.games > 1:
        print(match_summary(results))

    if not args.no_log:
        txt_path, html_path = save_match(
            results, started_at, seed, settings, args.log_dir or default_report_dir()
        )
        print(f"Logs saved to {txt_path} and {html_path}")
    print(f"Seed : {seed}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    simulate = args.auto or args.games is not None
    use_utf8_output()

    if not simulate:
        used = [name for name in ("mode", "length", "difficulty") if getattr(args, name)]
        if used or args.no_log:
            parser.error("--mode, --length, --difficulty and --no-log only work with --auto")
        try:
            from .interactive import TerminalGame  # only the interactive game needs rich
        except ImportError:
            print("The interactive game needs the 'rich' package. From the War_Card folder, run:")
            print("    pip install -e .")
            print("Or run a simulation without it: python war.py --auto")
            return 1

        TerminalGame(seed=args.seed, log_dir=args.log_dir).run()
        return 0

    return run_simulation(args)
