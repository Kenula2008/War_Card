"""Checks that keep a release consistent."""

from pathlib import Path

from war_card import __version__

ROOT = Path(__file__).resolve().parent.parent


def test_version_looks_like_semver():
    major, minor, patch = __version__.split(".")
    assert major.isdigit() and minor.isdigit() and patch.isdigit()


def test_changelog_describes_this_version():
    # The release workflow copies this section into the GitHub Release notes.
    changelog = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
    assert f"## [{__version__}]" in changelog
