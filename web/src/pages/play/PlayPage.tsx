import { useCallback, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

import {
  type MatchSettings,
  MAX_GAMES,
  MIN_GAMES,
  randomSeed,
  SEED_LIMIT,
} from '../../engine/match';
import { useTitle } from '../../hooks/useTitle';
import { MatchSession } from '../../session/MatchSession';
import { createRecord, saveRecord } from '../../storage/history';
import { isSettings, loadSettings, saveSettings } from '../../storage/prefs';
import { MatchSummary } from './MatchSummary';
import { Setup } from './Setup';
import { Table } from './Table';

type Stage =
  | { name: 'setup' }
  | { name: 'playing'; session: MatchSession }
  | { name: 'summary'; session: MatchSession };

/**
 * Settings can come from the address, e.g. /play?seed=7&games=3&mode=classic,
 * which the home page and the stats page use for "play this seed".
 */
function fromAddress(params: URLSearchParams): { settings: MatchSettings; seed: number | null } {
  const saved = loadSettings();
  const candidate = {
    mode: params.get('mode') ?? saved.mode,
    length: params.get('length') ?? (params.has('seed') ? 'full' : saved.length),
    difficulty: params.get('difficulty') ?? saved.difficulty,
    games: Number(params.get('games') ?? saved.games),
  };
  const settings = isSettings(candidate) ? candidate : saved;
  const seed = Number(params.get('seed'));
  const validSeed = params.has('seed') && Number.isInteger(seed) && seed >= 0 && seed < SEED_LIMIT;
  return { settings, seed: validSeed ? seed : null };
}

export default function PlayPage() {
  const [params, setParams] = useSearchParams();
  const [initial, setInitial] = useState(() => fromAddress(params));
  const [stage, setStage] = useState<Stage>({ name: 'setup' });
  const saved = useRef<MatchSession | null>(null);

  useTitle(
    stage.name === 'setup' ? 'New match' : stage.name === 'playing' ? 'Playing' : 'Match results',
  );

  const start = useCallback(
    (settings: MatchSettings, seed: number | null) => {
      saveSettings(settings);
      if (params.size > 0) setParams({}, { replace: true });
      setInitial({ settings, seed: null });
      const games = Math.min(MAX_GAMES, Math.max(MIN_GAMES, settings.games));
      setStage({
        name: 'playing',
        session: new MatchSession({ ...settings, games }, seed ?? randomSeed()),
      });
    },
    [params.size, setParams],
  );

  /** Save the finished match (once) and show the results. */
  const finish = useCallback(() => {
    if (stage.name !== 'playing') return;
    const { session } = stage;
    if (saved.current !== session) {
      saved.current = session;
      saveRecord(
        createRecord(
          session.settings,
          session.seed,
          session.startedAt,
          session.choiceLog,
          session.finishedResults,
        ),
      );
    }
    setStage({ name: 'summary', session });
  }, [stage]);

  if (stage.name === 'playing') {
    const { session } = stage;
    return (
      <Table
        key={`${session.seed}-${session.startedAt.getTime()}`}
        session={session}
        onMatchOver={finish}
        onRestart={() => start(session.settings, null)}
        onQuit={() => setStage({ name: 'setup' })}
      />
    );
  }

  if (stage.name === 'summary') {
    const { session } = stage;
    return (
      <MatchSummary
        results={session.finishedResults}
        settings={session.settings}
        seed={session.seed}
        startedAt={session.startedAt}
        onRematch={() => start(session.settings, null)}
        onChangeSettings={() => setStage({ name: 'setup' })}
      />
    );
  }

  return <Setup initial={initial.settings} initialSeed={initial.seed} onStart={start} />;
}
