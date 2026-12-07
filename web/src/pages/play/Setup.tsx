import { type FormEvent, useId, useState } from 'react';

import { Icon } from '../../components/Icon';
import { PlayingCard } from '../../components/PlayingCard';
import type { Card } from '../../engine/cards';
import type { Length, Mode } from '../../engine/game';
import { type MatchSettings, MAX_GAMES, SEED_LIMIT } from '../../engine/match';
import type { Difficulty } from '../../engine/strategies';
import styles from './Setup.module.css';

interface Props {
  initial: MatchSettings;
  initialSeed: number | null;
  onStart: (settings: MatchSettings, seed: number | null) => void;
}

const MODES: { value: Mode; name: string; tag: string; text: string; cards: Card[] }[] = [
  {
    value: 'classic',
    name: 'Classic',
    tag: 'Luck',
    text: 'Flip the top card; the higher card wins. Watch, auto-play or skip to the end.',
    cards: [{ rank: 'A', suit: '♠', value: 14 }],
  },
  {
    value: 'tactics',
    name: 'Tactics',
    tag: 'Strategy',
    text: 'Hold three cards and choose which one to play, against an Easy or Hard computer.',
    cards: [
      { rank: '7', suit: '♦', value: 7 },
      { rank: 'Q', suit: '♣', value: 12 },
      { rank: '3', suit: '♥', value: 3 },
    ],
  },
];

const LENGTHS: { value: Length; name: string; text: string }[] = [
  { value: 'quick', name: 'Quick', text: '50 rounds' },
  { value: 'standard', name: 'Standard', text: '200 rounds' },
  { value: 'full', name: 'Full', text: 'Until someone has all 54' },
];

const DIFFICULTIES: { value: Difficulty; name: string; text: string }[] = [
  { value: 'easy', name: 'Easy', text: 'Plays a random card' },
  { value: 'hard', name: 'Hard', text: 'Counts every card you own' },
];

function Choice<T extends string | number>({
  name,
  value,
  checked,
  onChange,
  title,
  text,
  className = '',
}: {
  name: string;
  value: T;
  checked: boolean;
  onChange: (value: T) => void;
  title: string;
  text?: string;
  className?: string;
}) {
  return (
    <label className={`${styles.choice} ${checked ? styles.checked : ''} ${className}`}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="visually-hidden"
      />
      <span className={styles.choiceTitle}>{title}</span>
      {text && <span className={styles.choiceText}>{text}</span>}
    </label>
  );
}

export function Setup({ initial, initialSeed, onStart }: Props) {
  const [settings, setSettings] = useState<MatchSettings>(initial);
  const [seedText, setSeedText] = useState(initialSeed === null ? '' : String(initialSeed));
  const id = useId();
  const update = (changes: Partial<MatchSettings>) => setSettings((s) => ({ ...s, ...changes }));

  const seed = seedText.trim() === '' ? null : Number(seedText);
  const seedValid = seed === null || (Number.isInteger(seed) && seed >= 0 && seed < SEED_LIMIT);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (seedValid) onStart(settings, seed);
  };

  return (
    <form className={`container ${styles.setup}`} onSubmit={submit}>
      <header className={styles.head}>
        <span className="eyebrow">New match</span>
        <h1>Set up your match</h1>
      </header>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>Mode</legend>
        <div className={styles.modes}>
          {MODES.map((mode) => {
            const checked = settings.mode === mode.value;
            return (
              <label
                key={mode.value}
                className={`glass ${styles.mode} ${checked ? styles.checked : ''}`}
              >
                <input
                  type="radio"
                  name={`${id}-mode`}
                  value={mode.value}
                  checked={checked}
                  onChange={() => update({ mode: mode.value })}
                  className="visually-hidden"
                />
                <span className={styles.modeArt} aria-hidden="true">
                  {mode.cards.map((card, i) => (
                    <PlayingCard
                      key={i}
                      card={card}
                      size="sm"
                      style={
                        mode.cards.length > 1
                          ? { rotate: `${(i - 1) * 9}deg`, translate: `0 ${i === 1 ? -6 : 2}px` }
                          : undefined
                      }
                    />
                  ))}
                </span>
                <span className={styles.modeBody}>
                  <span className={styles.modeTop}>
                    <span className={styles.modeName}>{mode.name}</span>
                    <span className={styles.modeTag}>{mode.tag}</span>
                  </span>
                  <span className={styles.choiceText}>{mode.text}</span>
                </span>
                <span className={styles.radioDot} aria-hidden="true" />
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>Length of each game</legend>
        <div className={styles.row}>
          {LENGTHS.map((length) => (
            <Choice
              key={length.value}
              name={`${id}-length`}
              value={length.value}
              checked={settings.length === length.value}
              onChange={(value) => update({ length: value })}
              title={length.name}
              text={length.text}
            />
          ))}
        </div>
      </fieldset>

      {settings.mode === 'tactics' && (
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Computer</legend>
          <div className={styles.row}>
            {DIFFICULTIES.map((difficulty) => (
              <Choice
                key={difficulty.value}
                name={`${id}-difficulty`}
                value={difficulty.value}
                checked={settings.difficulty === difficulty.value}
                onChange={(value) => update({ difficulty: value })}
                title={difficulty.name}
                text={difficulty.text}
              />
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className={styles.group}>
        <legend className={styles.legend}>Games in the match</legend>
        <div className={`${styles.row} ${styles.games}`}>
          {Array.from({ length: MAX_GAMES }, (_, i) => i + 1).map((games) => (
            <Choice
              key={games}
              name={`${id}-games`}
              value={games}
              checked={settings.games === games}
              onChange={(value) => update({ games: value })}
              title={String(games)}
              className={styles.gameChoice}
            />
          ))}
        </div>
      </fieldset>

      <details className={styles.advanced} open={initialSeed !== null}>
        <summary>
          <Icon name="seed" /> Replay a seed
        </summary>
        <label className={styles.seedField}>
          <span>
            Every match has a seed. The same seed and settings deal the same cards, and Classic
            matches play exactly as they do in the terminal version.
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={SEED_LIMIT - 1}
            placeholder="Random"
            value={seedText}
            onChange={(event) => setSeedText(event.target.value)}
            aria-invalid={!seedValid}
            aria-describedby={seedValid ? undefined : `${id}-seed-error`}
          />
          {!seedValid && (
            <span id={`${id}-seed-error`} className={styles.error}>
              Use a whole number from 0 to {(SEED_LIMIT - 1).toLocaleString('en')}.
            </span>
          )}
        </label>
      </details>

      <div className={styles.start}>
        <button type="submit" className="btn btn-gold btn-lg" disabled={!seedValid}>
          Deal the cards <Icon name="arrowRight" />
        </button>
      </div>
    </form>
  );
}
