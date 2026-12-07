"""Turns game results into a text log and a styled HTML match report."""

import html
import random
from datetime import datetime
from pathlib import Path

from .cards import Card
from .game import GameResult, Player, Round
from .match import MatchSettings

# --- Text log --------------------------------------------------------------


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

    lines.append(f"    Decks : Human = {round_.human_cards}, Computer = {round_.computer_cards}")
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


def match_score(results: list[GameResult]) -> tuple[int, int]:
    """Games won by (Human, Computer)."""
    human = sum(1 for r in results if r.winner is Player.HUMAN)
    computer = sum(1 for r in results if r.winner is Player.COMPUTER)
    return human, computer


def match_summary(results: list[GameResult]) -> str:
    """One line with the overall score, e.g. 'Human 2 - 1 Computer'."""
    human, computer = match_score(results)
    return f"Final score : Human {human} - {computer} Computer"


def format_log(
    results: list[GameResult],
    started_at: datetime,
    seed: int,
    settings: MatchSettings | None = None,
) -> str:
    """Build the full log text for a match of one or more games."""
    settings = settings or MatchSettings(games=len(results))
    lines = [
        f"Date : {started_at.date()}",
        f"Time : {started_at.strftime('%H:%M:%S')}",
        f"Seed : {seed}",
        f"Mode : {settings.describe()}",
        "",
    ]
    for number, result in enumerate(results, start=1):
        lines += format_game(number, result)
    lines.append(match_summary(results))
    return "\n".join(lines) + "\n"


# --- HTML report -----------------------------------------------------------

STYLE = """
:root { --bg:#0f172a; --panel:#1e293b; --line:#334155; --text:#e2e8f0; --muted:#94a3b8;
        --human:#22c55e; --computer:#f97316; --war:#facc15; --red:#ef4444; }
* { box-sizing: border-box; }
body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
       background:var(--bg); color:var(--text); line-height:1.5; }
main { max-width: 960px; margin: 0 auto; padding: 32px 20px 64px; }
h1 { margin:0; font-size:2rem; } h2 { margin:0 0 12px; font-size:1.3rem; }
.muted { color:var(--muted); }
.score { display:flex; gap:16px; align-items:center; justify-content:center;
         font-size:2.4rem; font-weight:700; margin:24px 0; }
.human { color:var(--human); } .computer { color:var(--computer); }
.panel { background:var(--panel); border:1px solid var(--line); border-radius:12px;
         padding:20px; margin:20px 0; }
.stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:12px; }
.stat { background:var(--bg); border-radius:8px; padding:12px; }
.stat b { display:block; font-size:1.4rem; }
.bar { display:flex; height:10px; border-radius:5px; overflow:hidden; margin-top:12px; }
.bar .h { background:var(--human); } .bar .c { background:var(--computer); }
table { width:100%; border-collapse:collapse; font-variant-numeric:tabular-nums; }
td, th { padding:6px 8px; border-bottom:1px solid var(--line); text-align:left; }
tr.war td { background:rgba(250,204,21,.08); }
.card { display:inline-block; min-width:3.2em; padding:1px 6px; border-radius:5px;
        background:#f8fafc; color:#0f172a; font-weight:700; text-align:center; }
.card.red { color:var(--red); } .card.joker { background:var(--war); }
.tag { font-size:.8rem; font-weight:700; color:var(--war); }
details summary { cursor:pointer; color:var(--muted); margin-top:8px; }
footer { text-align:center; margin-top:40px; }
"""


def _card_html(card: Card) -> str:
    classes = ["card"]
    if card.suit in ("♥", "♦") or card.suit == "Red":
        classes.append("red")
    if card.is_joker:
        classes.append("joker")
    label = f"{card.suit[0]}★" if card.is_joker else str(card)
    return f'<span class="{" ".join(classes)}" title="{html.escape(str(card))}">{label}</span>'


def _player_html(player: Player | None) -> str:
    if player is None:
        return "Tie"
    return f'<span class="{player.name.lower()}">{player}</span>'


def _round_row(round_: Round) -> str:
    flips = " &nbsp;→&nbsp; ".join(
        f"{_card_html(f.human)} vs {_card_html(f.computer)}" for f in round_.flips
    )
    note = ""
    if round_.wars:
        label = "WAR" if round_.wars == 1 else f"WAR ×{round_.wars}"
        note = f' <span class="tag">{label}</span>'
    if round_.forfeited_by is not None:
        note += f' <span class="muted">({round_.forfeited_by} ran out of cards)</span>'
    css = ' class="war"' if round_.wars else ""
    return (
        f"<tr{css}><td>{round_.number}</td><td>{flips}{note}</td>"
        f"<td>{_player_html(round_.winner)}</td><td>{round_.cards_won}</td>"
        f"<td>{round_.human_cards} – {round_.computer_cards}</td></tr>"
    )


def _game_section(number: int, result: GameResult) -> str:
    total = (result.human_cards + result.computer_cards) or 1
    human_pct = 100 * result.human_cards / total
    ending = "Round limit reached" if result.hit_round_limit else "Played to the end"
    biggest = result.biggest_round
    biggest_text = f"{biggest.cards_won} cards (round {biggest.number})" if biggest else "—"
    rows = "\n".join(_round_row(r) for r in result.rounds)
    return f"""
<section class="panel">
  <h2>Game {number} — {_player_html(result.winner)}{"" if result.winner is None else " wins"}</h2>
  <div class="stats">
    <div class="stat"><span class="muted">Rounds</span><b>{len(result.rounds)}</b></div>
    <div class="stat"><span class="muted">Wars</span><b>{result.war_count}</b></div>
    <div class="stat"><span class="muted">Final cards</span>
      <b><span class="human">{result.human_cards}</span> –
         <span class="computer">{result.computer_cards}</span></b></div>
    <div class="stat"><span class="muted">Biggest win</span><b>{biggest_text}</b></div>
  </div>
  <div class="bar"><div class="h" style="width:{human_pct:.1f}%"></div>
    <div class="c" style="width:{100 - human_pct:.1f}%"></div></div>
  <p class="muted">{ending}.</p>
  <details><summary>Show all {len(result.rounds)} rounds</summary>
    <table>
      <thead><tr><th>#</th><th>Cards (Human vs Computer)</th><th>Winner</th><th>Won</th>
        <th>Cards after</th></tr></thead>
      <tbody>
{rows}
      </tbody>
    </table>
  </details>
</section>"""


def format_html(
    results: list[GameResult],
    started_at: datetime,
    seed: int,
    settings: MatchSettings | None = None,
) -> str:
    """Build a styled, self-contained HTML match report."""
    settings = settings or MatchSettings(games=len(results))
    human, computer = match_score(results)
    if human > computer:
        headline = '<span class="human">Human wins the match!</span>'
    elif computer > human:
        headline = '<span class="computer">Computer wins the match!</span>'
    else:
        headline = "The match is a draw"
    games = "\n".join(_game_section(n, r) for n, r in enumerate(results, start=1))
    when = started_at.strftime("%d %B %Y, %H:%M")
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>War Card Game — Match Report</title>
<style>{STYLE}</style>
</head>
<body>
<main>
  <h1>War Card Game — Match Report</h1>
  <p class="muted">{html.escape(when)} · {html.escape(settings.describe())} · Seed {seed}</p>
  <div class="score"><span class="human">Human {human}</span><span class="muted">–</span>
    <span class="computer">{computer} Computer</span></div>
  <p style="text-align:center;font-size:1.2rem">{headline}</p>
{games}
  <footer class="muted">Replay this match with <code>--seed {seed}</code></footer>
</main>
</body>
</html>
"""


# --- Saving ----------------------------------------------------------------

REPORT_FOLDER = "War Card reports"


def documents_dir() -> Path:
    """The user's Documents folder.

    platformdirs finds the real one, which on Windows may have been moved,
    for example into OneDrive. Without it, fall back to ~/Documents.
    """
    try:
        from platformdirs import user_documents_dir
    except ImportError:
        return Path.home() / "Documents"
    return Path(user_documents_dir())


def default_report_dir() -> Path:
    """Where match reports are saved unless the player chooses a folder."""
    return documents_dir() / REPORT_FOLDER


def save_log(text: str, page: str, directory: Path, started_at: datetime) -> tuple[Path, Path]:
    """Write the text log and HTML report and return both paths.

    Files are named ``[yy-mm-dd]_[HH-MM]_NNNN`` with a random 4-digit suffix
    so that several matches in the same minute don't overwrite each other.
    """
    directory.mkdir(parents=True, exist_ok=True)
    suffix = random.randint(1000, 9999)
    stem = f"[{started_at.strftime('%y-%m-%d')}]_[{started_at.strftime('%H-%M')}]_{suffix}"

    txt_path = directory / f"{stem}.txt"
    html_path = directory / f"{stem}.html"
    txt_path.write_text(text, encoding="utf-8")
    html_path.write_text(page, encoding="utf-8")
    return txt_path, html_path


def save_match(
    results: list[GameResult],
    started_at: datetime,
    seed: int,
    settings: MatchSettings,
    directory: Path,
) -> tuple[Path, Path]:
    """Save a match as both a text log and an HTML report."""
    return save_log(
        format_log(results, started_at, seed, settings),
        format_html(results, started_at, seed, settings),
        directory,
        started_at,
    )
