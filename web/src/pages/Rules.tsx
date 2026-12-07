import { Link } from 'react-router';

import { Icon } from '../components/Icon';
import { PlayingCard } from '../components/PlayingCard';
import type { Card } from '../engine/cards';
import { useTitle } from '../hooks/useTitle';
import styles from './Rules.module.css';

const VALUES: { card: Card; value: string }[] = [
  { card: { rank: '2', suit: '♣', value: 2 }, value: '2' },
  { card: { rank: '10', suit: '♥', value: 10 }, value: '10' },
  { card: { rank: 'J', suit: '♠', value: 11 }, value: '11' },
  { card: { rank: 'Q', suit: '♦', value: 12 }, value: '12' },
  { card: { rank: 'K', suit: '♣', value: 13 }, value: '13' },
  { card: { rank: 'A', suit: '♥', value: 14 }, value: '14' },
  { card: { rank: 'Joker', suit: 'Black', value: 15 }, value: '15' },
];

const KEYS: { keys: string[]; action: string; mode: string }[] = [
  { keys: ['Space', 'Enter'], action: 'Flip the next card', mode: 'Classic' },
  { keys: ['A'], action: 'Start or stop auto-play', mode: 'Classic' },
  { keys: ['S'], action: 'Skip to the end of the game', mode: 'Classic' },
  { keys: ['1', '2', '3'], action: 'Play that card from your hand', mode: 'Tactics' },
  { keys: ['Esc'], action: 'Pause', mode: 'Both' },
];

export default function Rules() {
  useTitle('How to play');
  return (
    <article className={`container ${styles.rules}`}>
      <header className={styles.head}>
        <span className="eyebrow">How to play</span>
        <h1>The rules of War</h1>
        <p className={styles.lead}>
          Two players, one shuffled deck of 54 cards, 27 each. Win a game by taking every card.
        </p>
      </header>

      <section aria-labelledby="values">
        <h2 id="values">Card values</h2>
        <p className="muted">Highest card wins. Suits never matter.</p>
        <ul className={styles.values}>
          {VALUES.map(({ card, value }) => (
            <li key={value}>
              <PlayingCard card={card} size="sm" />
              <span>{value}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.grid}>
        <section className={`glass ${styles.card}`} aria-labelledby="classic">
          <span className={styles.tag}>Luck</span>
          <h2 id="classic">Classic</h2>
          <ol>
            <li>Each round, both players flip the top card of their deck.</li>
            <li>The higher card wins both cards.</li>
            <li>The winner puts the cards, shuffled, at the bottom of their deck.</li>
          </ol>
        </section>

        <section className={`glass ${styles.card}`} aria-labelledby="tactics">
          <span className={`${styles.tag} ${styles.tagGold}`}>Strategy</span>
          <h2 id="tactics">Tactics</h2>
          <ol>
            <li>Each player holds a hand of 3 cards, drawn from the top of their deck.</li>
            <li>Both players choose a card at the same time, then reveal.</li>
            <li>
              The <b>Easy</b> computer plays a random card. The <b>Hard</b> computer counts cards:
              it knows every card you own (though not which are in your hand) and plays the weakest
              card likely to win.
            </li>
          </ol>
        </section>

        <section className={`glass ${styles.card} ${styles.war}`} aria-labelledby="war">
          <span className={`${styles.tag} ${styles.tagGold}`}>Tie</span>
          <h2 id="war">War</h2>
          <ol>
            <li>When the cards tie, each player puts 3 cards face down and plays 1 more.</li>
            <li>
              The higher card takes everything on the table. In Tactics, you choose that card.
            </li>
            <li>Another tie? The war repeats.</li>
            <li>A player without 4 cards for the war loses all their remaining cards.</li>
          </ol>
        </section>

        <section className={`glass ${styles.card}`} aria-labelledby="winning">
          <span className={styles.tag}>The end</span>
          <h2 id="winning">Winning</h2>
          <ol>
            <li>A game ends when one player has all 54 cards.</li>
            <li>
              Quick and Standard games stop at 50 or 200 rounds: whoever holds more cards wins.
            </li>
            <li>A match is 1 to 5 games, each with a fresh shuffle.</li>
          </ol>
        </section>
      </div>

      <section aria-labelledby="keys">
        <h2 id="keys">Keyboard</h2>
        <table className={styles.keys}>
          <thead>
            <tr>
              <th scope="col">Keys</th>
              <th scope="col">Action</th>
              <th scope="col">Mode</th>
            </tr>
          </thead>
          <tbody>
            {KEYS.map((row) => (
              <tr key={row.action}>
                <td>
                  {row.keys.map((key, i) => (
                    <span key={key}>
                      {i > 0 && ' '}
                      <kbd>{key}</kbd>
                    </span>
                  ))}
                </td>
                <td>{row.action}</td>
                <td className="muted">{row.mode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className={styles.cta}>
        <Link to="/play" className="btn btn-gold btn-lg">
          Got it, let's play <Icon name="arrowRight" />
        </Link>
      </div>
    </article>
  );
}
