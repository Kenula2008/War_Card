// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { simulateMatch, type MatchSettings } from '../engine/match';
import { formatHtml, reportFileName } from '../engine/report';
import { MatchSession, replayMatch } from './MatchSession';

const classic: MatchSettings = { mode: 'classic', length: 'full', difficulty: 'hard', games: 3 };
const tactics: MatchSettings = { mode: 'tactics', length: 'quick', difficulty: 'easy', games: 2 };

/** Play a Tactics session like a person would, choosing with the Hard strategy. */
function playTactics(session: MatchSession) {
  while (session.getSnapshot().phase !== 'match-over') {
    const snap = session.getSnapshot();
    if (snap.phase === 'game-over') {
      session.nextGame();
      continue;
    }
    // The session doesn't expose opponent cards, so pick by value: highest in a war, else lowest.
    const values = snap.hand.map((c) => c.value);
    const pick = snap.warPending
      ? values.indexOf(Math.max(...values))
      : values.indexOf(Math.min(...values));
    session.play(pick);
  }
}

describe('MatchSession', () => {
  it('plays the same Classic match as the simulation for the same seed', () => {
    const session = new MatchSession(classic, 7);
    session.finishGame();
    expect(session.getSnapshot().phase).toBe('game-over');
    session.nextGame();
    session.finishGame();
    session.nextGame();
    session.finishGame();

    const snap = session.getSnapshot();
    expect(snap.phase).toBe('match-over');
    expect(snap.results.map((r) => r.rounds.length)).toEqual([104, 279, 591]);
    expect(snap.score).toEqual([1, 2]);
    expect(snap.results).toEqual(simulateMatch(classic, 7));
  });

  it('shows a war step by step', () => {
    const session = new MatchSession({ ...classic, games: 1 }, 7);
    // Play single flips until one ties.
    let snap = session.getSnapshot();
    while (!snap.warPending) {
      session.play();
      snap = session.getSnapshot();
    }
    expect(snap.table).toHaveLength(1);
    expect(snap.lastRound).toBeNull();

    session.finishRound();
    snap = session.getSnapshot();
    expect(snap.warPending).toBe(false);
    expect(snap.lastRound?.flips.length).toBeGreaterThan(1);
  });

  it('tells listeners about every change and counts steps', () => {
    const session = new MatchSession(classic, 1);
    const listener = vi.fn();
    const unsubscribe = session.subscribe(listener);
    session.play();
    session.play();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(session.getSnapshot().step).toBe(2);
    unsubscribe();
    session.play();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('keeps 54 cards in play', () => {
    const session = new MatchSession({ ...tactics, games: 1, length: 'standard' }, 3);
    for (let i = 0; i < 100 && session.getSnapshot().phase === 'playing'; i++) {
      session.play(0);
      const snap = session.getSnapshot();
      if (!snap.warPending) expect(snap.humanCards + snap.computerCards).toBe(54);
    }
  });

  it('rejects a card that is not in the hand, and moves after the match ends', () => {
    const session = new MatchSession(tactics, 3);
    expect(() => session.play(5)).toThrow('Card 5 is not in your hand of 3');
    expect(() => session.nextGame()).toThrow('not over');
    expect(() => session.finishGame()).toThrow('Only Classic');
  });

  it('rebuilds a Tactics match exactly from the seed and the saved choices', () => {
    const session = new MatchSession(tactics, 11);
    playTactics(session);
    const snap = session.getSnapshot();
    expect(snap.phase).toBe('match-over');
    expect(session.choiceLog).toMatch(/^[0-2]+$/);

    expect(replayMatch(tactics, 11, session.choiceLog)).toEqual(snap.results);
  });

  it('notices when saved choices are incomplete', () => {
    expect(() => replayMatch(tactics, 11, '01')).toThrow('ended before the match did');
  });

  it('replays Classic without any choices', () => {
    expect(replayMatch(classic, 7, '')).toEqual(simulateMatch(classic, 7));
  });
});

describe('match report', () => {
  it('describes the match like the terminal report', () => {
    const results = simulateMatch(classic, 7);
    const page = formatHtml(results, new Date(2026, 11, 7, 15, 3), 7, classic);
    expect(page).toContain(
      '07 December 2026, 15:03 · Classic · Full (until one player has every card) · Seed 7',
    );
    expect(page).toContain('Computer wins the match!');
    expect(page).toContain('war-card --auto 3 --seed 7');
    expect(page).toContain('<span class="card red" title="K♥">K♥</span>');
    expect(reportFileName(new Date(2026, 11, 7, 15, 3), 7)).toBe(
      'war-report_[26-12-07]_[15-03]_7.html',
    );
  });
});
