import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App';
import { PrefsProvider } from '../hooks/PrefsProvider';
import { createRecord, loadHistory, saveRecord } from '../storage/history';
import { simulateMatch } from '../engine/match';

function renderAt(path: string) {
  return render(
    <PrefsProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </PrefsProvider>,
  );
}

/** Let the game's pacing timers run (reveal, war pause, auto-play). */
async function passTime(ms = 3000) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe('home page', () => {
  it('invites the player to play and explains the project', async () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Flip. Clash.Win the war.');
    expect(screen.getAllByRole('link', { name: /Play now|Deal me in/ })[0]).toHaveAttribute(
      'href',
      '/play',
    );
    expect(
      screen.getByRole('heading', { name: 'From assignment to product.' }),
    ).toBeInTheDocument();
    expect(screen.getByText('1,711')).toBeInTheDocument();
  });
});

describe('playing', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('plays a Classic match from setup to the saved result', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderAt('/play?seed=7&games=1&mode=classic&length=full');

    expect(await screen.findByRole('heading', { name: 'Set up your match' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Random')).toHaveValue(7);
    await user.click(screen.getByRole('button', { name: /Deal the cards/ }));

    // One flip puts a card for each player on the table.
    await user.click(await screen.findByRole('button', { name: /^Flip/ }));
    expect(screen.getByRole('img', { name: 'King of Clubs' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '9 of Spades' })).toBeInTheDocument();
    await passTime(400);
    expect(await screen.findByText('You win +2')).toBeInTheDocument();
    await passTime();

    // Skip to the end: seed 7 is the 104-round game the terminal version plays.
    await user.keyboard('s');
    await passTime();
    expect(await screen.findByRole('heading', { name: 'Victory' })).toBeInTheDocument();
    expect(screen.getByText('104')).toBeInTheDocument();
    expect(screen.getByText('war-card --auto 1 --seed 7')).toBeInTheDocument();

    const history = loadHistory();
    expect(history).toHaveLength(1);
    expect(history[0].games[0].rounds).toBe(104);
  });

  it('lets the player choose cards in Tactics', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderAt('/play?seed=3&games=1&mode=tactics&length=quick&difficulty=easy');
    await user.click(await screen.findByRole('button', { name: /Deal the cards/ }));

    const hand = await screen.findByRole('group', { name: 'Your hand' });
    const cards = within(hand).getAllByRole('button');
    expect(cards).toHaveLength(3);

    await user.click(cards[1]);
    expect(screen.getByText(/You played/)).toBeInTheDocument();
    // While the flip is on screen, the hand is locked.
    expect(within(hand).getAllByRole('button')[0]).toHaveAttribute('aria-disabled', 'true');
    await passTime();
    expect(
      within(screen.getByRole('group', { name: 'Your hand' })).getAllByRole('button')[0],
    ).toHaveAttribute('aria-disabled', 'false');

    // Keys 1-3 play cards too.
    await user.keyboard('1');
    expect(screen.getByText(/Round 2 \/ 50/)).toBeInTheDocument();
  });

  it('pauses with Escape and quits back to setup', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderAt('/play');
    await user.click(await screen.findByRole('button', { name: /Deal the cards/ }));
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('heading', { name: 'Paused' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quit to setup' }));
    expect(await screen.findByRole('heading', { name: 'Set up your match' })).toBeInTheDocument();
    expect(loadHistory()).toHaveLength(0);
  });
});

describe('stats page', () => {
  it('shows an empty state before any match', async () => {
    renderAt('/stats');
    expect(await screen.findByRole('heading', { name: 'No matches yet' })).toBeInTheDocument();
  });

  it('summarises saved matches and can clear them', async () => {
    const settings = { mode: 'classic', length: 'full', difficulty: 'hard', games: 3 } as const;
    saveRecord(
      createRecord(settings, 7, new Date('2026-12-07T10:00:00Z'), '', simulateMatch(settings, 7)),
    );
    const user = userEvent.setup();
    renderAt('/stats');

    expect(await screen.findByRole('heading', { name: 'Your record' })).toBeInTheDocument();
    expect(screen.getByText('0 of 1 match won')).toBeInTheDocument(); // lost the match 1-2
    expect(screen.getByRole('meter', { name: 'Classic win rate' })).toHaveAttribute(
      'aria-valuetext',
      '0%, 0 of 1 won',
    );
    expect(screen.getAllByRole('row')).toHaveLength(2); // header + one match
    expect(screen.getByRole('link', { name: 'Play seed 7 again' })).toHaveAttribute(
      'href',
      '/play?seed=7&mode=classic&length=full&difficulty=hard&games=3',
    );

    await user.click(screen.getByRole('button', { name: /Clear history/ }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: /Clear history/ }),
    );
    expect(await screen.findByRole('heading', { name: 'No matches yet' })).toBeInTheDocument();
    expect(loadHistory()).toHaveLength(0);
  });
});

describe('other pages', () => {
  it('explains the rules, including the keyboard', async () => {
    renderAt('/rules');
    expect(await screen.findByRole('heading', { name: 'The rules of War' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Black Joker' })).toBeInTheDocument();
  });

  it('tells the story', async () => {
    renderAt('/story');
    expect(await screen.findByRole('heading', { name: /From assignment/ })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').some((li) => li.textContent?.includes('v1.0'))).toBe(
      true,
    );
  });

  it('shows a friendly 404', async () => {
    renderAt('/no-such-page');
    expect(
      await screen.findByRole('heading', { name: "That card isn't in the deck." }),
    ).toBeInTheDocument();
  });

  it('remembers the sound setting', async () => {
    const user = userEvent.setup();
    renderAt('/rules');
    await user.click(screen.getByRole('button', { name: 'Turn sound off' }));
    expect(screen.getByRole('button', { name: 'Turn sound on' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('war-card:prefs')!)).toMatchObject({ muted: true });
  });
});
