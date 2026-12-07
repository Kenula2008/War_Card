"""Turns game results into readable logs and saves them as .txt and .html."""

import html
import random
from datetime import datetime
from pathlib import Path

from .game import GameResult, Player, Round


def format_round(round_: Round) -> list[str]:
    """Describe one round, line by line."""
    first, *reveals = round_.flips
    lines = [f"{round_.number:02d}. {first.human} vs {first.computer}"]

    if first.winner is not None:
        lines.append(f"    {first.winner} wins the round")
    else:
        lines.append("    Tie - WAR begins")
        for reveal in reveals:
            lines.append("    Both sides place 3 cards face down")
            lines.append(f"    Reveal : {reveal.human} vs {reveal.computer}")
            if reveal.winner is None:
                lines.append("    Another tie - the war continues")
        if round_.forfeited_by is not None:
            lines.append(
                f"    {round_.forfeited_by} can't continue the war. "
                f"{round_.winner} takes everything"
            )
        else:
            lines.append(f"    {round_.winner} wins the war ({round_.cards_won} cards)")

    lines.append(
        f"    Decks : Human = {round_.human_cards}, Computer = {round_.computer_cards}"
    )
    return lines


def format_game(game_number: int, result: GameResult) -> list[str]:
    """Describe a whole game: every round, then the totals and the winner."""
    lines = [f" = = =  Game  {game_number}  = = =", "##.Human vs Computer", ""]
    for round_ in result.rounds:
        lines += format_round(round_)

    lines.append("")
    if result.hit_round_limit:
        lines.append(f"Round limit reached after {len(result.rounds)} rounds")
    else:
        lines.append(f"Game over in {len(result.rounds)} rounds")
    lines.append(f"Human total cards : {result.human_cards}")
    lines.append(f"Computer total cards : {result.computer_cards}")
    lines.append(f"War count : {result.war_count}")
    lines.append(game_winner_text(result))
    lines += ["", ""]
    return lines


def game_winner_text(result: GameResult) -> str:
    if result.winner is None:
        return "Game is a tie"
    return f"{result.winner} wins the game"


def match_summary(results: list[GameResult]) -> str:
    """One line with the overall score, e.g. 'Human 2 - 1 Computer'."""
    human = sum(1 for r in results if r.winner is Player.HUMAN)
    computer = sum(1 for r in results if r.winner is Player.COMPUTER)
    return f"Final score : Human {human} - {computer} Computer"


def format_log(results: list[GameResult], started_at: datetime, seed: int) -> str:
    """Build the full log text for a run of one or more games."""
    lines = [
        f"Date : {started_at.date()}",
        f"Time : {started_at.strftime('%H:%M:%S')}",
        f"Seed : {seed}",
        "",
    ]
    for number, result in enumerate(results, start=1):
        lines += format_game(number, result)
    lines.append(match_summary(results))
    return "\n".join(lines) + "\n"


def to_html(text: str) -> str:
    return (
        '<!DOCTYPE html>\n<html><head><meta charset="utf-8">'
        "<title>War Card Game Log</title></head>\n"
        f"<body><pre>{html.escape(text)}</pre></body></html>\n"
    )


def save_log(text: str, directory: Path, started_at: datetime) -> tuple[Path, Path]:
    """Write the log as .txt and .html files and return both paths.

    Files are named ``[yy-mm-dd]_[HH-MM]_NNNN`` with a random 4-digit suffix
    so that several runs in the same minute don't overwrite each other.
    """
    directory.mkdir(parents=True, exist_ok=True)
    suffix = random.randint(1000, 9999)
    stem = f"[{started_at.strftime('%y-%m-%d')}]_[{started_at.strftime('%H-%M')}]_{suffix}"

    txt_path = directory / f"{stem}.txt"
    html_path = directory / f"{stem}.html"
    txt_path.write_text(text, encoding="utf-8")
    html_path.write_text(to_html(text), encoding="utf-8")
    return txt_path, html_path
