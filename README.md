# War Card Game

A console simulation of the classic card game **War**, played between a Human and the Computer.
Every flip, war and result is recorded in a log file saved as both `.txt` and `.html`.

Built in Python with only the standard library, as coursework for the Computer Programming module of my Foundation Certificate in Higher Education.

## Features

- 54-card deck: the standard 52 cards plus 2 Jokers, shuffled and split 27 / 27
- Play 1 to 5 games in a single run, chosen from the command line
- Full **war** handling, including repeated wars when cards tie again
- A timestamped log of every round, saved as plain text and HTML
- Game logic (`module.py`) kept separate from input and logging (`war.py`)

## Requirements

- Python 3.6 or newer
- No external packages

## How to run

```bash
python war.py        # plays 1 game (default)
python war.py 3      # plays 3 games
```

The number of games must be between **1 and 5**. Anything else (no argument, text, or an out-of-range number) falls back to 1 game.

When the run finishes, the console shows where the logs were saved:

```
Logs saved to .../logs/[26-12-07]_[10-53]_7433.txt and .../logs/[26-12-07]_[10-53]_7433.html
```

Log files are named `[yy-mm-dd]_[HH-MM]_<random 4 digits>` and saved in a `logs/` folder next to the script.

## Rules

**Card values** (highest wins a flip):

| Card | 2 to 10 | J | Q | K | A | Joker |
|------|---------|----|----|----|----|-------|
| Value | 2 to 10 | 11 | 12 | 13 | 14 | 15 |

Suits don't affect the value.

**Each round**
1. Both players flip the top card of their active deck.
2. The higher card wins both cards, which go to that player's won pile.
3. If the cards tie, a **war** begins.

**War**
1. Each player places 3 cards face down and turns 1 card face up.
2. The higher face-up card wins every card in the pot.
3. If they tie again, the war repeats.
4. A player with fewer than 4 cards left can't continue the war, so the opponent takes the pot and all of that player's remaining cards.

**End of a game**
- A game ends when either player's active deck runs out.
- The player with more total cards (active deck plus won pile) wins the game.
- If more games are left, each player's cards are reshuffled into a new deck and the next game starts. The run stops early if a player has no cards left.

## Sample log

```
Date : 2026-12-07
Time : 10:53:56

 = = =  Game  1  = = =
##.Human vs Computer

01. 10♥ vs K♦
    Computer wins the round
    Decks : Human = 26, Computer = 26
02. Q♠ vs A♣
    Computer wins the round
    Decks : Human = 25, Computer = 25
...
    Decks : Human = 0, Computer = 0

Game over in 23 rounds
Human total cards : 26
Computer total cards : 28
War count : 1
Computer wins the game
```

## Project structure

```
War_Card/
├── war.py       # Entry point: reads the game count, runs the games, writes the logs
├── module.py    # Game logic: deck creation, dealing, rounds and war handling
├── logs/        # Created on first run (ignored by git)
├── LICENSE
└── README.md
```

## License

Released under the [MIT License](LICENSE).
