# Changelog

All notable changes to War Card are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-07

The first public release: War is now an installable game.

### Added

- Install with `pipx install war-card` (or `pip install war-card`) and play with the `war-card` command.
- Standalone downloads for Windows, macOS and Linux on the GitHub Releases page, so no Python is needed.
- `--log-dir` chooses where match reports are saved.
- This changelog.
- Automated releases: pushing a version tag tests and builds every download, publishes to PyPI and creates the GitHub Release.

### Changed

- Match reports are saved in `Documents/War Card reports` instead of a `logs` folder wherever the game was started.
- Installing for development is now `pip install -e ".[dev]"`. `requirements.txt` and `requirements-dev.txt` were removed, so `pyproject.toml` is the only list of dependencies.

## [0.3.0] - 2026-12-07

### Added

- Interactive terminal game built with `rich`: menus, coloured cards, war animations and a live score bar.
- Tactics mode: hold three cards and choose which to play, against an Easy or a Hard (card-counting) computer.
- Game lengths: Quick (50 rounds), Standard (200 rounds) or Full.
- Styled HTML match report, saved when you choose to at the end of a match.
- Simulation options `--auto`, `--mode`, `--length`, `--difficulty` and `--no-log`.

### Changed

- Running with no arguments opens the interactive game. Give a number of games or `--auto` to simulate, as before.
- The game engine plays one round at a time, and players choose their cards through chooser functions.

### Fixed

- Crash on Windows when the output is redirected to a file or another program.

## [0.2.0] - 2026-12-07

### Added

- `--seed` replays an exact match.
- An automated test suite (pytest), linting and formatting checks (ruff), and GitHub Actions CI on Python 3.10 to 3.15, on Linux and Windows.

### Changed

- Classic War rules: won cards go to the bottom of the winner's deck and a game lasts until one player has every card, with a 10,000-round limit.
- The code is split into a `war_card` package: cards, game engine, reports and command line.
- Requires Python 3.10 or newer.

## [0.1.0] - Coursework

The original version, written for the Computer Programming module of my Foundation Certificate in Higher Education.

- Human vs Computer simulation of War with a 54-card deck (including two Jokers).
- 1 to 5 games per run, chosen on the command line.
- A log of every round, saved as text and HTML.

[1.0.0]: https://github.com/Kenula2008/War_Card/releases/tag/v1.0.0
[0.1.0]: https://github.com/Kenula2008/War_Card/tree/v0.1-coursework
