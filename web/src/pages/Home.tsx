import { motion, useReducedMotion } from 'motion/react';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router';

import { HeroCards } from '../components/HeroCards';
import { Icon, type IconName } from '../components/Icon';
import { PlayingCard } from '../components/PlayingCard';
import { PARITY_ROUNDS, TEST_COUNT_LABEL } from '../content/facts';
import { MILESTONES } from '../content/journey';
import type { Card } from '../engine/cards';
import { useTitle } from '../hooks/useTitle';
import { PYPI_URL, RELEASES_URL } from '../links';
import styles from './Home.module.css';

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'brain',
    title: 'A computer that counts cards',
    text: 'Hard mode tracks every card you own and saves its best for the wars that matter.',
  },
  {
    icon: 'seed',
    title: 'Every match replayable',
    text: 'Each match has a seed. Classic seeds play out exactly the same here and in the terminal version.',
  },
  {
    icon: 'download',
    title: 'Match reports',
    text: 'Download a styled report of every round, rebuilt from just the seed and your choices.',
  },
  {
    icon: 'chart',
    title: 'Stats and history',
    text: 'Win rate, streaks, biggest wars and your recent matches, saved on your device.',
  },
  {
    icon: 'offline',
    title: 'Install it, play offline',
    text: 'Add War to your phone or desktop like an app. No internet needed once it has loaded.',
  },
  {
    icon: 'accessibility',
    title: 'Built for everyone',
    text: 'Full keyboard controls, screen reader announcements and a calmer reduced-motion mode.',
  },
];

const CLASH: [Card, Card] = [
  { rank: 'K', suit: '♠', value: 13 },
  { rank: '9', suit: '♥', value: 9 },
];
const HAND: Card[] = [
  { rank: '4', suit: '♣', value: 4 },
  { rank: 'J', suit: '♦', value: 11 },
  { rank: 'A', suit: '♥', value: 14 },
];

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'li';
}

/** Fades content up the first time it scrolls into view. */
function Reveal({ children, delay = 0, className, as = 'div' }: RevealProps) {
  const reduceMotion = useReducedMotion();
  const Tag = as === 'li' ? motion.li : motion.div;
  return (
    <Tag
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Tag>
  );
}

function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard not available: the command is visible to copy by hand.
    }
  };
  return (
    <button type="button" className={styles.copy} onClick={copy} aria-label={`Copy "${command}"`}>
      <Icon name={copied ? 'check' : 'copy'} />
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

export default function Home() {
  useTitle();
  return (
    <>
      {/* Hero ------------------------------------------------------------ */}
      <section className={`container ${styles.hero}`}>
        <div className={styles.heroText}>
          <Reveal>
            <span className="eyebrow">v{__APP_VERSION__} · Now in your browser</span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className={styles.title}>
              Flip. Clash.
              <br />
              <span className="gradient-text">Win the war.</span>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className={styles.lead}>
              The classic card game, rebuilt from a university assignment into a polished app. Trust
              your luck in <strong>Classic</strong>, or outthink a card-counting computer in{' '}
              <strong>Tactics</strong>.
            </p>
          </Reveal>
          <Reveal delay={0.24} className={styles.ctas}>
            <Link to="/play" className="btn btn-gold btn-lg">
              Play now <Icon name="arrowRight" />
            </Link>
            <Link to="/story" className="btn btn-lg">
              How it was built
            </Link>
          </Reveal>
          <Reveal delay={0.32}>
            <ul className={styles.perks}>
              <li>
                <Icon name="check" /> No sign-up
              </li>
              <li>
                <Icon name="check" /> Works offline
              </li>
              <li>
                <Icon name="check" /> Free and open source
              </li>
            </ul>
          </Reveal>
        </div>
        <HeroCards />
      </section>

      {/* Proof strip ----------------------------------------------------- */}
      <section className="container" aria-label="The project in numbers">
        <Reveal>
          <dl className={`glass ${styles.numbers}`}>
            <div>
              <dt>Front ends, one set of rules</dt>
              <dd>3</dd>
            </div>
            <div>
              <dt>Rounds checked: Python ⇄ TypeScript</dt>
              <dd>{PARITY_ROUNDS.toLocaleString('en')}</dd>
            </div>
            <div>
              <dt>Automated tests</dt>
              <dd>{TEST_COUNT_LABEL}</dd>
            </div>
            <div>
              <dt>Platforms</dt>
              <dd>4</dd>
            </div>
          </dl>
        </Reveal>
      </section>

      {/* Modes ------------------------------------------------------------ */}
      <section className={`container ${styles.section}`} aria-labelledby="modes-title">
        <Reveal className={styles.sectionHead}>
          <span className="eyebrow">Two ways to play</span>
          <h2 id="modes-title">Pure luck, or pure nerve.</h2>
        </Reveal>
        <div className={styles.modes}>
          <Reveal className={`glass ${styles.mode}`}>
            <div className={styles.modeArt}>
              <PlayingCard card={CLASH[0]} size="md" glow="win" className={styles.clashLeft} />
              <span className={styles.vs}>VS</span>
              <PlayingCard card={CLASH[1]} size="md" glow="lose" className={styles.clashRight} />
            </div>
            <span className={styles.modeTag}>Luck</span>
            <h3>Classic</h3>
            <p className="muted">
              Flip the top card. Higher card wins both. Tie? That's war: three cards face down, and
              the next flip takes everything.
            </p>
            <ul className={styles.modeList}>
              <li>Auto-play at three speeds, or skip to the end</li>
              <li>Same seed, same game as the terminal version</li>
            </ul>
          </Reveal>
          <Reveal className={`glass ${styles.mode}`} delay={0.1}>
            <div className={`${styles.modeArt} ${styles.handArt}`}>
              {HAND.map((card, i) => (
                <PlayingCard
                  key={card.rank}
                  card={card}
                  size="md"
                  glow={i === 1 ? 'human' : null}
                  style={{ rotate: `${(i - 1) * 10}deg`, translate: `0 ${i === 1 ? -14 : 4}px` }}
                />
              ))}
            </div>
            <span className={`${styles.modeTag} ${styles.modeTagGold}`}>Strategy</span>
            <h3>Tactics</h3>
            <p className="muted">
              Hold three cards and choose which to play. Waste your Aces early and the computer will
              punish you in the next war.
            </p>
            <ul className={styles.modeList}>
              <li>Easy or Hard computer: Hard counts every card</li>
              <li>Choose your war card when the stakes are highest</li>
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Features ---------------------------------------------------------- */}
      <section className={`container ${styles.section}`} aria-labelledby="features-title">
        <Reveal className={styles.sectionHead}>
          <span className="eyebrow">More than a flip</span>
          <h2 id="features-title">Small game. Serious build.</h2>
        </Reveal>
        <div className={styles.features}>
          {FEATURES.map((feature, i) => (
            <Reveal key={feature.title} delay={(i % 3) * 0.08} className={styles.feature}>
              <span className={styles.featureIcon}>
                <Icon name={feature.icon} />
              </span>
              <h3>{feature.title}</h3>
              <p className="muted">{feature.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Terminal ---------------------------------------------------------- */}
      <section
        className={`container ${styles.section} ${styles.terminalSection}`}
        aria-labelledby="terminal-title"
      >
        <Reveal className={styles.terminalText}>
          <span className="eyebrow">Also in your terminal</span>
          <h2 id="terminal-title">Same rules. Same shuffle. Same result.</h2>
          <p className="muted">
            War started as a Python program and it still is one, on PyPI and as standalone apps for
            Windows, macOS and Linux. The browser version reimplements its engine in TypeScript,
            down to Python's random number generator, so seed 7 deals the same three games in both.
          </p>
          <div className={styles.terminalLinks}>
            <Link to="/play?seed=7&games=3" className="btn btn-primary">
              Play seed 7 here <Icon name="arrowRight" />
            </Link>
            <a href={PYPI_URL} className="btn" target="_blank" rel="noreferrer">
              PyPI
            </a>
            <a href={RELEASES_URL} className="btn" target="_blank" rel="noreferrer">
              Downloads
            </a>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <div
            className={styles.terminal}
            role="figure"
            aria-label="The terminal version simulating seed 7"
          >
            <div className={styles.terminalBar}>
              <span />
              <span />
              <span />
              <p>war-card</p>
            </div>
            <pre>
              <code>
                <span className={styles.prompt}>$</span> pipx install war-card{'\n'}
                <span className={styles.prompt}>$</span> war-card --auto 3 --seed 7{'\n'}
                Game 1: <span className="human">Human wins</span> the game (104 rounds){'\n'}
                Game 2: <span className="computer">Computer wins</span> the game (279 rounds){'\n'}
                Game 3: <span className="computer">Computer wins</span> the game (591 rounds){'\n'}
                Final score : Human 1 - 2 Computer
              </code>
            </pre>
            <CopyCommand command="pipx install war-card" />
          </div>
        </Reveal>
      </section>

      {/* Journey ----------------------------------------------------------- */}
      <section className={`container ${styles.section}`} aria-labelledby="journey-title">
        <Reveal className={styles.sectionHead}>
          <span className="eyebrow">The story</span>
          <h2 id="journey-title">From assignment to product.</h2>
          <p className="muted">
            Built in public, one pull request at a time: clean code, tests, a terminal game, a
            release pipeline and now the web.
          </p>
        </Reveal>
        <ol className={styles.timeline}>
          {MILESTONES.map((milestone, i) => (
            <Reveal key={milestone.version} as="li" delay={i * 0.07} className={styles.milestone}>
              <span className={styles.milestoneVersion}>{milestone.version}</span>
              <h3>{milestone.title}</h3>
              <p className="muted">{milestone.summary}</p>
            </Reveal>
          ))}
        </ol>
        <Reveal className={styles.center}>
          <Link to="/story" className="btn">
            Read the full story <Icon name="arrowRight" />
          </Link>
        </Reveal>
      </section>

      {/* Final call --------------------------------------------------------- */}
      <section className="container">
        <Reveal>
          <div className={styles.finalCta}>
            <h2>The deck is shuffled.</h2>
            <p className="muted">27 cards each. One of you ends up with all 54.</p>
            <Link to="/play" className="btn btn-gold btn-lg">
              Deal me in <Icon name="arrowRight" />
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
