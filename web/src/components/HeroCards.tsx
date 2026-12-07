import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import type { PointerEvent } from 'react';

import type { Card } from '../engine/cards';
import styles from './HeroCards.module.css';
import { PlayingCard } from './PlayingCard';

const FAN: { card: Card; x: number; y: number; rotate: number; delay: number }[] = [
  { card: { rank: '10', suit: '♣', value: 10 }, x: -150, y: 40, rotate: -22, delay: 0.1 },
  { card: { rank: 'Q', suit: '♦', value: 12 }, x: -78, y: 6, rotate: -11, delay: 0.25 },
  { card: { rank: 'K', suit: '♥', value: 13 }, x: 78, y: 6, rotate: 11, delay: 0.55 },
  { card: { rank: 'A', suit: '♠', value: 14 }, x: 150, y: 40, rotate: 22, delay: 0.7 },
  // Drawn last so it sits on top, in the middle of the fan.
  { card: { rank: 'Joker', suit: 'Red', value: 15 }, x: 0, y: -14, rotate: 0, delay: 0.85 },
];

/** The fanned hand of cards in the hero, which tilts towards the pointer. */
export function HeroCards() {
  const reduceMotion = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-14, 14]), {
    stiffness: 120,
    damping: 18,
  });
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [10, -10]), {
    stiffness: 120,
    damping: 18,
  });

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - box.left) / box.width - 0.5);
    py.set((event.clientY - box.top) / box.height - 0.5);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <div
      className={styles.stage}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      aria-hidden="true"
    >
      <div className={styles.glow} />
      <motion.div className={styles.fan} style={{ rotateX, rotateY }}>
        {FAN.map(({ card, x, y, rotate, delay }) => (
          <motion.div
            key={`${card.rank}${card.suit}`}
            className={styles.slot}
            initial={reduceMotion ? false : { opacity: 0, y: 160, rotate: 0, x: 0 }}
            animate={{ opacity: 1, x, y, rotate }}
            transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
              transition={{
                duration: 5 + delay * 2,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: 1 + delay,
              }}
            >
              <PlayingCard card={card} size="xl" glow={card.rank === 'Joker' ? 'war' : null} />
            </motion.div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
