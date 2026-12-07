import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';

import { setMuted } from '../audio/sound';
import { loadPrefs, type Prefs, savePrefs } from '../storage/prefs';
import { PrefsContext } from './prefsContext';

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);

  useEffect(() => {
    savePrefs(prefs);
    setMuted(prefs.muted);
  }, [prefs]);

  const updatePrefs = useCallback(
    (changes: Partial<Prefs>) => setPrefs((current) => ({ ...current, ...changes })),
    [],
  );
  const value = useMemo(() => ({ prefs, updatePrefs }), [prefs, updatePrefs]);
  return <PrefsContext value={value}>{children}</PrefsContext>;
}
