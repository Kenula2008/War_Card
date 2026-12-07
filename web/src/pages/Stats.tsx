import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { PlayingCard } from '../components/PlayingCard';
import { DIFFICULTY_LABEL, MODE_LABEL, type MatchSettings } from '../engine/match';
import { useTitle } from '../hooks/useTitle';
import { replayMatch } from '../session/MatchSession';
import {
  clearHistory,
  computeStats,
  loadHistory,
  type MatchRecord,
  outcome,
  recordScore,
  type WinCount,
} from '../storage/history';
import { downloadReport } from '../session/download';
import styles from './Stats.module.css';

const RECENT = 12;

const dateFormat = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const percent = (part: number, whole: number) =>
  whole === 0 ? 0 : Math.round((part / whole) * 100);

function playLink(settings: MatchSettings, seed: number): string {
  const params = new URLSearchParams({
    seed: String(seed),
    mode: settings.mode,
    length: settings.length,
    difficulty: settings.difficulty,
    games: String(settings.games),
  });
  return `/play?${params}`;
}

function Tile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className={styles.tile}>
      <dt>{label}</dt>
      <dd>
        <span className={styles.tileValue}>{value}</span>
        {detail && <span className={styles.tileDetail}>{detail}</span>}
      </dd>
    </div>
  );
}

function Meter({ label, count }: { label: string; count: WinCount }) {
  const share = percent(count.won, count.played);
  const text = count.played === 0 ? 'Not played yet' : `${count.won} of ${count.played} won`;
  return (
    <li className={styles.meterRow}>
      <span className={styles.meterName}>
        {label}
        <span className={styles.meterSub}>{text}</span>
      </span>
      <span
        className={styles.meterTrack}
        role="meter"
        aria-label={`${label} win rate`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={share}
        aria-valuetext={count.played === 0 ? 'not played yet' : `${share}%, ${text}`}
        title={count.played === 0 ? text : `${share}% · ${text}`}
      >
        <span className={styles.meterFill} style={{ width: `${share}%` }} />
      </span>
      <span className={styles.meterValue}>{count.played === 0 ? '—' : `${share}%`}</span>
    </li>
  );
}

function RecordBar({ wins, losses, draws }: { wins: number; losses: number; draws: number }) {
  const total = wins + losses + draws;
  const parts = [
    { key: 'win', label: 'Won', value: wins, className: styles.segWin },
    { key: 'loss', label: 'Lost', value: losses, className: styles.segLoss },
    { key: 'draw', label: 'Drawn', value: draws, className: styles.segDraw },
  ];
  return (
    <div className={styles.record}>
      <div
        className={styles.segments}
        role="img"
        aria-label={`Matches: ${wins} won, ${losses} lost, ${draws} drawn`}
      >
        {parts
          .filter((part) => part.value > 0)
          .map((part) => (
            <span
              key={part.key}
              className={part.className}
              style={{ flexGrow: part.value }}
              title={`${part.label}: ${part.value} (${percent(part.value, total)}%)`}
            />
          ))}
      </div>
      <ul className={styles.legend}>
        {parts.map((part) => (
          <li key={part.key}>
            <span className={`${styles.swatch} ${part.className}`} aria-hidden="true" />
            {part.label} <b>{part.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ResultBadge({ record }: { record: MatchRecord }) {
  const result = outcome(record);
  const text = { win: 'Won', loss: 'Lost', draw: 'Draw' }[result];
  const icon = { win: '▲', loss: '▼', draw: '■' }[result];
  return (
    <span className={`${styles.badge} ${styles[`badge-${result}`]}`}>
      <span aria-hidden="true">{icon}</span> {text}
    </span>
  );
}

function report(record: MatchRecord) {
  try {
    const results = replayMatch(record.settings, record.seed, record.choices);
    downloadReport(results, record.settings, record.seed, new Date(record.playedAt));
  } catch {
    alert('Sorry, this match could not be rebuilt for a report.');
  }
}

export default function Stats() {
  useTitle('Your stats');
  const [history, setHistory] = useState(loadHistory);
  const [showAll, setShowAll] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const stats = useMemo(() => computeStats(history), [history]);

  if (history.length === 0) {
    return (
      <div className={`container ${styles.empty}`}>
        <div className={styles.emptyArt} aria-hidden="true">
          <PlayingCard card={null} faceUp={false} size="md" style={{ rotate: '-8deg' }} />
          <PlayingCard
            card={{ rank: '?', suit: '♠', value: 0 }}
            size="md"
            style={{ rotate: '6deg' }}
          />
        </div>
        <h1>No matches yet</h1>
        <p className="muted">
          Finish a match and your win rate, streaks and history will show up here.
        </p>
        <Link to="/play" className="btn btn-gold btn-lg">
          Play your first match <Icon name="arrowRight" />
        </Link>
      </div>
    );
  }

  const visible = showAll ? history : history.slice(0, RECENT);
  const winRate = Math.round((stats.winRate ?? 0) * 100);

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.head}>
        <div>
          <span className="eyebrow">Your stats</span>
          <h1>Your record</h1>
          <p className="muted">Saved on this device only. Matches quit early aren't counted.</p>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setConfirmClear(true)}
        >
          <Icon name="trash" /> Clear history
        </button>
      </header>

      <section className={styles.overview} aria-label="Overview">
        <div className={`glass ${styles.hero}`}>
          <p className={styles.heroLabel}>Match win rate</p>
          <p className={styles.heroValue}>{winRate}%</p>
          <p className="muted">
            {stats.wins} of {stats.matches} {stats.matches === 1 ? 'match' : 'matches'} won
          </p>
          <RecordBar wins={stats.wins} losses={stats.losses} draws={stats.draws} />
        </div>
        <dl className={styles.tiles}>
          <Tile label="Matches played" value={stats.matches.toLocaleString()} />
          <Tile
            label="Games won"
            value={stats.gamesWon.toLocaleString()}
            detail={`of ${stats.gamesPlayed}`}
          />
          <Tile
            label="Current streak"
            value={String(stats.currentStreak)}
            detail={`best ${stats.bestStreak}`}
          />
          <Tile label="Biggest war" value={String(stats.biggestWin)} detail="cards in one round" />
          <Tile label="Wars fought" value={stats.wars.toLocaleString()} />
          <Tile label="Longest game" value={stats.longestGame.toLocaleString()} detail="rounds" />
        </dl>
      </section>

      <section className={`glass ${styles.panel}`} aria-labelledby="by-mode">
        <h2 id="by-mode" className={styles.panelTitle}>
          Win rate by mode
        </h2>
        <ul className={styles.meters}>
          <Meter label="Classic" count={stats.byMode.classic} />
          <Meter label={`Tactics · ${DIFFICULTY_LABEL.easy}`} count={stats.byDifficulty.easy} />
          <Meter label={`Tactics · ${DIFFICULTY_LABEL.hard}`} count={stats.byDifficulty.hard} />
        </ul>
      </section>

      <section className={`glass ${styles.panel}`} aria-labelledby="recent">
        <h2 id="recent" className={styles.panelTitle}>
          Recent matches
        </h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Played</th>
                <th scope="col">Mode</th>
                <th scope="col">Result</th>
                <th scope="col" className={styles.num}>
                  Score
                </th>
                <th scope="col" className={styles.num}>
                  Rounds
                </th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((record) => {
                const [human, computer] = recordScore(record);
                const rounds = record.games.reduce((n, g) => n + g.rounds, 0);
                const mode =
                  record.settings.mode === 'tactics'
                    ? `Tactics · ${DIFFICULTY_LABEL[record.settings.difficulty]}`
                    : MODE_LABEL.classic;
                return (
                  <tr key={record.id}>
                    <td>{dateFormat.format(new Date(record.playedAt))}</td>
                    <td>{mode}</td>
                    <td>
                      <ResultBadge record={record} />
                    </td>
                    <td className={styles.num}>
                      {human}–{computer}
                    </td>
                    <td className={styles.num}>{rounds.toLocaleString()}</td>
                    <td className={styles.rowActions}>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => report(record)}
                        aria-label="Download the match report"
                        title="Match report"
                      >
                        <Icon name="download" />
                      </button>
                      <Link
                        to={playLink(record.settings, record.seed)}
                        className="icon-btn"
                        aria-label={`Play seed ${record.seed} again`}
                        title={`Play seed ${record.seed} again`}
                      >
                        <Icon name="replay" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {history.length > RECENT && (
          <button
            type="button"
            className={`btn btn-ghost btn-sm ${styles.more}`}
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? 'Show fewer' : `Show all ${history.length} matches`}
          </button>
        )}
      </section>

      <Dialog open={confirmClear} onClose={() => setConfirmClear(false)} labelledBy="clear-title">
        <div className={styles.confirm}>
          <h2 id="clear-title">Clear your history?</h2>
          <p className="muted">
            This deletes all {history.length} saved matches and your stats from this device. It
            can't be undone.
          </p>
          <div className={styles.confirmActions}>
            <button type="button" className="btn" autoFocus onClick={() => setConfirmClear(false)}>
              Keep it
            </button>
            <button
              type="button"
              className={`btn ${styles.danger}`}
              onClick={() => {
                clearHistory();
                setHistory([]);
                setConfirmClear(false);
              }}
            >
              <Icon name="trash" /> Clear history
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
