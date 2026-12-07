"""Command-line entry point: reads the options, plays the games, saves the log."""

import argparse
import random
from datetime import datetime
from pathlib import Path

from .game import play_game
from .report import format_log, game_winner_text, match_summary, save_log

MIN_GAMES = 1
MAX_GAMES = 5
DEFAULT_GAMES = 1
LOG_DIR = Path("logs")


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
        prog="war_card",
        description="Play the War card game: Human vs Computer.",
    )
    parser.add_argument(
        "games",
        nargs="?",
        help=f"number of games to play ({MIN_GAMES}-{MAX_GAMES}, default {DEFAULT_GAMES})",
    )
    parser.add_argument(
        "--seed",
        type=int,
        help="replay an exact game by using the same seed (shown in every log)",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    count = parse_game_count(args.games)
    seed = args.seed if args.seed is not None else random.randrange(1_000_000)

    rng = random.Random(seed)
    started_at = datetime.now()
    results = [play_game(rng) for _ in range(count)]

    for number, result in enumerate(results, start=1):
        print(f"Game {number}: {game_winner_text(result)} ({len(result.rounds)} rounds)")
    if count > 1:
        print(match_summary(results))

    txt_path, html_path = save_log(format_log(results, started_at, seed), LOG_DIR, started_at)
    print(f"Logs saved to {txt_path} and {html_path}")
    print(f"Seed : {seed}")
    return 0
