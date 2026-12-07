import { motion, useReducedMotion } from 'motion/react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';

import { type Card, cardName, isJoker, isRed, type Suit } from '../engine/cards';
import styles from './PlayingCard.module.css';
import { SuitIcon } from './SuitIcon';

export type CardSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type CardGlow = 'win' | 'lose' | 'war' | 'human' | 'computer' | null;

interface Props {
  /** The card, or null for a card whose face nobody may see. */
  card: Card | null;
  /** Show the face (animated with a 3D flip when it changes). */
  faceUp?: boolean;
  size?: CardSize;
  glow?: CardGlow;
  /** Makes the card a button, e.g. to play it from the hand. */
  onSelect?: () => void;
  disabled?: boolean;
  /** Extra text for screen readers, e.g. "press 1". */
  hint?: string;
  className?: string;
  style?: CSSProperties;
}

const FACE_RANKS = new Set(['J', 'Q', 'K']);

function CardFace({ card }: { card: Card }) {
  if (isJoker(card)) {
    const red = card.suit === 'Red';
    return (
      <div
        className={`${styles.face} ${styles.joker} ${red ? styles.jokerRed : styles.jokerBlack}`}
      >
        <span className={styles.jokerStar}>★</span>
        <span className={styles.jokerWord}>JOKER</span>
        <span className={`${styles.corner} ${styles.cornerTop}`}>
          <span className={styles.rank}>★</span>
        </span>
      </div>
    );
  }

  const suit = card.suit as Suit;
  const corner = (position: string) => (
    <span className={`${styles.corner} ${position}`}>
      <span className={styles.rank}>{card.rank}</span>
      <SuitIcon suit={suit} className={styles.cornerSuit} />
    </span>
  );
  return (
    <div className={`${styles.face} ${isRed(card) ? styles.red : styles.black}`}>
      {corner(styles.cornerTop)}
      <div className={styles.center}>
        {FACE_RANKS.has(card.rank) ? (
          <div className={styles.royal}>
            <span className={styles.royalLetter}>{card.rank}</span>
            <SuitIcon suit={suit} className={styles.royalSuit} />
          </div>
        ) : (
          <SuitIcon suit={suit} className={card.rank === 'A' ? styles.aceSuit : styles.bigSuit} />
        )}
      </div>
      {corner(styles.cornerBottom)}
    </div>
  );
}

export function CardBack() {
  return (
    <div className={styles.back}>
      <div className={styles.backInner}>
        <span className={styles.monogram}>W</span>
      </div>
    </div>
  );
}

export function PlayingCard({
  card,
  faceUp = true,
  size = 'md',
  glow = null,
  onSelect,
  disabled = false,
  hint,
  className = '',
  style,
}: Props) {
  const reduceMotion = useReducedMotion();
  const showFace = faceUp && card !== null;
  const label = card && faceUp ? cardName(card) : 'Face-down card';
  const classes = [styles.card, styles[size], glow ? styles[`glow-${glow}`] : '', className]
    .filter(Boolean)
    .join(' ');

  const inner = (
    <motion.div
      className={styles.inner}
      initial={false}
      animate={{ rotateY: showFace ? 0 : 180 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={styles.side}>{card && <CardFace card={card} />}</div>
      <div className={`${styles.side} ${styles.sideBack}`}>
        <CardBack />
      </div>
    </motion.div>
  );

  if (onSelect) {
    const handle = (event: MouseEvent | KeyboardEvent) => {
      event.preventDefault();
      if (!disabled) onSelect();
    };
    return (
      <button
        type="button"
        className={`${classes} ${styles.selectable}`}
        style={style}
        onClick={handle}
        aria-disabled={disabled}
        aria-label={hint ? `${label}, ${hint}` : label}
      >
        {inner}
      </button>
    );
  }

  return (
    <div className={classes} style={style} role="img" aria-label={label}>
      {inner}
    </div>
  );
}
