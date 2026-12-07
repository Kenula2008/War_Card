"""Launcher so `python war.py` keeps working. Same as `python -m war_card`."""

import sys

from war_card.cli import main

if __name__ == "__main__":
    sys.exit(main())
