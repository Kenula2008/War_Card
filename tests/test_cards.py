from collections import Counter

import pytest

from war_card.cards import JOKER_VALUE, RANKS, SUITS, Card, create_deck


def test_deck_has_54_unique_cards():
    deck = create_deck()
    assert len(deck) == 54
    assert len(set(deck)) == 54


def test_deck_has_four_of_each_rank_and_two_jokers():
    counts = Counter(card.rank for card in create_deck())
    assert all(counts[rank] == len(SUITS) for rank in RANKS)
    assert counts["Joker"] == 2


@pytest.mark.parametrize(
    ("rank", "value"),
    [("2", 2), ("10", 10), ("J", 11), ("Q", 12), ("K", 13), ("A", 14)],
)
def test_card_values(rank, value):
    assert {card.value for card in create_deck() if card.rank == rank} == {value}


def test_jokers_beat_every_other_card():
    deck = create_deck()
    jokers = [card for card in deck if card.is_joker]
    others = [card for card in deck if not card.is_joker]
    assert [joker.value for joker in jokers] == [JOKER_VALUE, JOKER_VALUE]
    assert all(card.value < JOKER_VALUE for card in others)


def test_card_display():
    assert str(Card("K", "♦", 13)) == "K♦"
    assert str(Card("10", "♣", 10)) == "10♣"
    assert str(Card("Joker", "Red", 15)) == "Red Joker"


def test_cards_cannot_be_changed():
    card = Card("A", "♠", 14)
    with pytest.raises(AttributeError):
        card.value = 2  # type: ignore[misc]
