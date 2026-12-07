"""The shared fixture that the web version's TypeScript engine is tested against."""

import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_generator():
    spec = importlib.util.spec_from_file_location(
        "make_parity_cases", ROOT / "scripts" / "make_parity_cases.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_parity_fixture_is_up_to_date():
    generator = load_generator()
    stored = generator.OUTPUT.read_text(encoding="utf-8")
    assert stored == generator.render(), (
        "The Python engine no longer matches shared/engine-parity.json. If the change "
        "was intended, run: python scripts/make_parity_cases.py (and update the web engine)."
    )


def test_fixture_contains_the_known_seed_7_games():
    generator = load_generator()
    classic = generator.build()["matches"][0]
    assert classic["seed"] == 7
    assert [len(game["rounds"]) for game in classic["games"]] == [104, 279, 591]
