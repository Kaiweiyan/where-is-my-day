// Theme choice (spec: 主題). index.html applies the saved theme before first paint with the same
// rules; keep THEME_BG and the resolve logic there in sync with this file.

import { useSyncExternalStore } from 'react';

export type ThemeId = 'a' | 'b' | 'c' | 'd';
export type LightThemeId = 'a' | 'b' | 'c';
export type ThemeChoice = ThemeId | 'system';

export const THEME_IDS: ThemeId[] = ['a', 'b', 'c', 'd'];
export const LIGHT_THEME_IDS: LightThemeId[] = ['a', 'b', 'c'];

/** Page background per theme; also used for <meta name="theme-color">. */
export const THEME_BG: Record<ThemeId, string> = {
  a: '#F3EADF',
  b: '#E2CFAF',
  c: '#F7F3EC',
  d: '#3B2F2A',
};

/** Swatches for the theme picker: background, card, accent. */
export const THEME_SWATCH: Record<ThemeId, [string, string, string]> = {
  a: ['#F3EADF', '#FBF6EF', '#B08968'],
  b: ['#E2CFAF', '#F6EDDF', '#9C5B34'],
  c: ['#F7F3EC', '#E4DBCF', '#A68A64'],
  d: ['#3B2F2A', '#4A3C35', '#D2A979'],
};

const KEY_THEME = 'theme';
const KEY_LIGHT = 'systemLightTheme';

const isChoice = (v: unknown): v is ThemeChoice =>
  v === 'system' || THEME_IDS.includes(v as ThemeId);
const isLight = (v: unknown): v is LightThemeId => LIGHT_THEME_IDS.includes(v as LightThemeId);

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore: the theme still applies for this visit
  }
}

export interface ThemeSettings {
  choice: ThemeChoice;
  systemLight: LightThemeId;
}

let settings: ThemeSettings = loadSettings();
const listeners = new Set<() => void>();
const darkQuery = () => window.matchMedia?.('(prefers-color-scheme: dark)');

function loadSettings(): ThemeSettings {
  const choice = read(KEY_THEME);
  const light = read(KEY_LIGHT);
  return { choice: isChoice(choice) ? choice : 'a', systemLight: isLight(light) ? light : 'a' };
}

export function resolveTheme(s: ThemeSettings, prefersDark: boolean): ThemeId {
  if (s.choice !== 'system') return s.choice;
  return prefersDark ? 'd' : s.systemLight;
}

function apply() {
  const theme = resolveTheme(settings, darkQuery()?.matches ?? false);
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_BG[theme]);
}

/** Applies the saved theme and follows the system light/dark setting while "System" is chosen. */
export function initTheme(): void {
  apply();
  darkQuery()?.addEventListener('change', apply);
}

export function setThemeSettings(next: Partial<ThemeSettings>): void {
  settings = { ...settings, ...next };
  write(KEY_THEME, settings.choice);
  write(KEY_LIGHT, settings.systemLight);
  apply();
  listeners.forEach((l) => l());
}

export function useThemeSettings(): ThemeSettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => settings,
  );
}
