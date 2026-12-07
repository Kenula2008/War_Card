/** The player's preferences and last match settings, remembered between visits. */

import type { Length, Mode } from '../engine/game';
import { DEFAULT_SETTINGS, MAX_GAMES, type MatchSettings, MIN_GAMES } from '../engine/match';
import type { Difficulty } from '../engine/strategies';
import { isObject, readJson, writeJson } from './storage';

export type Speed = 'relaxed' | 'normal' | 'fast';

export interface Prefs {
  muted: boolean;
  speed: Speed;
}

export const DEFAULT_PREFS: Prefs = { muted: false, speed: 'normal' };

const MODES: Mode[] = ['classic', 'tactics'];
const LENGTHS: Length[] = ['quick', 'standard', 'full'];
const DIFFICULTIES: Difficulty[] = ['easy', 'hard'];
const SPEEDS: Speed[] = ['relaxed', 'normal', 'fast'];

export function isSettings(value: unknown): value is MatchSettings {
  return (
    isObject(value) &&
    MODES.includes(value.mode as Mode) &&
    LENGTHS.includes(value.length as Length) &&
    DIFFICULTIES.includes(value.difficulty as Difficulty) &&
    Number.isInteger(value.games) &&
    (value.games as number) >= MIN_GAMES &&
    (value.games as number) <= MAX_GAMES
  );
}

const isPrefs = (value: unknown): value is Prefs =>
  isObject(value) && typeof value.muted === 'boolean' && SPEEDS.includes(value.speed as Speed);

export const loadSettings = (): MatchSettings => readJson('settings', DEFAULT_SETTINGS, isSettings);
export const saveSettings = (settings: MatchSettings) => writeJson('settings', settings);

export const loadPrefs = (): Prefs => readJson('prefs', DEFAULT_PREFS, isPrefs);
export const savePrefs = (prefs: Prefs) => writeJson('prefs', prefs);
