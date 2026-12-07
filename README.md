# War Card Game

[![CI](https://github.com/Kenula2008/War_Card/actions/workflows/ci.yml/badge.svg)](https://github.com/Kenula2008/War_Card/actions/workflows/ci.yml)

The card game **War** in your terminal: you against the computer, with coloured cards, a live score and a styled match report at the end.

There are two ways to play: **Classic War**, the traditional game of chance, and **Tactics**, where you hold three cards and choose which one to play against a computer that counts cards.

It started as coursework for the Computer Programming module of my Foundation Certificate in Higher Education. See the [`v0.1-coursework`](../../tree/v0.1-coursework) tag for the original version.

```
╭───────── Game 1 of 1 · Classic · Round 9 / no limit ─────────╮
│       YOU                   COMPUTER                         │
│ ╭───────╮                ╭───────╮                           │
│ │ 5     │                │ 5     │                           │
│ │   ♦   │          vs    │   ♣   │                           │
│ │     5 │                │     5 │                           │
│ ╰───────╯                ╰───────╯                           │
│ ▒▒▒ 3 face down   WAR!   3 face down ▒▒▒                     │
│ ╭───────╮                ╭───────╮                           │
│ │ 6     │                │ 3     │                           │
│ │   ♣   │          vs    │   ♥   │                           │
│ │     6 │                │     3 │                           │
│ ╰───────╯                ╰───────╯                           │
│                                                              │
│ You win the war! +10 cards                                   │
│                                                              │
│ You 30 █████████████████░░░░░░░░░░░░░ 24 Computer            │
╰──────────────────────────────────────────────────────────────╯
Enter flip  ·  a auto-play to the end  ·  q quit:
```

## Features

- **Two modes:**
  - **Classic War:** flip and see who wins.
  - **Tactics:** choose a card from a hand of three, against an *Easy* or *Hard* computer.
- **Choose the length:** Quick (50 rounds), Standard (200) or Full (until one player has every card).
- **Matches of 1 to 5 games**, with a final score.
- **Coloured cards** drawn in the terminal, war animations and a live score bar, using [rich](https://github.com/Textualize/rich).
- **Match reports:** at the end of a match you can save a styled HTML report and a plain-text log of every round.
- **Replayable matches:** every match has a seed, and `--seed` replays it exactly.
- **Simulation mode:** `--auto` plays whole matches with no input, like the original coursework.
- **Clean design:** the game engine never prints anything, so the same engine drives the terminal game, the simulations and the tests.
- **170+ automated tests**, run on every push on Python 3.10 to 3.15, on Linux and Windows.

## Requirements

- Python 3.10 or newer
- The [`rich`](https://pypi.org/project/rich/) package, for the interactive game

## Getting started

```bash
git clone https://github.com/Kenula2008/War_Card.git
cd War_Card
pip install -r requirements.txt
python war.py
```

Use the menu to play Classic or Tactics, watch a simulated match, or read the rules.

**Controls**

| Mode    | What to type                                                       |
|---------|--------------------------------------------------------------------|
| Classic | `Enter` flip the next card · `a` auto-play to the end · `q` quit   |
| Tactics | `1`, `2` or `3` play that card from your hand · `q` quit           |

At the end of a match you'll be asked whether to save a report. Reports go in a `logs/` folder in the folder you run the game from.

> **Tip:** use a terminal with Unicode support, such as Windows Terminal, the VS Code terminal, macOS Terminal or any Linux terminal. Everything else is handled automatically.

## Simulation mode

Play whole matches automatically, with no menus. This is how the original coursework version worked, and it doesn't need `rich`.

```bash
python war.py 3                       # simulate 3 games of Classic War
python war.py --auto                  # simulate 1 game
python war.py 3 --seed 7              # replay the exact match from seed 7
python war.py --auto 5 --mode tactics --length standard --difficulty easy
python war.py --auto --no-log         # don't save the log files
python war.py --help                  # all options
```

```
Game 1: Human wins the game (104 rounds)
Game 2: Computer wins the game (279 rounds)
Game 3: Computer wins the game (591 rounds)
Final score : Human 1 - 2 Computer
Logs saved to logs\[26-12-07]_[11-19]_8291.txt and logs\[26-12-07]_[11-19]_8291.html
Seed : 7
```

In Tactics simulations, the Human side plays the Hard strategy.

## Rules

**Card values** (highest wins):

| Card  | 2 to 10 | J  | Q  | K  | A  | Joker |
|-------|---------|----|----|----|----|-------|
| Value | 2 to 10 | 11 | 12 | 13 | 14 | 15    |

Suits don't affect the value.

**Classic War**
1. The deck of 54 cards (including 2 Jokers) is shuffled and each player gets 27.
2. Each round both players flip their top card. The higher card wins.
3. The winner puts all the cards from the round, shuffled, at the bottom of their deck.

**Tactics** follows the same rules, but each player holds a **hand of 3 cards** drawn from the top of their deck and **chooses** which card to play. Both players choose at the same time.
- The **Easy** computer plays a random card.
- The **Hard** computer counts cards. All 54 cards always belong to one of the two players, so it knows which cards you hold, though not which are in your hand. It plays its weakest card that beats at least half of yours, saves its best cards, and throws away its weakest card when nothing is likely to win.

**War** (when the cards tie)
1. Each player places 3 cards face down and plays 1 more. In Tactics, you choose that card.
2. The higher card wins every card on the table.
3. If they tie again, the war repeats.
4. A player who doesn't have 4 cards to fight the war loses all their remaining cards.

**Winning**
- A game ends when one player has all 54 cards.
- If the round limit is reached first, the player holding more cards wins. Equal cards means a draw.
- Each game in a match starts with a new shuffle and deal.

## Development

Set up a virtual environment and install the development tools (pytest, ruff, plus rich):

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
source .venv/bin/activate         # macOS / Linux
pip install -r requirements-dev.txt
```

Then:

```bash
pytest                 # run the tests
pytest --cov           # run the tests with a coverage report
ruff check .           # look for bugs and style problems
ruff format .          # format the code
```

Every push and pull request runs the same checks on GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Project structure

```
War_Card/
├── war_card/
│   ├── __init__.py      # Package version
│   ├── __main__.py      # Lets you run `python -m war_card`
│   ├── cards.py         # Card class and the 54-card deck
│   ├── game.py          # Game engine: hands, rounds, wars and results (no printing)
│   ├── strategies.py    # How the computer chooses cards in Tactics (Easy / Hard)
│   ├── match.py         # Match settings and automatic simulations
│   ├── report.py        # Text log and styled HTML match report
│   ├── interactive.py   # The terminal game: menus, cards and score (rich)
│   └── cli.py           # Command-line options
├── tests/               # pytest tests for every module
├── .github/workflows/
│   └── ci.yml           # Runs lint and tests on every push / pull request
├── war.py               # Launcher: `python war.py`
├── pyproject.toml       # pytest, coverage and ruff settings
├── requirements.txt     # What the game needs (rich)
├── requirements-dev.txt # What development needs (pytest, ruff)
├── LICENSE
└── README.md
```

## License

Released under the [MIT License](LICENSE).
