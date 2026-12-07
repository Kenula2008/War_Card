"""The interactive terminal game, drawn with the ``rich`` library.

``TerminalGame`` only talks to the player through ``self.console`` (output)
and ``self.read`` (input), so tests can drive it with scripted answers.
"""

import random
from collections.abc import Callable
from datetime import datetime
from pathlib import Path
from typing import TypeVar

from rich import box
from rich.console import Console, Group, RenderableType
from rich.markdown import Markdown
from rich.panel import Panel
from rich.table import Table
from rich.text import Text

from . import __version__
from .cards import Card
from .game import ChoiceRequest, Flip, Game, GameResult, Length, Mode, Player, Round
from .match import MAX_GAMES, MatchSettings, computer_chooser, simulate_match
from .report import default_report_dir, match_score, save_match
from .strategies import Difficulty

T = TypeVar("T")
Reader = Callable[[str], str]

HUMAN_STYLE = "bold green"
COMPUTER_STYLE = "bold dark_orange"
WAR_STYLE = "bold yellow"
SCREEN_WIDTH = 64

TITLE = """\
╦ ╦╔═╗╦═╗
║║║╠═╣╠╦╝
╚╩╝╩ ╩╩╚═"""

RULES = """\
# How to play

**Goal:** win all 54 cards — or hold the most when the round limit is reached.

**Card values:** 2–10 are face value, J = 11, Q = 12, K = 13, A = 14 and the
two Jokers = 15. Suits don't matter.

## Classic War
1. You and the computer each get 27 cards, face down.
2. Each round you both flip your top card. The higher card wins both.
3. Won cards go (shuffled) to the bottom of the winner's deck.

## Tactics
The same rules, but you hold **3 cards** and **choose** which one to play.
The computer chooses at the same time, so neither sees the other's card.
*Easy* plays random cards; *Hard* counts cards to pick the best one.

## War
When the cards tie, it's **WAR**: each player puts 3 cards face down and plays
one more. The higher card takes everything on the table. Tie again? Another war!
A player without 4 cards for a war loses all their cards.

## Game length
* **Quick** — 50 rounds  ·  **Standard** — 200 rounds
* **Full** — until one player has every card
"""


class QuitToMenu(Exception):
    """The player asked to leave the current match."""


def card_style(card: Card) -> str:
    if card.is_joker:
        return WAR_STYLE
    return "bold red" if card.suit in ("♥", "♦") else "bold"


def render_card(card: Card | None) -> Panel:
    """Draw a card as a small box. ``None`` draws a face-down card."""
    if card is None:
        lines, style = ["▒▒▒▒▒"] * 3, "blue"
    else:
        rank = "JK" if card.is_joker else card.rank
        suit = "★" if card.is_joker else card.suit
        lines, style = [f"{rank:<5}", f"{suit:^5}", f"{rank:>5}"], card_style(card)
    # justify="left" keeps the layout even when the card sits in a centred column.
    body = Text("\n".join(lines), style=style, justify="left", no_wrap=True)
    return Panel(body, box=box.ROUNDED, width=9, padding=(0, 1))


def render_table(flips: tuple[Flip, ...], war_pending: bool = False) -> Table:
    """Show the cards played this round, with the face-down cards of each war."""
    grid = Table.grid(padding=(0, 3))
    for _ in range(3):
        grid.add_column(justify="center", vertical="middle")
    grid.add_row(Text("YOU", HUMAN_STYLE), "", Text("COMPUTER", COMPUTER_STYLE))
    for index, flip in enumerate(flips):
        grid.add_row(render_card(flip.human), Text("vs", style="bold"), render_card(flip.computer))
        more_follows = index < len(flips) - 1 or war_pending
        if flip.winner is None and more_follows:
            grid.add_row(
                Text("▒▒▒ 3 face down", style="blue"),
                Text("WAR!", style=WAR_STYLE),
                Text("3 face down ▒▒▒", style="blue"),
            )
    return grid


def round_outcome(round_: Round) -> Text:
    """A one-line description of how a round ended, coloured for the winner."""
    you_won = round_.winner is Player.HUMAN
    style = HUMAN_STYLE if you_won else COMPUTER_STYLE
    if round_.forfeited_by is not None:
        if you_won:
            return Text("The computer can't fight the war — you take everything!", style)
        return Text("You can't fight the war — the computer takes everything.", style)
    if round_.wars:
        if you_won:
            return Text(f"You win the war! +{round_.cards_won} cards", style)
        return Text(f"The computer wins the war and {round_.cards_won} cards.", style)
    if you_won:
        return Text("You win the round!", style)
    return Text("The computer wins the round.", style)


def score_bar(human: int, computer: int, width: int = 30) -> Text:
    total = (human + computer) or 1
    filled = round(width * human / total)
    bar = Text()
    bar.append(f"You {human:>2} ", HUMAN_STYLE)
    bar.append("█" * filled, "green")
    bar.append("░" * (width - filled), "dark_orange")
    bar.append(f" {computer:<2} Computer", COMPUTER_STYLE)
    return bar


def player_style(player: Player | None) -> str:
    if player is Player.HUMAN:
        return HUMAN_STYLE
    if player is Player.COMPUTER:
        return COMPUTER_STYLE
    return WAR_STYLE


def winner_banner(result: GameResult) -> Text:
    if result.winner is Player.HUMAN:
        return Text("YOU WIN!", style=HUMAN_STYLE)
    if result.winner is Player.COMPUTER:
        return Text("THE COMPUTER WINS", style=COMPUTER_STYLE)
    return Text("IT'S A DRAW", style=WAR_STYLE)


def ending_reason(result: GameResult) -> str:
    if not result.hit_round_limit:
        loser = "The computer" if result.winner is Player.HUMAN else "You"
        return f"{loser} ran out of cards after {len(result.rounds)} rounds."
    return f"Round limit reached after {len(result.rounds)} rounds — most cards wins."


class TerminalGame:
    """Menus, game screens and match flow for playing in a terminal."""

    def __init__(
        self,
        console: Console | None = None,
        read: Reader | None = None,
        log_dir: Path | None = None,
        seed: int | None = None,
        clear_screen: bool = True,
    ) -> None:
        self.console = console or Console()
        self.read = read or self.console.input
        self.log_dir = log_dir if log_dir is not None else default_report_dir()
        self.clear_screen = clear_screen
        self._first_seed = seed
        # The game being played and its settings, used by the card chooser.
        self._game: Game | None = None
        self._game_number = 0
        self._settings = MatchSettings()
        self._last_round: Round | None = None

    # --- Small helpers --------------------------------------------------

    def ask(self, prompt: str) -> str:
        return self.read(prompt).strip().lower()

    def clear(self) -> None:
        if self.clear_screen:
            self.console.clear()

    def pause(self, message: str = "Press Enter to continue") -> None:
        self.read(f"[dim]{message}…[/] ")

    def confirm(self, question: str) -> bool:
        while True:
            answer = self.ask(f"{question} [bold](y/n)[/] ")
            if answer in ("y", "yes"):
                return True
            if answer in ("n", "no"):
                return False
            self.console.print("Please answer y or n.")

    def choose(self, title: str, options: list[tuple[str, T]], default: int | None = None) -> T:
        """Show a numbered list and return the value of the option picked."""
        self.console.print(f"\n[bold]{title}[/]")
        for number, (label, _) in enumerate(options, start=1):
            self.console.print(f"  [bold cyan]{number}[/]  {label}")
        hint = f" [dim](Enter = {default})[/]" if default else ""
        while True:
            answer = self.ask(f"Choose 1-{len(options)}{hint}: ")
            if not answer and default:
                return options[default - 1][1]
            if answer.isdigit() and 1 <= int(answer) <= len(options):
                return options[int(answer) - 1][1]
            self.console.print(f"[red]Please enter a number from 1 to {len(options)}.[/]")

    def new_seed(self) -> int:
        """The --seed value for the first match, then a random seed for each one after."""
        if self._first_seed is not None:
            seed, self._first_seed = self._first_seed, None
            return seed
        return random.randrange(1_000_000)

    # --- Menus ----------------------------------------------------------

    def run(self) -> None:
        """Show the main menu until the player quits."""
        try:
            while True:
                self.clear()
                self.console.print(
                    Panel(
                        Text(TITLE, style=WAR_STYLE, justify="center"),
                        subtitle=f"Human vs Computer · v{__version__}",
                        width=SCREEN_WIDTH,
                        box=box.DOUBLE,
                    )
                )
                choice = self.choose(
                    "Main menu",
                    [
                        ("Play Classic War", "classic"),
                        ("Play Tactics — choose which card to play", "tactics"),
                        ("Watch a simulated match", "simulate"),
                        ("How to play", "rules"),
                        ("Quit", "quit"),
                    ],
                )
                if choice == "quit":
                    break
                if choice == "rules":
                    self.show_rules()
                elif choice == "simulate":
                    self.run_match(self.ask_settings(mode=None), simulate=True)
                else:
                    self.run_match(self.ask_settings(mode=Mode(choice)), simulate=False)
        except (EOFError, KeyboardInterrupt):
            pass
        self.console.print("\n[bold]Thanks for playing War![/]")

    def show_rules(self) -> None:
        self.clear()
        self.console.print(Panel(Markdown(RULES), width=SCREEN_WIDTH + 8))
        self.pause("Press Enter to return to the menu")

    def ask_settings(self, mode: Mode | None) -> MatchSettings:
        if mode is None:
            mode = self.choose(
                "Which mode should the computer play?",
                [("Classic", Mode.CLASSIC), ("Tactics", Mode.TACTICS)],
                default=1,
            )
        length = self.choose(
            "How long should each game be?",
            [(length.label, length) for length in Length],
            default=1,
        )
        difficulty = Difficulty.HARD
        if mode is Mode.TACTICS:
            difficulty = self.choose(
                "Computer difficulty",
                [
                    ("Easy — plays random cards", Difficulty.EASY),
                    ("Hard — counts cards", Difficulty.HARD),
                ],
                default=2,
            )
        games = self.choose(
            "How many games in the match?",
            [(f"{n} game{'s' if n > 1 else ''}", n) for n in range(1, MAX_GAMES + 1)],
            default=1,
        )
        return MatchSettings(mode, length, difficulty, games)

    # --- A match --------------------------------------------------------

    def run_match(self, settings: MatchSettings, simulate: bool) -> None:
        seed = self.new_seed()
        started_at = datetime.now()

        if simulate:
            results = simulate_match(settings, seed)
        else:
            results = []
            rng = random.Random(seed)
            choosers = {
                Player.HUMAN: self.choose_card,
                Player.COMPUTER: computer_chooser(settings, rng),
            }
            for number in range(1, settings.games + 1):
                game = Game(rng, settings.mode, settings.length.max_rounds, choosers)
                try:
                    results.append(self.play_game(game, number, settings))
                except QuitToMenu:
                    self.console.print("\n[dim]Match abandoned.[/]")
                    self.pause("Press Enter to return to the menu")
                    return
                if number < settings.games:
                    self.pause(f"Press Enter to start game {number + 1}")

        self.show_match_summary(results, settings, seed, simulated=simulate)
        if self.confirm("Save a match report?"):
            txt_path, html_path = save_match(results, started_at, seed, settings, self.log_dir)
            # Text objects, not markup: the paths contain [ ] and \ characters.
            self.console.print(
                Text.assemble("Saved ", (str(html_path), "bold"), " and ", (str(txt_path), "bold"))
            )
        self.pause("Press Enter to return to the menu")

    def play_game(self, game: Game, number: int, settings: MatchSettings) -> GameResult:
        self._game, self._game_number, self._settings = game, number, settings
        self._last_round = None
        auto_play = False

        while not game.is_over:
            if settings.mode is Mode.CLASSIC and not auto_play:
                self.draw_screen()
                action = self.ask(
                    "[bold]Enter[/] flip  ·  [bold]a[/] auto-play to the end  ·  [bold]q[/] quit: "
                )
                if action == "q":
                    raise QuitToMenu
                auto_play = action == "a"
            # In Tactics, play_round calls self.choose_card for the player's choice.
            self._last_round = game.play_round()

        result = game.result()
        self.draw_screen()
        self.console.print(
            Panel(
                Group(
                    Text.assemble(winner_banner(result), justify="center"),
                    Text(ending_reason(result), justify="center", style="dim"),
                ),
                title=f"Game {number} over",
                width=SCREEN_WIDTH,
            )
        )
        return result

    def draw_screen(
        self, table: tuple[Flip, ...] | None = None, hand: tuple[Card, ...] = ()
    ) -> None:
        """Draw the game screen: the latest cards played, the score and your hand."""
        game, settings = self._game, self._settings
        assert game is not None
        self.clear()

        limit = "no limit" if settings.length is Length.FULL else str(game.max_rounds)
        title = (
            f"Game {self._game_number} of {settings.games} · {settings.mode.label} · "
            f"Round {len(game.rounds)} / {limit}"
        )
        parts: list[RenderableType] = []
        if table:  # a war is in progress and the player must choose a card
            parts += [render_table(table, war_pending=True), Text()]
            parts.append(Text("WAR! 3 cards each go face down.", style=WAR_STYLE))
        elif self._last_round is not None:
            parts += [render_table(self._last_round.flips), Text()]
            parts.append(round_outcome(self._last_round))
        else:
            parts.append(Text("Shuffled and dealt: 27 cards each. Good luck!", style="bold"))
        human, computer = game.cards_held(Player.HUMAN), game.cards_held(Player.COMPUTER)
        parts += [Text(), score_bar(human, computer)]
        self.console.print(Panel(Group(*parts), title=title, width=SCREEN_WIDTH))

        if hand:
            cards = Table.grid(padding=(0, 1))
            for _ in hand:
                cards.add_column(justify="center")
            cards.add_row(*(render_card(card) for card in hand))
            cards.add_row(*(Text(f"[{n}]", style="bold cyan") for n in range(1, len(hand) + 1)))
            self.console.print(Text("Your hand", style=HUMAN_STYLE))
            self.console.print(cards)

    def choose_card(self, request: ChoiceRequest) -> int:
        """The Human's chooser in Tactics mode: show the hand and ask for a card."""
        if len(request.hand) == 1:
            return 0
        self.draw_screen(table=request.table, hand=request.hand)
        action = "your war card" if request.is_war else "a card to play"
        prompt = f"Choose {action} [bold](1-{len(request.hand)})[/], or [bold]q[/] to quit: "
        while True:
            answer = self.ask(prompt)
            if answer == "q":
                raise QuitToMenu
            if answer.isdigit() and 1 <= int(answer) <= len(request.hand):
                return int(answer) - 1
            self.console.print(f"[red]Type a number from 1 to {len(request.hand)}.[/]")

    def show_match_summary(
        self,
        results: list[GameResult],
        settings: MatchSettings,
        seed: int,
        simulated: bool = False,
    ) -> None:
        human, computer = match_score(results)
        table = Table(box=box.SIMPLE_HEAD, width=SCREEN_WIDTH)
        for column in ("Game", "Winner", "Rounds", "Wars", "Final cards"):
            table.add_column(column, justify="center")
        for number, result in enumerate(results, start=1):
            table.add_row(
                str(number),
                Text(str(result.winner or "Draw"), style=player_style(result.winner)),
                str(len(result.rounds)),
                str(result.war_count),
                f"{result.human_cards} – {result.computer_cards}",
            )

        if human > computer:
            you = "The Human side wins" if simulated else "You win"
            headline = Text(f"{you} the match!", style=HUMAN_STYLE)
        elif computer > human:
            headline = Text("The computer wins the match.", style=COMPUTER_STYLE)
        else:
            headline = Text("The match is a draw.", style=WAR_STYLE)
        score = Text.assemble(
            ("Human ", HUMAN_STYLE),
            (f"{human} – {computer}", "bold"),
            (" Computer", COMPUTER_STYLE),
        )
        self.console.print(
            Panel(
                Group(
                    Text.assemble(score, justify="center"),
                    Text.assemble(headline, justify="center"),
                    table,
                    Text(f"{settings.describe()} · Seed {seed}", style="dim", justify="center"),
                ),
                title="Match summary",
                width=SCREEN_WIDTH,
            )
        )
