import { beforeEach, describe, expect, it } from 'vitest';

import { simulateMatch, type MatchSettings } from '../engine/match';
import {
  clearHistory,
  computeStats,
  createRecord,
  HISTORY_LIMIT,
  loadHistory,
  type MatchRecord,
  outcome,
  saveRecord,
} from './history';
import { DEFAULT_PREFS, loadPrefs, loadSettings, savePrefs, saveSettings } from './prefs';

const classic: MatchSettings = { mode: 'classic', length: 'full', difficulty: 'hard', games: 3 };

function record(
  winners: ('human' | 'computer' | null)[],
  mode: 'classic' | 'tactics' = 'classic',
  id = Math.random().toString(36),
): MatchRecord {
  return {
    id,
    playedAt: '2026-12-07T10:00:00.000Z',
    seed: 1,
    settings: { mode, length: 'quick', difficulty: 'hard', games: winners.length },
    choices: '',
    games: winners.map((winner, i) => ({
      winner,
      rounds: 50 + i,
      wars: 2,
      biggestWin: 10 + i,
      humanCards: 30,
      computerCards: 24,
      hitRoundLimit: true,
    })),
  };
}

beforeEach(() => localStorage.clear());

describe('history', () => {
  it('saves matches newest first and reads them back', () => {
    const results = simulateMatch(classic, 7);
    const saved = createRecord(classic, 7, new Date('2026-12-07T10:00:00Z'), '', results);
    saveRecord(saved);
    saveRecord(record(['human']));

    const history = loadHistory();
    expect(history).toHaveLength(2);
    expect(history[1]).toEqual(saved);
    expect(saved.games.map((g) => g.rounds)).toEqual([104, 279, 591]);
    expect(outcome(saved)).toBe('loss');
  });

  it(`keeps at most ${HISTORY_LIMIT} matches`, () => {
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) saveRecord(record(['human'], 'classic', `m${i}`));
    const history = loadHistory();
    expect(history).toHaveLength(HISTORY_LIMIT);
    expect(history[0].id).toBe(`m${HISTORY_LIMIT + 4}`);
  });

  it('skips damaged entries instead of crashing', () => {
    localStorage.setItem(
      'war-card:history',
      JSON.stringify([record(['human']), { id: 3 }, 'junk']),
    );
    expect(loadHistory()).toHaveLength(1);
    localStorage.setItem('war-card:history', '{not json');
    expect(loadHistory()).toEqual([]);
  });

  it('can be cleared', () => {
    saveRecord(record(['human']));
    clearHistory();
    expect(loadHistory()).toEqual([]);
  });
});

describe('stats', () => {
  it('are empty before any match', () => {
    const stats = computeStats([]);
    expect(stats.matches).toBe(0);
    expect(stats.winRate).toBeNull();
  });

  it('add up matches, games and streaks', () => {
    // Newest first: win, win, loss, win, win, win, draw
    const history = [
      record(['human']),
      record(['human', 'computer', 'human'], 'tactics'),
      record(['computer']),
      record(['human']),
      record(['human']),
      record(['human'], 'tactics'),
      record([null]),
    ];
    const stats = computeStats(history);
    expect([stats.wins, stats.losses, stats.draws]).toEqual([5, 1, 1]);
    expect(stats.winRate).toBeCloseTo(5 / 7);
    expect(stats.gamesPlayed).toBe(9);
    expect(stats.gamesWon).toBe(6);
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(3);
    expect(stats.byMode.tactics).toEqual({ played: 2, won: 2 });
    expect(stats.byDifficulty.hard).toEqual({ played: 2, won: 2 });
    expect(stats.longestGame).toBe(52);
    expect(stats.biggestWin).toBe(12);
  });
});

describe('preferences', () => {
  it('fall back to defaults and remember changes', () => {
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
    savePrefs({ muted: true, speed: 'fast' });
    expect(loadPrefs()).toEqual({ muted: true, speed: 'fast' });

    saveSettings({ mode: 'tactics', length: 'quick', difficulty: 'easy', games: 3 });
    expect(loadSettings().mode).toBe('tactics');
    localStorage.setItem('war-card:settings', JSON.stringify({ mode: 'poker' }));
    expect(loadSettings().mode).toBe('classic');
  });
});
