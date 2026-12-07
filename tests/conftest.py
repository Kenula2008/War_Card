import pytest

from war_card import report


@pytest.fixture(autouse=True)
def documents(tmp_path, monkeypatch):
    """Point the Documents folder at a temporary folder in every test.

    Reports are saved in Documents by default, and tests must never write
    files into the real one.
    """
    folder = tmp_path / "Documents"
    monkeypatch.setattr(report, "documents_dir", lambda: folder)
    return folder
