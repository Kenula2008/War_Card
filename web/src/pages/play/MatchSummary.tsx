import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router';

import { Icon } from '../../components/Icon';
import { biggestRound, type GameResult, gameWinner, warCount } from '../../engine/game';
import {
  describeSettings,
  type MatchSettings,
  matchScore,
  terminalCommand,
} from '../../engine/match';
import { downloadReport } from '../../session/download';
import styles from './MatchSummary.module.css';

interface Props {
  results: readonly GameResult[];
  settings: MatchSettings;
  seed: number;
  startedAt: Date;
  onRematch: () => void;
  onChangeSettings: () => void;
}

const CONFETTI_COLOURS = ['#2ee6c5', '#ffc857', '#8b6cff', '#ff6b57', '#ffffff'];

interface Piece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
  colour: string;
  size: number;
}

/** Random confetti, made once when the summary appears. */
function makeConfetti(): Piece[] {
  return Array.from({ length: 70 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 0.6,
    duration: 2.4 + Math.random() * 1.8,
    drift: (Math.random() - 0.5) * 160,
    spin: (Math.random() - 0.5) * 900,
    colour: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
    size: 6 + Math.random() * 7,
  }));
}

function Confetti() {
  const reduceMotion = useReducedMotion();
  const [pieces] = useState(makeConfetti);
  if (reduceMotion) return null;
  return (
    <div className={styles.confetti} aria-hidden="true">
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          style={{ left: `${p.left}%`, background: p.colour, width: p.size, height: p.size * 0.45 }}
          initial={{ y: -40, x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: '105vh', x: p.drift, rotate: p.spin, opacity: [1, 1, 0] }}
          transition={{ duration: p.duration, delay: p.delay, ease: [0.2, 0.6, 0.4, 1] }}
        />
      ))}
    </div>
  );
}

export function MatchSummary({
  results,
  settings,
  seed,
  startedAt,
  onRematch,
  onChangeSettings,
}: Props) {
  const [human, computer] = matchScore(results);
  const outcome = human > computer ? 'win' : computer > human ? 'loss' : 'draw';
  const headline = { win: 'Victory', loss: 'Defeat', draw: 'Draw' }[outcome];
  const subline =
    settings.games === 1
      ? {
          win: 'You won the game.',
          loss: 'The computer won the game.',
          draw: 'Nobody won the game.',
        }[outcome]
      : `${outcome === 'win' ? 'You won' : outcome === 'loss' ? 'You lost' : 'You drew'} the match ${human}–${computer}.`;
  const reduceMotion = useReducedMotion();
  const command = terminalCommand(settings, seed);

  return (
    <div className={`container ${styles.summary}`}>
      {outcome === 'win' && <Confetti />}
      <motion.header
        className={styles.head}
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="eyebrow">{describeSettings(settings)}</span>
        <h1 className={`${styles.headline} ${styles[outcome]}`}>{headline}</h1>
        <p className={styles.subline}>{subline}</p>
        {settings.games > 1 && (
          <p className={styles.score} aria-hidden="true">
            <span className="human">{human}</span>
            <span className={styles.dash}>–</span>
            <span className="computer">{computer}</span>
          </p>
        )}
      </motion.header>

      <ol className={styles.games}>
        {results.map((result, i) => {
          const winner = gameWinner(result);
          const biggest = biggestRound(result);
          const share = (result.humanCards / (result.humanCards + result.computerCards || 1)) * 100;
          return (
            <motion.li
              key={i}
              className={`glass ${styles.game}`}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.08 }}
            >
              <div className={styles.gameHead}>
                <span className={styles.gameNumber}>Game {i + 1}</span>
                <span className={`${styles.badge} ${winner ? styles[`badge-${winner}`] : ''}`}>
                  {winner === 'human' ? 'You won' : winner === 'computer' ? 'CPU won' : 'Draw'}
                </span>
              </div>
              <dl className={styles.gameStats}>
                <div>
                  <dt>Rounds</dt>
                  <dd>{result.rounds.length}</dd>
                </div>
                <div>
                  <dt>Wars</dt>
                  <dd>{warCount(result)}</dd>
                </div>
                <div>
                  <dt>Biggest win</dt>
                  <dd>{biggest ? `${biggest.cardsWon} cards` : '—'}</dd>
                </div>
                <div>
                  <dt>Final cards</dt>
                  <dd>
                    <span className="human">{result.humanCards}</span> –{' '}
                    <span className="computer">{result.computerCards}</span>
                  </dd>
                </div>
              </dl>
              <div className={styles.miniBar} aria-hidden="true">
                <span style={{ width: `${share}%` }} />
              </div>
            </motion.li>
          );
        })}
      </ol>

      <div className={styles.actions}>
        <button type="button" className="btn btn-gold btn-lg" onClick={onRematch} autoFocus>
          <Icon name="replay" /> Rematch
        </button>
        <button type="button" className="btn btn-lg" onClick={onChangeSettings}>
          Change settings
        </button>
        <button
          type="button"
          className="btn btn-lg"
          onClick={() => downloadReport(results, settings, seed, startedAt)}
        >
          <Icon name="download" /> Match report
        </button>
        <Link to="/stats" className="btn btn-ghost btn-lg">
          <Icon name="chart" /> Your stats
        </Link>
      </div>

      <p className={styles.seed}>
        Seed <code>{seed}</code>
        {command && (
          <>
            {' '}
            · replay it in the terminal: <code>{command}</code>
          </>
        )}
      </p>
    </div>
  );
}
