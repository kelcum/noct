import type { NowPlaying, Playtime } from './types';
import { gameKey } from './games';

export type RecapRange = 'week' | 'month' | 'year';

export interface RecapGame {
  key: string;
  placeId: number;
  name: string | null;
  iconUrl: string | null;
  ms: number;
}

export interface RecapBar {
  label: string;
  title: string;
  ms: number;
  now: boolean;
}

export interface Recap {
  range: RecapRange;
  title: string;
  totalMs: number;
  previousMs: number | null;
  daysPlayed: number;
  daysInRange: number;
  games: RecapGame[];
  gameCount: number;
  bars: RecapBar[];
  busiest: { title: string; ms: number } | null;
  streak: number;
  bestStreak: number;
}

const MIN_DAY_MS = 60_000;

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function shift(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

function span(from: Date, to: Date): Date[] {
  const out: Date[] = [];
  for (let d = from; d <= to; d = shift(d, 1)) out.push(d);
  return out;
}

export function withCurrent(p: Playtime, now: NowPlaying | null, at: Date): Playtime {
  if (!now) return p;
  const joined = new Date(now.joinedAt);
  if (!(joined < at)) return p;
  const key = gameKey(now.placeId, now.universeId);
  const days = { ...p.days };
  for (const d of span(shift(joined, 0), shift(at, 0))) {
    const from = Math.max(joined.getTime(), d.getTime());
    const to = Math.min(at.getTime(), shift(d, 1).getTime());
    const k = dayKey(d);
    days[k] = { ...days[k], [key]: (days[k]?.[key] ?? 0) + Math.max(0, Math.floor((to - from) / 1000)) };
  }
  const known = p.games[key];
  const games = {
    ...p.games,
    [key]: {
      placeId: now.placeId,
      universeId: now.universeId,
      name: now.game?.name ?? known?.name ?? null,
      creator: now.game?.creator ?? known?.creator ?? null,
      iconUrl: now.game?.iconUrl ?? known?.iconUrl ?? null,
    },
  };
  return { ...p, days, games };
}

export function buildRecap(p: Playtime, range: RecapRange, at: Date): Recap {
  const today = shift(at, 0);
  const from =
    range === 'week' ? shift(today, -6) : range === 'month' ? shift(today, -29) : new Date(today.getFullYear(), 0, 1);
  const days = span(from, today);
  const ofDay = (d: Date) => Object.values(p.days[dayKey(d)] ?? {}).reduce((a, b) => a + b, 0) * 1000;
  const sum = (list: Date[]) => list.reduce((a, d) => a + ofDay(d), 0);
  const played = (d: Date) => ofDay(d) >= MIN_DAY_MS;

  const perGame = new Map<string, number>();
  for (const d of days) {
    for (const [k, s] of Object.entries(p.days[dayKey(d)] ?? {})) perGame.set(k, (perGame.get(k) ?? 0) + s * 1000);
  }
  const games = [...perGame.entries()]
    .filter(([, ms]) => ms > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key, ms]) => {
      const g = p.games[key];
      return { key, placeId: g?.placeId ?? 0, name: g?.name ?? null, iconUrl: g?.iconUrl ?? null, ms };
    });

  const long = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
  const bars: RecapBar[] =
    range === 'year'
      ? Array.from({ length: 12 }, (_, m) => {
          const first = new Date(today.getFullYear(), m, 1);
          return {
            label: first.toLocaleDateString(undefined, { month: 'narrow' }),
            title: first.toLocaleDateString(undefined, { month: 'long' }),
            ms: sum(days.filter((d) => d.getMonth() === m)),
            now: m === today.getMonth(),
          };
        })
      : days.map((d, i) => ({
          label:
            range === 'week'
              ? d.toLocaleDateString(undefined, { weekday: 'short' })
              : (days.length - 1 - i) % 7 === 0
                ? d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
                : '',
          title: long(d),
          ms: ofDay(d),
          now: i === days.length - 1,
        }));

  let busiest: Recap['busiest'] = null;
  let run = 0;
  let bestStreak = 0;
  for (const d of days) {
    const ms = ofDay(d);
    if (ms > (busiest?.ms ?? 0)) busiest = { title: long(d), ms };
    run = played(d) ? run + 1 : 0;
    bestStreak = Math.max(bestStreak, run);
  }
  let streak = 0;
  for (let d = played(today) ? today : shift(today, -1); played(d); d = shift(d, -1)) streak++;

  const first = Object.keys(p.days).sort()[0];
  const before = range === 'year' ? null : span(shift(from, -days.length), shift(from, -1));
  return {
    range,
    title:
      range === 'week'
        ? 'My week on Roblox'
        : range === 'month'
          ? 'My last 30 days on Roblox'
          : `My ${today.getFullYear()} on Roblox`,
    totalMs: sum(days),
    previousMs: before && first && first <= dayKey(before[0]) ? sum(before) : null,
    daysPlayed: days.filter(played).length,
    daysInRange: days.length,
    games: games.slice(0, 5),
    gameCount: games.length,
    bars,
    busiest,
    streak,
    bestStreak: Math.max(bestStreak, streak),
  };
}

export function hoursLabel(ms: number): { value: string; unit: string } {
  const min = Math.floor(ms / 60_000);
  if (min < 60) return { value: String(min), unit: min === 1 ? 'minute' : 'minutes' };
  const h = Math.round(min / 6) / 10;
  return { value: h >= 100 ? String(Math.round(h)) : String(h), unit: h === 1 ? 'hour' : 'hours' };
}
