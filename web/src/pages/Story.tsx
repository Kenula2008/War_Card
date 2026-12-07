import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';

import { Icon, type IconName } from '../components/Icon';
import { PARITY_ROUNDS, TEST_COUNT_LABEL } from '../content/facts';
import { MILESTONES } from '../content/journey';
import { useTitle } from '../hooks/useTitle';
import { PYPI_URL, RELEASES_URL, REPO_URL } from '../links';
import styles from './Story.module.css';

const STACK = [
  'Python',
  'rich',
  'pytest',
  'GitHub Actions',
  'PyInstaller',
  'React',
  'TypeScript',
  'Vite',
  'Vitest',
  'Motion',
  'PWA',
];

const PRACTICES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'check',
    title: `${TEST_COUNT_LABEL} automated tests`,
    text: 'pytest for the Python package, Vitest and Testing Library for the web app. Every pull request runs them all.',
  },
  {
    icon: 'layers',
    title: 'CI on 8 environments',
    text: 'Python 3.10 to 3.15 on Linux, plus Windows; the web app is linted, type-checked, tested and built on every push.',
  },
  {
    icon: 'sparkles',
    title: 'One-tag releases',
    text: 'A version tag builds the PyPI package and apps for three operating systems, tries each one, then publishes.',
  },
  {
    icon: 'accessibility',
    title: 'Accessible by default',
    text: 'Native dialogs and radio groups, a live region that announces every round, full keyboard play and reduced motion.',
  },
  {
    icon: 'offline',
    title: 'Installable and offline',
    text: 'A service worker caches the app, and fonts are trimmed to the Latin files so the offline download stays small.',
  },
  {
    icon: 'brain',
    title: 'Small, honest data',
    text: 'A saved match is just its seed, settings and your choices. The full report is rebuilt by replaying the engine.',
  },
];

export default function Story() {
  useTitle('How it was built');
  const reduceMotion = useReducedMotion();
  const appear = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-60px' },
          transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <article className={styles.story}>
      <header className={`container ${styles.head}`}>
        <span className="eyebrow">Case study</span>
        <h1>
          From assignment <span className="gradient-text">to product.</span>
        </h1>
        <p className={styles.lead}>
          War began as coursework for a Foundation-year programming module: one Python script that
          simulated the card game and logged every round. It was then rebuilt step by step, each
          step a reviewed pull request, into a tested, released product with a terminal app,
          standalone downloads and this website.
        </p>
        <ul className={styles.stack} aria-label="Technologies">
          {STACK.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div className={styles.links}>
          <a href={REPO_URL} className="btn btn-primary" target="_blank" rel="noreferrer">
            <Icon name="github" /> Source on GitHub
          </a>
          <a href={PYPI_URL} className="btn" target="_blank" rel="noreferrer">
            <Icon name="terminal" /> PyPI
          </a>
          <a href={RELEASES_URL} className="btn" target="_blank" rel="noreferrer">
            <Icon name="download" /> Downloads
          </a>
        </div>
      </header>

      {/* Timeline ---------------------------------------------------------- */}
      <section className="container" aria-labelledby="timeline-title">
        <h2 id="timeline-title" className={styles.sectionTitle}>
          Five versions
        </h2>
        <ol className={styles.timeline}>
          {MILESTONES.map((milestone, i) => (
            <motion.li key={milestone.version} className={styles.step} {...appear(i * 0.04)}>
              <div className={styles.stepMarker}>
                <span>{milestone.version}</span>
              </div>
              <div className={`glass ${styles.stepCard}`}>
                <h3>{milestone.title}</h3>
                <p className={styles.stepSummary}>{milestone.summary}</p>
                <ul className={styles.stepDetails}>
                  {milestone.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
                <div className={styles.stepFoot}>
                  <ul className={styles.skills} aria-label="Skills">
                    {milestone.skills.map((skill) => (
                      <li key={skill}>{skill}</li>
                    ))}
                  </ul>
                  {milestone.link && (
                    <a
                      href={milestone.link.href}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.stepLink}
                    >
                      {milestone.link.label} <Icon name="arrowRight" />
                    </a>
                  )}
                </div>
              </div>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* Architecture -------------------------------------------------------- */}
      <section className={`container ${styles.section}`} aria-labelledby="architecture-title">
        <h2 id="architecture-title" className={styles.sectionTitle}>
          One set of rules, three front ends
        </h2>
        <p className={styles.sectionLead}>
          From the first refactor, the game engine has never printed anything or read a key. It only
          plays rounds and reports what happened, so every interface is a thin layer on top.
        </p>
        <motion.figure className={styles.diagram} {...appear()}>
          <div className={styles.diagramRow}>
            <div className={`${styles.node} ${styles.nodeEngine}`}>
              <span className={styles.nodeKind}>Python</span>
              <b>Game engine</b>
              <code>war_card/game.py</code>
            </div>
            <div className={styles.fanOut} aria-hidden="true" />
            <div className={styles.column}>
              <div className={styles.node}>
                <span className={styles.nodeKind}>rich</span>
                <b>Terminal game</b>
              </div>
              <div className={styles.node}>
                <span className={styles.nodeKind}>CLI</span>
                <b>Simulations</b>
              </div>
              <div className={styles.node}>
                <span className={styles.nodeKind}>PyInstaller</span>
                <b>Desktop apps</b>
              </div>
            </div>
          </div>
          <div className={styles.parityLink}>
            <span className={styles.parityLine} aria-hidden="true" />
            <span className={styles.parityLabel}>
              <code>shared/engine-parity.json</code> · {PARITY_ROUNDS.toLocaleString('en')} rounds
              both engines must match
            </span>
            <span className={styles.parityLine} aria-hidden="true" />
          </div>
          <div className={styles.diagramRow}>
            <div className={`${styles.node} ${styles.nodeEngine} ${styles.nodeTs}`}>
              <span className={styles.nodeKind}>TypeScript</span>
              <b>Game engine</b>
              <code>web/src/engine/</code>
            </div>
            <div className={styles.fanOut} aria-hidden="true" />
            <div className={styles.column}>
              <div className={styles.node}>
                <span className={styles.nodeKind}>React</span>
                <b>This website</b>
              </div>
              <div className={styles.node}>
                <span className={styles.nodeKind}>PWA</span>
                <b>Installed app</b>
              </div>
            </div>
          </div>
          <figcaption className="visually-hidden">
            The Python engine drives the terminal game, simulations and desktop apps. A shared
            fixture of {PARITY_ROUNDS} rounds checks that the TypeScript engine, which drives the
            website and installed app, plays identically.
          </figcaption>
        </motion.figure>
      </section>

      {/* The hard part --------------------------------------------------------- */}
      <section
        className={`container ${styles.section} ${styles.deepDive}`}
        aria-labelledby="hard-title"
      >
        <motion.div className={styles.deepText} {...appear()}>
          <span className="eyebrow">The interesting problem</span>
          <h2 id="hard-title" className={styles.sectionTitle}>
            Making two languages shuffle the same deck
          </h2>
          <p>
            Rewriting the rules in TypeScript was the easy part. The goal was stricter: a seed
            should deal the same cards in the browser as in the terminal, so a match can be replayed
            anywhere.
          </p>
          <p>
            That meant porting Python's random number generator itself: the Mersenne Twister, its
            seeding, and the exact way <code>random.shuffle</code> draws numbers. A Python script
            records what the real engine does for fixed seeds: raw random numbers, shuffles and{' '}
            {PARITY_ROUNDS.toLocaleString('en')} rounds of play. The TypeScript tests must reproduce
            every one, and a Python test fails if the engine changes without that file being
            regenerated.
          </p>
          <p>
            The payoff goes beyond replays: a saved match only needs its seed and your card choices.
            The stats page rebuilds the full round-by-round report on demand.
          </p>
        </motion.div>
        <motion.pre className={styles.code} {...appear(0.1)}>
          <code>
            <span className={styles.comment}>{'// web/src/engine/random.ts'}</span>
            {'\n'}
            <span className={styles.kw}>nextUint32</span>():{' '}
            <span className={styles.type}>number</span> {'{'}
            {'\n'}
            {'  '}
            <span className={styles.kw}>if</span> (this.index {'>='} N) this.twist();{'\n'}
            {'  '}
            <span className={styles.kw}>let</span> y = this.mt[this.index++];{'\n'}
            {'  '}y ^= y {'>>>'} <span className={styles.num}>11</span>;{'\n'}
            {'  '}y ^= (y {'<<'} <span className={styles.num}>7</span>) &amp;{' '}
            <span className={styles.num}>0x9d2c5680</span>;{'\n'}
            {'  '}y ^= (y {'<<'} <span className={styles.num}>15</span>) &amp;{' '}
            <span className={styles.num}>0xefc60000</span>;{'\n'}
            {'  '}y ^= y {'>>>'} <span className={styles.num}>18</span>;{'\n'}
            {'  '}
            <span className={styles.kw}>return</span> y {'>>>'}{' '}
            <span className={styles.num}>0</span>;{'\n'}
            {'}'}
            {'\n\n'}
            <span className={styles.comment}>{'// parity.test.ts'}</span>
            {'\n'}
            expect(results.map(describeGame)).toEqual(python);{'\n'}
            <span className={styles.pass}>✓ whole matches match Python round by round</span>
          </code>
        </motion.pre>
      </section>

      {/* Practices --------------------------------------------------------------- */}
      <section className={`container ${styles.section}`} aria-labelledby="practices-title">
        <h2 id="practices-title" className={styles.sectionTitle}>
          How it's kept honest
        </h2>
        <div className={styles.practices}>
          {PRACTICES.map((practice, i) => (
            <motion.div
              key={practice.title}
              className={styles.practice}
              {...appear((i % 3) * 0.06)}
            >
              <span className={styles.practiceIcon}>
                <Icon name={practice.icon} />
              </span>
              <h3>{practice.title}</h3>
              <p className="muted">{practice.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className={`container ${styles.section} ${styles.end}`}>
        <h2>Now see how it plays.</h2>
        <Link to="/play" className="btn btn-gold btn-lg">
          Play War <Icon name="arrowRight" />
        </Link>
      </section>
    </article>
  );
}
