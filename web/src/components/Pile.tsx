import { CardBack } from './PlayingCard';
import styles from './Pile.module.css';

interface Props {
  count: number;
  label: string;
  side: 'human' | 'computer';
}

/** A player's face-down deck, drawn thicker when it holds more cards. */
export function Pile({ count, label, side }: Props) {
  const layers = count === 0 ? 0 : Math.min(5, Math.ceil(count / 8));
  return (
    <div
      className={`${styles.pile} ${styles[side]}`}
      aria-label={`${label}: ${count} cards in the deck`}
      role="img"
    >
      <div className={styles.stack}>
        {layers === 0 && <div className={styles.empty} />}
        {Array.from({ length: layers }, (_, i) => (
          <div key={i} className={styles.layer} style={{ translate: `${-i * 1.5}px ${-i * 2}px` }}>
            <CardBack />
          </div>
        ))}
      </div>
      <span className={styles.count}>{count}</span>
    </div>
  );
}
