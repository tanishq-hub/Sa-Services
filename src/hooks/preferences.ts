import { useSyncExternalStore } from 'react';

export type Language = 'en' | 'hi' | 'mr';
type Preferences = {
  theme: 'light' | 'dark' | 'system';
  language: Language;
  larger: boolean;
  contrast: boolean;
  reduce: boolean;
};

const key = 'sa.display';
export const defaults: Preferences = {
  theme: 'system', language: 'en', larger: false, contrast: false, reduce: false,
};
const dark = matchMedia('(prefers-color-scheme: dark)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const subscribers = new Set<() => void>();
let settings = defaults;
try {
  const value = JSON.parse(localStorage.getItem(key) || '{}');
  settings = {
    theme: ['light','dark'].includes(value.theme) ? value.theme : 'system',
    language: ['hi','mr'].includes(value.language) ? value.language : 'en',
    larger: value.larger === true, contrast: value.contrast === true, reduce: value.reduce === true,
  };
} catch { /* Storage may be unavailable in private browsing. */ }

function snapshot() {
  return {
    ...settings,
    isDark: settings.theme === 'system' ? dark.matches : settings.theme === 'dark',
    reduceMotion: reduced.matches || settings.reduce,
  };
}
let current = snapshot();

function apply() {
  current = snapshot();
  const root = document.documentElement;
  root.lang = current.language;
  root.dataset.theme = current.isDark ? 'dark' : 'light';
  root.classList.toggle('sa-large', current.larger);
  root.classList.toggle('sa-contrast', current.contrast);
  root.classList.toggle('sa-reduce', current.reduceMotion);
  subscribers.forEach(update => update());
}
apply();
dark.addEventListener('change', apply);
reduced.addEventListener('change', apply);

export function setPreferences(change: Partial<Preferences>) {
  settings = { ...settings, ...change };
  apply();
  try { localStorage.setItem(key, JSON.stringify(settings)); } catch { /* Use in-memory preferences. */ }
}
function subscribe(listener: () => void) {
  subscribers.add(listener);
  return () => { subscribers.delete(listener); };
}
export function usePreferences() {
  return useSyncExternalStore(subscribe, () => current);
}
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => current.reduceMotion);
}
