import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { play as playSound } from '../../audio/sound';
import { Dialog } from '../../components/Dialog';
import { Icon } from '../../components/Icon';
import { Pile } from '../../components/Pile';
import { type CardGlow, PlayingCard } from '../../components/PlayingCard';
import { cardName } from '../../engine/cards';
import {
  flipWinner,
  type Flip,
  gameWinner,
  type Player,
  roundWars,
  warCount,
} from '../../engine/game';
import { DIFFICULTY_LABEL, MODE_LABEL } from '../../engine/match';
import { usePrefs } from '../../hooks/prefsContext';
import type { MatchSession } from '../../session/MatchSession';
import type { Speed } from '../../storage/prefs';
import styles from './Table.module.css';

/** How long each step stays on screen, in milliseconds. */
const TIMING: Record<Speed, { reveal: number; war: number; auto: number }> = {
  relaxed: { reveal: 950, war: 1600, auto: 650 },
  normal: { reveal: 620, war: 1150, auto: 300 },
  fast: { reveal: 240, war: 520, auto: 40 },
};

const SPEEDS: { value: Speed; label: string }[] = [
  { value: 'relaxed', label: 'Relaxed' },
  { value: 'normal', label: 'Normal' },
  { value: 'fast', label: 'Fast' },
];

const NAME: Record<Player, string> = { human: 'You', computer: 'Computer' };

interface Props {
  session: MatchSession;
  onMatchOver: () => void;
  onRestart: () => void;
  onQuit: () => void;
}

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest('input, select, textarea') !== null;
}

/** What an exiting card needs to know: which round is on the table now, and who won the last one. */
interface Leaving {
  roundKey: number;
  exitTo: Player | null;
}

/** The cards one player has put down this round: earlier war cards, then the latest flip. */
function Battle({
  side,
  flips,
  roundKey,
  glow,
  exitTo,
}: {
  side: Player;
  flips: readonly Flip[];
  roundKey: number;
  glow: CardGlow;
  exitTo: Player | null;
}) {
  const reduceMotion = useReducedMotion();
  const from = side === 'human' ? 140 : -140;
  const current = flips.at(-1);
  // Every tie on the table put 3 cards face down. Earlier ties also show the
  // card that tied; the latest card is drawn large instead.
  const wars = flips
    .map((flip, i) => ({
      tiedCard: i < flips.length - 1 ? flip[side] : null,
      tied: flipWinner(flip) === null,
    }))
    .filter((group) => group.tied);

  return (
    <div className={`${styles.battle} ${styles[`battle-${side}`]}`}>
      <AnimatePresence mode="popLayout" custom={{ roundKey, exitTo } satisfies Leaving}>
        {wars.length > 0 && (
          <motion.div
            key={`war-${roundKey}`}
            className={styles.warStack}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            aria-label={`${wars.length * 3} cards face down`}
            role="img"
          >
            {wars.map((group, i) => (
              <div key={i} className={styles.warGroup}>
                {group.tiedCard && <PlayingCard card={group.tiedCard} size="xs" glow="war" />}
                <div className={styles.faceDown}>
                  {[0, 1, 2].map((n) => (
                    <motion.div
                      key={n}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, y: side === 'human' ? 60 : -60, rotate: 0 }
                      }
                      animate={{ opacity: 1, y: 0, rotate: (n - 1) * 6 }}
                      transition={{
                        delay: 0.15 + n * 0.12,
                        type: 'spring',
                        stiffness: 300,
                        damping: 22,
                      }}
                    >
                      <PlayingCard card={null} faceUp={false} size="xs" />
                    </motion.div>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        )}
        {current && (
          <motion.div
            key={`${roundKey}-${flips.length}`}
            className={styles.slot}
            initial={
              reduceMotion
                ? false
                : { y: from, opacity: 0, scale: 0.7, rotate: side === 'human' ? -8 : 8 }
            }
            animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
            variants={{
              // A card replaced during a war stays on the table (in the war
              // stack), so it just fades. At the end of a round, the cards
              // fly to whoever won them.
              leave: ({ roundKey: next, exitTo: winner }: Leaving) =>
                reduceMotion || next === roundKey
                  ? { opacity: 0, transition: { duration: 0.12 } }
                  : {
                      y: winner === 'human' ? 220 : -220,
                      opacity: 0,
                      scale: 0.5,
                      transition: { duration: 0.35, ease: [0.4, 0, 1, 1] },
                    },
            }}
            exit="leave"
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          >
            <PlayingCard card={current[side]} size="lg" glow={glow} />
          </motion.div>
        )}
      </AnimatePresence>
      {!current && <div className={styles.slotEmpty} aria-hidden="true" />}
    </div>
  );
}

export function Table({ session, onMatchOver, onRestart, onQuit }: Props) {
  const snap = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const { prefs, updatePrefs } = usePrefs();
  const reduceMotion = useReducedMotion();
  const tactics = snap.settings.mode === 'tactics';

  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(false);
  const [paused, setPaused] = useState(false);
  const [gameOverOpen, setGameOverOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // Timers read the latest values through refs, since they outlive renders.
  const busyRef = useRef(false);
  const autoRef = useRef(false);
  const pausedRef = useRef(false);
  const timingRef = useRef(TIMING[prefs.speed]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    timingRef.current = TIMING[prefs.speed];
  }, [prefs.speed]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const playing = snap.phase === 'playing';
  const canAct = playing && !busy && !paused && !gameOverOpen;

  // --- The driver: every move goes through step() ----------------------------

  /** Describe a step for screen readers and play its sounds. */
  const narrate = () => {
    const now = session.getSnapshot();
    const latest = now.table.at(-1);
    const round = now.lastRound;
    let message = latest
      ? `You played ${cardName(latest.human)}, the computer played ${cardName(latest.computer)}. `
      : '';
    if (round) {
      const won = round.winner === 'human';
      const who = won ? 'You win' : 'The computer wins';
      message += `${who} the ${roundWars(round) ? 'war' : 'round'}, ${round.cardsWon} cards.`;
      if (round.forfeitedBy) message += ` ${NAME[round.forfeitedBy]} ran out of cards for the war.`;
      setTimeout(() => playSound(won ? 'winRound' : 'loseRound'), reduceMotion ? 0 : 180);
    } else if (now.warPending) {
      message += tactics ? 'War! Choose your war card.' : 'War!';
      playSound('war');
    }
    setAnnouncement(message);
  };

  /** The game just ended: celebrate, then offer the next game or the results. */
  const endGame = () => {
    const now = session.getSnapshot();
    autoRef.current = false;
    setAuto(false);
    const result = now.results.at(-1);
    playSound(result && gameWinner(result) === 'human' ? 'winGame' : 'loseGame');
    if (now.phase === 'match-over' && now.settings.games === 1) onMatchOver();
    else setGameOverOpen(true);
  };

  /** Keep going on our own: Classic wars resolve themselves, and auto-play flips. */
  const carryOn = () => {
    const now = session.getSnapshot();
    if (pausedRef.current || busyRef.current || now.phase !== 'playing' || tactics) return;
    if (now.warPending) step(() => session.play(0));
    else if (autoRef.current) {
      timer.current = setTimeout(() => step(() => session.play(0)), timingRef.current.auto);
    }
  };

  /** Make a move, then lock input while it's on screen. */
  function step(move: () => void) {
    if (busyRef.current || pausedRef.current || session.getSnapshot().phase !== 'playing') return;
    clearTimeout(timer.current);
    move();
    narrate();
    busyRef.current = true;
    setBusy(true);
    const now = session.getSnapshot();
    const delay = now.warPending ? timingRef.current.war : timingRef.current.reveal;
    timer.current = setTimeout(() => {
      busyRef.current = false;
      setBusy(false);
      if (session.getSnapshot().phase !== 'playing') endGame();
      else carryOn();
    }, delay);
  }

  const flip = () => {
    if (!canAct || tactics) return;
    playSound('flip');
    step(() => session.play(0));
  };

  const choose = (index: number) => {
    if (!canAct || !tactics || index >= snap.hand.length) return;
    playSound('flip');
    step(() => session.play(index));
  };

  const skip = () => {
    if (!playing || tactics || paused) return;
    autoRef.current = false;
    setAuto(false);
    clearTimeout(timer.current);
    busyRef.current = false;
    step(() => session.finishGame());
  };

  const toggleAuto = () => {
    if (!playing || tactics) return;
    const on = !autoRef.current;
    autoRef.current = on;
    setAuto(on);
    if (on) carryOn();
    else if (!busyRef.current) clearTimeout(timer.current);
  };

  const pause = (value: boolean) => {
    pausedRef.current = value;
    setPaused(value);
    if (!value) carryOn();
  };

  const nextGame = () => {
    setGameOverOpen(false);
    session.nextGame();
  };

  // --- Keyboard ----------------------------------------------------------------

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      if (paused || gameOverOpen) return;
      const onButton =
        event.target instanceof HTMLElement && event.target.closest('button, a') !== null;
      const key = event.key.toLowerCase();
      if ((key === ' ' || key === 'enter') && !tactics && !onButton) {
        event.preventDefault();
        flip();
      } else if (['1', '2', '3'].includes(key) && tactics) {
        choose(Number(key) - 1);
      } else if (key === 'a') {
        toggleAuto();
      } else if (key === 's') {
        skip();
      } else if (key === 'escape') {
        pause(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // --- What to show -----------------------------------------------------------

  const round = snap.lastRound;
  const roundKey = round ? round.number : snap.roundsPlayed + 1;
  const glowFor = (side: Player): CardGlow => {
    if (snap.warPending) return 'war';
    if (!round) return null;
    return round.winner === side ? 'win' : 'lose';
  };
  const humanShare = (snap.humanCards / (snap.humanCards + snap.computerCards || 1)) * 100;
  const result = snap.results.at(-1);
  const lastGameWinner = result ? gameWinner(result) : null;
  const roundLabel =
    snap.maxRounds >= 10_000
      ? `Round ${snap.roundsPlayed}`
      : `Round ${snap.roundsPlayed} / ${snap.maxRounds}`;

  let centre: { text: string; tone: 'vs' | 'war' | 'human' | 'computer' } = {
    text: 'VS',
    tone: 'vs',
  };
  if (snap.warPending) {
    const wars = snap.table.filter((f) => flipWinner(f) === null).length;
    centre = { text: wars > 1 ? `WAR ×${wars}` : 'WAR!', tone: 'war' };
  } else if (round) {
    const wars = roundWars(round);
    const who = round.winner === 'human' ? 'You win' : 'CPU wins';
    centre = { text: `${who}${wars ? ' the war' : ''} +${round.cardsWon}`, tone: round.winner };
  }

  return (
    <div className={styles.table}>
      <p className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      {/* HUD ------------------------------------------------------------- */}
      <div className={styles.hud}>
        <div className={styles.hudInfo}>
          <span className={styles.chip}>{MODE_LABEL[snap.settings.mode]}</span>
          {tactics && (
            <span className={styles.chip}>{DIFFICULTY_LABEL[snap.settings.difficulty]} CPU</span>
          )}
          <span className={styles.hudText}>
            Game {Math.min(snap.gameNumber, snap.settings.games)} of {snap.settings.games} ·{' '}
            {roundLabel}
          </span>
        </div>
        {snap.settings.games > 1 && (
          <div
            className={styles.matchScore}
            aria-label={`Match score: you ${snap.score[0]}, computer ${snap.score[1]}`}
          >
            <span className="human">{snap.score[0]}</span>
            <span className={styles.scoreDash}>–</span>
            <span className="computer">{snap.score[1]}</span>
          </div>
        )}
        <div className={styles.hudActions}>
          <div className={styles.speed} role="radiogroup" aria-label="Speed">
            {SPEEDS.map((speed) => (
              <button
                key={speed.value}
                type="button"
                role="radio"
                aria-checked={prefs.speed === speed.value}
                className={prefs.speed === speed.value ? styles.speedOn : ''}
                onClick={() => updatePrefs({ speed: speed.value })}
              >
                {speed.label}
              </button>
            ))}
          </div>
          <button type="button" className="icon-btn" aria-label="Pause" onClick={() => pause(true)}>
            <Icon name="pause" />
          </button>
        </div>
      </div>

      {/* Computer -------------------------------------------------------- */}
      <section className={`${styles.side} ${styles.sideComputer}`} aria-label="Computer">
        <Pile count={snap.computerDeck} label="Computer" side="computer" />
        <div className={styles.player}>
          <span className={styles.playerName}>Computer</span>
          <span className={`${styles.playerCount} computer`}>{snap.computerCards} cards</span>
        </div>
        {tactics && (
          <div
            className={styles.opponentHand}
            aria-label={`Computer holds ${snap.computerHandSize} cards`}
          >
            {Array.from({ length: snap.computerHandSize }, (_, i) => (
              <PlayingCard key={i} card={null} faceUp={false} size="sm" />
            ))}
          </div>
        )}
      </section>

      {/* Arena ----------------------------------------------------------- */}
      <section className={styles.arena} aria-label="Cards in play">
        <Battle
          side="human"
          flips={snap.table}
          roundKey={roundKey}
          glow={glowFor('human')}
          exitTo={snap.previousWinner}
        />
        <div className={styles.centre}>
          <AnimatePresence mode="wait">
            <motion.span
              key={`${centre.text}-${roundKey}`}
              className={`${styles.centreText} ${styles[`tone-${centre.tone}`]}`}
              initial={
                reduceMotion ? false : { scale: centre.tone === 'war' ? 2.2 : 0.6, opacity: 0 }
              }
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.12 } }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
            >
              {centre.text}
            </motion.span>
          </AnimatePresence>
        </div>
        <Battle
          side="computer"
          flips={snap.table}
          roundKey={roundKey}
          glow={glowFor('computer')}
          exitTo={snap.previousWinner}
        />
      </section>

      {/* Score bar ------------------------------------------------------- */}
      <div
        className={styles.bar}
        role="meter"
        aria-label="Share of the cards"
        aria-valuemin={0}
        aria-valuemax={54}
        aria-valuenow={snap.humanCards}
        aria-valuetext={`You ${snap.humanCards}, computer ${snap.computerCards}`}
      >
        <span className={styles.barLabel}>
          You <b className="human">{snap.humanCards}</b>
        </span>
        <div className={styles.barTrack}>
          <div className={styles.barHuman} style={{ width: `${humanShare}%` }} />
          <div className={styles.barComputer} />
        </div>
        <span className={styles.barLabel}>
          <b className="computer">{snap.computerCards}</b> CPU
        </span>
      </div>

      {/* Player ----------------------------------------------------------- */}
      <section className={`${styles.side} ${styles.sideHuman}`} aria-label="You">
        <Pile count={snap.humanDeck} label="Your" side="human" />
        {tactics ? (
          <div className={styles.handArea}>
            <p className={styles.prompt}>
              {snap.warPending ? (
                <span className={styles.promptWar}>War! Choose your war card</span>
              ) : (
                'Choose a card to play'
              )}
            </p>
            <div className={styles.hand} role="group" aria-label="Your hand">
              {snap.hand.map((card, i) => (
                <div key={`${card.rank}${card.suit}`} className={styles.handSlot}>
                  <PlayingCard
                    card={card}
                    size="lg"
                    onSelect={() => choose(i)}
                    disabled={!canAct}
                    hint={`play card ${i + 1}`}
                  />
                  <kbd className={styles.handKey}>{i + 1}</kbd>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.controls}>
            <button
              type="button"
              className={`btn btn-gold btn-lg ${styles.flipButton}`}
              onClick={flip}
              disabled={!canAct || auto}
            >
              Flip <kbd>Space</kbd>
            </button>
            <button
              type="button"
              className="btn"
              aria-pressed={auto}
              onClick={toggleAuto}
              disabled={!playing}
            >
              <Icon name={auto ? 'pause' : 'play'} /> {auto ? 'Stop auto' : 'Auto-play'}{' '}
              <kbd>A</kbd>
            </button>
            <button type="button" className="btn btn-ghost" onClick={skip} disabled={!playing}>
              <Icon name="forward" /> Skip to end <kbd>S</kbd>
            </button>
          </div>
        )}
        <div className={styles.player}>
          <span className={styles.playerName}>You</span>
          <span className={`${styles.playerCount} human`}>{snap.humanCards} cards</span>
        </div>
      </section>

      {/* Between games ---------------------------------------------------- */}
      <Dialog open={gameOverOpen} labelledBy="game-over-title">
        {result && (
          <div className={styles.dialogBody}>
            <span className="eyebrow">
              Game {snap.results.length} of {snap.settings.games}
            </span>
            <h2 id="game-over-title" className={styles.dialogTitle}>
              {lastGameWinner === 'human'
                ? 'You win the game!'
                : lastGameWinner === 'computer'
                  ? 'The computer wins'
                  : "It's a draw"}
            </h2>
            <p className="muted">
              {result.hitRoundLimit
                ? `Round limit reached: ${result.humanCards} cards to ${result.computerCards}.`
                : `${lastGameWinner === 'human' ? 'The computer' : 'You'} ran out of cards after ${result.rounds.length} rounds.`}
            </p>
            <dl className={styles.dialogStats}>
              <div>
                <dt>Rounds</dt>
                <dd>{result.rounds.length}</dd>
              </div>
              <div>
                <dt>Wars</dt>
                <dd>{warCount(result)}</dd>
              </div>
              <div>
                <dt>Match</dt>
                <dd>
                  <span className="human">{snap.score[0]}</span> –{' '}
                  <span className="computer">{snap.score[1]}</span>
                </dd>
              </div>
            </dl>
            {snap.phase === 'game-over' ? (
              <button type="button" className="btn btn-primary btn-lg" autoFocus onClick={nextGame}>
                Deal game {snap.results.length + 1} <Icon name="arrowRight" />
              </button>
            ) : (
              <button type="button" className="btn btn-gold btn-lg" autoFocus onClick={onMatchOver}>
                See match results <Icon name="trophy" />
              </button>
            )}
          </div>
        )}
      </Dialog>

      {/* Pause ------------------------------------------------------------ */}
      <Dialog open={paused} onClose={() => pause(false)} labelledBy="pause-title">
        <div className={styles.dialogBody}>
          <h2 id="pause-title" className={styles.dialogTitle}>
            Paused
          </h2>
          <p className="muted">
            {MODE_LABEL[snap.settings.mode]} · seed {snap.seed}
          </p>
          <div className={styles.dialogActions}>
            <button
              type="button"
              className="btn btn-primary"
              autoFocus
              onClick={() => pause(false)}
            >
              Resume
            </button>
            <button type="button" className="btn" onClick={onRestart}>
              <Icon name="replay" /> Restart match
            </button>
            <button type="button" className="btn btn-ghost" onClick={onQuit}>
              Quit to setup
            </button>
          </div>
          <p className={styles.dialogHint}>A match that's quit early isn't saved to your stats.</p>
        </div>
      </Dialog>
    </div>
  );
}
