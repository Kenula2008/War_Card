import { createContext, useContext } from 'react';

import { DEFAULT_PREFS, type Prefs } from '../storage/prefs';

export interface PrefsValue {
  prefs: Prefs;
  updatePrefs: (changes: Partial<Prefs>) => void;
}

export const PrefsContext = createContext<PrefsValue>({
  prefs: DEFAULT_PREFS,
  updatePrefs: () => {},
});

export const usePrefs = () => useContext(PrefsContext);
