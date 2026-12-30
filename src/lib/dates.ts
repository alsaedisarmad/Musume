import { LightingMood, ThemeSetting } from '../data/museum';

const arFormatter = new Intl.NumberFormat('ar-SA', { useGrouping: false });
const dateLabelFormatter = new Intl.DateTimeFormat('ar-SA', {
  calendar: 'gregory',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const shortDateFormatter = new Intl.DateTimeFormat('ar-SA', {
  calendar: 'gregory',
  day: 'numeric',
  month: 'short',
});
const clockFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function ar(n: number): string {
  return arFormatter.format(n);
}

export function toIso(d: Date): string {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}

export function dateObj(s: string): Date {
  return new Date(`${s}T12:00:00`);
}

export function validDate(s: string): boolean {
  return /^2027-\d{2}-\d{2}$/.test(s) && toIso(dateObj(s)) === s;
}

export function labelDate(s: string): string {
  return dateLabelFormatter.format(dateObj(s));
}

export function startDate(): string {
  const d = toIso(new Date());
  return d < '2027-01-01' ? '2027-01-01' : d > '2027-12-31' ? '2027-12-31' : d;
}

export function shiftDate(current: string, by: number): string {
  const d = dateObj(current);
  d.setDate(d.getDate() + by);
  const next = toIso(d);
  return validDate(next) ? next : current;
}

export function getTimeSnapshot(theme: ThemeSetting): {
  clock: string;
  realDate: string;
  clockLabel: string;
  greeting: string;
  autoMood: LightingMood;
  mode: LightingMood;
} {
  const now = new Date();
  const h = now.getHours();
  const autoMood: LightingMood =
    h >= 5 && h < 8
      ? 'dawn'
      : h >= 8 && h < 17
      ? 'day'
      : h >= 17 && h < 20
      ? 'sunset'
      : 'night';
  const mode: LightingMood = theme === 'auto' ? autoMood : theme;
  const isMorning = autoMood === 'day' || autoMood === 'dawn';

  return {
    clock: clockFormatter.format(now),
    realDate: shortDateFormatter.format(now),
    clockLabel: isMorning ? 'صباح النور' : 'مساء الفنون',
    greeting: isMorning ? 'صباح الفن، ساره.' : 'مساء الفن، ساره.',
    autoMood,
    mode,
  };
}
