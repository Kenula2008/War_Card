# War Card Game

[![CI](https://github.com/Kenula2008/War_Card/actions/workflows/ci.yml/badge.svg)](https://github.com/Kenula2008/War_Card/actions/workflows/ci.yml)
[![PyPI](https://img.shields.io/pypi/v/war-card)](https://pypi.org/project/war-card/)
[![Python](https://img.shields.io/pypi/pyversions/war-card)](https://pypi.org/project/war-card/)
[![Website](https://github.com/Kenula2008/War_Card/actions/workflows/pages.yml/badge.svg)](https://kenula2008.github.io/War_Card/)

**▶ Play in your browser: [kenula2008.github.io/War_Card](https://kenula2008.github.io/War_Card/)**

The card game **War**, you against the computer: in your terminal with coloured cards, a live score and a styled match report, or in your browser as an installable app.

There are two ways to play: **Classic War**, the traditional game of chance, and **Tactics**, where you hold three cards and choose which one to play against a computer that counts cards.

It started as coursework for the Computer Programming module of my Foundation Certificate in Higher Education. See the [`v0.1-coursework`](https://github.com/Kenula2008/War_Card/tree/v0.1-coursework) tag for the original version, and the [changelog](https://github.com/Kenula2008/War_Card/blob/main/CHANGELOG.md) for how it grew.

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
- **Easy to install:** `pipx install war-card`, or download a single program file for Windows, macOS or Linux.
- **170+ automated tests**, run on every push on Python 3.10 to 3.15, on Linux and Windows.

## Web version

The browser version at **[kenula2008.github.io/War_Card](https://kenula2008.github.io/War_Card/)** has everything the terminal game has, plus:

- Animated cards and wars, sound effects and three play speeds
- Stats and match history saved on your device, with downloadable match reports
- Install it as an app on a phone or computer, and play offline
- Full keyboard controls, screen reader support and a reduced-motion mode

It's built with React and TypeScript (in [`web/`](https://github.com/Kenula2008/War_Card/tree/main/web)). The game engine was ported to TypeScript, **including Python's random number generator**, so a seed deals exactly the same cards in both versions: a Classic match on the website can be replayed with `war-card --auto`. Shared test cases in [`shared/engine-parity.json`](https://github.com/Kenula2008/War_Card/blob/main/shared/engine-parity.json), 1,711 rounds recorded from the Python engine, prove the two engines play identically.

## Install the terminal version

### Option 1: download and play (no Python needed)

Download the file for your computer from the [latest release](https://github.com/Kenula2008/War_Card/releases/latest).

- **Windows:** `war-card-<version>-windows-x64.exe`. Double-click it to play.
  The file isn't code-signed, so Windows SmartScreen may say *"Windows protected your PC"*. Click **More info**, then **Run anyway**.
- **macOS (Apple silicon):** `war-card-<version>-macos-arm64.tar.gz`. Double-click it to unpack, then in Terminal:
  ```bash
  xattr -d com.apple.quarantine war-card   # allow an unsigned program, once
  ./war-card
  ```
- **Linux (x64):** `war-card-<version>-linux-x64.tar.gz`
  ```bash
  tar -xzf war-card-*-linux-x64.tar.gz
  ./war-card
  ```

### Option 2: install with Python (3.10 or newer)

```bash
pipx install war-card     # or: pip install war-card
war-card
```

[pipx](https://pipx.pypa.io/) installs command-line programs in their own environment, so they don't clash with anything else. Update later with `pipx upgrade war-card`.

### Option 3: run from the source code

```bash
git clone https://github.com/Kenula2008/War_Card.git
cd War_Card
pip install -e .
python war.py             # or: war-card
```

## Play

Run `war-card` and use the menu to play Classic or Tactics, watch a simulated match, or read the rules.

**Controls**

| Mode    | What to type                                                       |
|---------|--------------------------------------------------------------------|
| Classic | `Enter` flip the next card · `a` auto-play to the end · `q` quit   |
| Tactics | `1`, `2` or `3` play that card from your hand · `q` quit           |

At the end of a match you'll be asked whether to save a report. Reports are saved in **Documents/War Card reports**, and the game shows the full path. To use another folder, start the game with `war-card --log-dir <folder>`.

> **Tip:** use a terminal with Unicode support, such as Windows Terminal, the VS Code terminal, macOS Terminal or any Linux terminal. Everything else is handled automatically.

## Simulation mode

Play whole matches automatically, with no menus. This is how the original coursework version worked.

```bash
war-card 3                       # simulate 3 games of Classic War
war-card --auto                  # simulate 1 game
war-card 3 --seed 7              # replay the exact match from seed 7
war-card --auto 5 --mode tactics --length standard --difficulty easy
war-card --auto --no-log         # don't save the log files
war-card --auto --log-dir logs   # save the logs in another folder
war-card --help                  # all options
```

From the source code, `python war.py` works the same as `war-card`.

```
Game 1: Human wins the game (104 rounds)
Game 2: Computer wins the game (279 rounds)
Game 3: Computer wins the game (591 rounds)
Final score : Human 1 - 2 Computer
Logs saved to C:\Users\you\Documents\War Card reports\[26-12-07]_[11-19]_8291.txt and ...\[26-12-07]_[11-19]_8291.html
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

Set up a virtual environment and install the game in editable mode with the development tools (pytest, ruff):

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
source .venv/bin/activate         # macOS / Linux
pip install -e ".[dev]"
```

Editable mode (`-e`) means the `war-card` command runs your working copy, so code changes take effect immediately.

Then:

```bash
pytest                 # run the tests
pytest --cov           # run the tests with a coverage report
ruff check .           # look for bugs and style problems
ruff format .          # format the code
```

### Web version

Needs Node.js 24 or newer.

```bash
cd web
npm install
npm run dev            # http://localhost:5173/War_Card/
npm test               # unit and component tests (Vitest)
npm run lint           # oxlint
npm run typecheck      # TypeScript
npm run build          # production build in web/dist
npm run e2e            # end-to-end tests in a real browser (Playwright, after a build)
```

The first `npm run e2e` needs a browser: `npx playwright install chromium`, or use an installed one with `PW_CHANNEL=msedge npm run e2e`.

If you change the Python game rules, regenerate the shared test cases with `python scripts/make_parity_cases.py`, then make the TypeScript engine match them.

Pushes to `main` that change `web/` deploy the site to GitHub Pages ([`pages.yml`](https://github.com/Kenula2008/War_Card/blob/main/.github/workflows/pages.yml)).

### Continuous integration

Every push and pull request runs the same checks on GitHub Actions ([`ci.yml`](https://github.com/Kenula2008/War_Card/blob/main/.github/workflows/ci.yml)). CI also builds the package and installs it in a clean environment.

### Releasing a new version

1. Update `__version__` in `war_card/__init__.py` and add a section for it to `CHANGELOG.md`.
2. Merge to `main`, then tag and push:
   ```bash
   git tag v1.1.0
   git push origin v1.1.0
   ```

The [release workflow](https://github.com/Kenula2008/War_Card/blob/main/.github/workflows/release.yml) then runs every test, builds the Python package and the Windows, macOS and Linux programs, tries each one, publishes to [PyPI](https://pypi.org/project/war-card/) and creates the GitHub Release with the changelog as its notes. Running the workflow by hand from the Actions tab only builds the files, to try them before a release.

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
│   └── cli.py           # Command-line options and the `war-card` command
├── tests/               # pytest tests for every module
├── web/                 # The browser version (React + TypeScript)
│   ├── src/engine/      # The game engine, ported from Python
│   ├── src/pages/       # Home, Play, Stats, Rules, Story
│   └── e2e/             # End-to-end tests (Playwright)
├── shared/
│   └── engine-parity.json  # Rounds both engines must play identically
├── scripts/
│   └── make_parity_cases.py  # Records engine-parity.json from the Python engine
├── .github/workflows/
│   ├── ci.yml           # Python and web checks on every push / pull request
│   ├── release.yml      # Builds and publishes a release when a version tag is pushed
│   └── pages.yml        # Deploys the website to GitHub Pages
├── war.py               # Launcher: `python war.py`
├── pyproject.toml       # Package details, dependencies, and pytest / coverage / ruff settings
├── CHANGELOG.md         # What changed in each version
├── LICENSE
└── README.md
```

## License

Released under the [MIT License](https://github.com/Kenula2008/War_Card/blob/main/LICENSE).
