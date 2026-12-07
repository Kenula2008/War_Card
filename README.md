# War Card Game

[![CI](https://github.com/Kenula2008/War_Card/actions/workflows/ci.yml/badge.svg)](https://github.com/Kenula2008/War_Card/actions/workflows/ci.yml)

A console version of the classic card game **War**, played between a Human and the Computer.
Every flip, war and result is recorded in a log saved as both `.txt` and `.html`.

Written in Python using only the standard library. It started as coursework for the Computer Programming module of my Foundation Certificate in Higher Education (see the [`v0.1-coursework`](../../tree/v0.1-coursework) tag) and is being developed into a complete, playable project.

## Features

- 54-card deck: the standard 52 cards plus a Red and a Black Joker
- Classic War rules, including repeated wars when the cards tie again
- Play 1 to 5 games in a single run, with a final score
- **Replayable games:** every log records a seed, and running with `--seed` replays that exact game
- A timestamped log of every round, saved as plain text and HTML
- Game engine kept separate from input and output, so it's easy to test and reuse
- 100+ automated tests, run on every push on Python 3.10 to 3.15 (Linux and Windows)

## Requirements

- Python 3.10 or newer
- No external packages

## How to run

From the project folder:

```bash
python war.py              # play 1 game (default)
python war.py 3            # play 3 games
python war.py 3 --seed 7   # replay the exact games from seed 7
python war.py --help       # show all options
```

`python -m war_card` works the same as `python war.py`.

The number of games must be between **1 and 5**. Anything else (no number, text, or an out-of-range number) falls back to 1 game.

Example output:

```
Game 1: Human wins the game (104 rounds)
Game 2: Computer wins the game (279 rounds)
Game 3: Computer wins the game (591 rounds)
Final score : Human 1 - 2 Computer
Logs saved to logs\[26-12-07]_[11-19]_8291.txt and logs\[26-12-07]_[11-19]_8291.html
Seed : 7
```

Logs are saved in a `logs/` folder in the folder you run the game from. They're named `[yy-mm-dd]_[HH-MM]_<random 4 digits>`.

## Rules

**Card values** (highest wins a flip):

| Card  | 2 to 10 | J  | Q  | K  | A  | Joker |
|-------|---------|----|----|----|----|-------|
| Value | 2 to 10 | 11 | 12 | 13 | 14 | 15    |

Suits don't affect the value.

**Each round**
1. The deck is shuffled and each player gets 27 cards.
2. Both players flip their top card. The higher card wins.
3. The winner puts all the cards from the round at the bottom of their deck.

**War** (when the flipped cards tie)
1. Each player places 3 cards face down and flips 1 more.
2. The higher flip wins every card on the table.
3. If they tie again, the war repeats.
4. A player who doesn't have 4 cards to fight the war loses all their remaining cards.

**Winning**
- A game ends when one player has all 54 cards.
- If a game reaches 10,000 rounds, the player holding more cards wins. Games almost never get that long, because won cards are shuffled before they go to the bottom of a deck.
- Each game starts with a new shuffle and deal.

## Sample log

```
Date : 2026-12-07
Time : 11:19:14
Seed : 7

 = = =  Game  1  = = =
##.Human vs Computer

01. K♣ vs 9♠
    Human wins the round
    Decks : Human = 28, Computer = 26
...
09. 5♦ vs 5♣
    Tie - WAR begins
    Both sides place 3 cards face down
    Reveal : 6♣ vs 3♥
    Human wins the war (10 cards)
    Decks : Human = 30, Computer = 24
...
Game over in 591 rounds
Human total cards : 0
Computer total cards : 54
War count : 33
Computer wins the game

Final score : Human 1 - 2 Computer
```

## Development

Set up a virtual environment and install the development tools (pytest, ruff):

```bash
python -m venv .venv
.venv\Scripts\activate         # Windows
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
│   ├── __init__.py   # Package version
│   ├── __main__.py   # Lets you run `python -m war_card`
│   ├── cards.py      # Card class and the 54-card deck
│   ├── game.py       # Game engine: rounds, wars and results (no printing)
│   ├── report.py     # Turns results into .txt / .html logs
│   └── cli.py        # Command-line options and running the games
├── tests/            # pytest tests for every module
├── .github/workflows/
│   └── ci.yml        # Runs lint and tests on every push / pull request
├── war.py            # Launcher: `python war.py`
├── pyproject.toml    # pytest, coverage and ruff settings
├── requirements-dev.txt
├── LICENSE
└── README.md
```

## License

Released under the [MIT License](LICENSE).
