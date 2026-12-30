import { DEFAULT_HABITS, MuseumState, STORE_KEY, ThemeSetting } from '../data/museum';
import { validDate } from './dates';

const VALID_THEMES: ThemeSetting[] = ['auto', 'dawn', 'day', 'sunset', 'night'];

export function createInitialState(): MuseumState {
  return {
    habits: DEFAULT_HABITS.map((h) => ({ ...h })),
    goals: [],
    days: {},
    theme: 'auto',
  };
}

export function loadMuseumState(): { state: MuseumState; storageOK: boolean } {
  const base = createInitialState();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return { state: base, storageOK: true };
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      Array.isArray(parsed.habits) &&
      Array.isArray(parsed.goals) &&
      parsed.days &&
      typeof parsed.days === 'object'
    ) {
      const theme: ThemeSetting = VALID_THEMES.includes(parsed.theme)
        ? parsed.theme
        : 'auto';
      return {
        state: {
          ...base,
          ...parsed,
          theme,
        },
        storageOK: true,
      };
    }
    return { state: base, storageOK: true };
  } catch {
    return { state: base, storageOK: false };
  }
}

export function persistMuseumState(state: MuseumState): boolean {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function validateImportedState(value: unknown): value is MuseumState {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  if (!Array.isArray(v.habits) || !Array.isArray(v.goals) || !v.days || typeof v.days !== 'object') {
    return false;
  }
  const habitsValid = v.habits.every(
    (h) =>
      h &&
      typeof h === 'object' &&
      typeof (h as Record<string, unknown>).id === 'string' &&
      typeof (h as Record<string, unknown>).label === 'string' &&
      typeof (h as Record<string, unknown>).art === 'string'
  );
  if (!habitsValid) return false;

  const goalsValid = v.goals.every(
    (g) =>
      g &&
      typeof g === 'object' &&
      typeof (g as Record<string, unknown>).id === 'string' &&
      typeof (g as Record<string, unknown>).label === 'string' &&
      typeof (g as Record<string, unknown>).done === 'boolean'
  );
  if (!goalsValid) return false;

  const daysValid = Object.entries(v.days as Record<string, unknown>).every(([k, d]) => {
    if (!validDate(k) || !d || typeof d !== 'object') return false;
    const day = d as Record<string, unknown>;
    return (
      Array.isArray(day.done) &&
      day.done.every((x) => typeof x === 'string') &&
      typeof day.note === 'string'
    );
  });

  return daysValid;
}

export function exportMuseumBackup(state: MuseumState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'متحف-ساره-2027.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
