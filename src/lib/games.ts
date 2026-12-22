import type { NowPlaying, Settings, Visit } from './types';

export function gameKey(placeId: number, universeId: number | null | undefined): string {
  return universeId ? `universe:${universeId}` : `place:${placeId}`;
}

type Place = { placeId: number; universeId: number | null };

export function knownUniverses(visits: Visit[], now: NowPlaying | null = null): Map<number, number> {
  const known = new Map<number, number>();
  for (const v of [...visits, ...(now ? [now] : [])]) if (v.universeId) known.set(v.placeId, v.universeId);
  return known;
}

export function keyOf(game: Place, visits: Visit[], now: NowPlaying | null = null): string {
  return gameKey(game.placeId, game.universeId ?? knownUniverses(visits, now).get(game.placeId));
}

export function profileForGame(
  settings: Pick<Settings, 'games'>,
  placeId: number,
  universeId: number | null | undefined,
): string | null {
  const byUniverse = universeId ? settings.games.profiles[`universe:${universeId}`] : undefined;
  return byUniverse ?? settings.games.profiles[`place:${placeId}`] ?? null;
}

export interface GameTotal {
  key: string;
  placeId: number;
  universeId: number | null;
  name: string | null;
  creator: string | null;
  iconUrl: string | null;
  totalMs: number;
  visits: number;
  lastJoinedAt: string;
}

export function totalsByGame(visits: Visit[], now: Date = new Date()): GameTotal[] {
  const totals = new Map<string, GameTotal>();
  const universes = knownUniverses(visits);
  for (const v of visits) {
    const universeId = v.universeId ?? universes.get(v.placeId) ?? null;
    const key = gameKey(v.placeId, universeId);
    const end = v.leftAt ? new Date(v.leftAt).getTime() : now.getTime();
    const ms = Math.max(0, end - new Date(v.joinedAt).getTime());
    const t = totals.get(key);
    if (t) {
      t.totalMs += ms;
      t.visits += 1;
      if (v.joinedAt > t.lastJoinedAt) {
        t.lastJoinedAt = v.joinedAt;
        t.name = v.name ?? t.name;
        t.creator = v.creator ?? t.creator;
        t.iconUrl = v.iconUrl ?? t.iconUrl;
      } else {
        t.name ??= v.name;
        t.creator ??= v.creator;
        t.iconUrl ??= v.iconUrl;
      }
    } else {
      totals.set(key, {
        key,
        placeId: v.placeId,
        universeId,
        name: v.name,
        creator: v.creator,
        iconUrl: v.iconUrl,
        totalMs: ms,
        visits: 1,
        lastJoinedAt: v.joinedAt,
      });
    }
  }
  return [...totals.values()].sort((a, b) => b.totalMs - a.totalMs);
}

export interface RecentGame {
  key: string;
  placeId: number;
  universeId: number | null;
  name: string | null;
  creator: string | null;
  iconUrl: string | null;
  at: string;
  visit: Visit | null;
  now: NowPlaying | null;
}

export function recentGames(visits: Visit[], now: NowPlaying | null, limit = Infinity): RecentGame[] {
  const games = new Map<string, RecentGame>();
  const universes = knownUniverses(visits, now);
  const universeOf = (v: Visit | NowPlaying) => v.universeId ?? universes.get(v.placeId) ?? null;
  if (now) {
    const key = gameKey(now.placeId, universeOf(now));
    games.set(key, {
      key,
      placeId: now.placeId,
      universeId: universeOf(now),
      name: now.game?.name ?? null,
      creator: now.game?.creator ?? null,
      iconUrl: now.game?.iconUrl ?? null,
      at: now.joinedAt,
      visit: null,
      now,
    });
  }
  for (const v of [...visits].sort((a, b) => b.joinedAt.localeCompare(a.joinedAt))) {
    const key = gameKey(v.placeId, universeOf(v));
    const known = games.get(key);
    if (known) {
      known.name ??= v.name;
      known.creator ??= v.creator;
      known.iconUrl ??= v.iconUrl;
      known.visit ??= v;
      continue;
    }
    games.set(key, {
      key,
      placeId: v.placeId,
      universeId: universeOf(v),
      name: v.name,
      creator: v.creator,
      iconUrl: v.iconUrl,
      at: v.joinedAt,
      visit: v,
      now: null,
    });
  }
  return [...games.values()].slice(0, limit);
}

const tiles = new Map<number, string>();

export function tileId(g: RecentGame, games: RecentGame[]): string {
  const known = tiles.get(g.placeId);
  if (!known) {
    tiles.set(g.placeId, g.key);
    return g.key;
  }
  const taken = games.some((o) => o.key !== g.key && (o.key === known || tiles.get(o.placeId) === known));
  return taken ? g.key : known;
}

export function titleScale(name: string): number {
  const n = [...name].length;
  if (n <= 13) return 1;
  if (n <= 22) return 0.76;
  if (n <= 36) return 0.58;
  return 0.46;
}

export function matchesQuery(v: Visit, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [v.name, v.creator, v.location, String(v.placeId)].some((f) => f?.toLowerCase().includes(q));
}

export function hotkeyLabel(hotkey: string | null | undefined): string {
  if (!hotkey) return 'None';
  return hotkey
    .split('+')
    .map((part) => {
      if (part.startsWith('Key') && part.length === 4) return part.slice(3);
      if (part.startsWith('Digit') && part.length === 6) return part.slice(5);
      if (part === 'CmdOrCtrl' || part === 'CommandOrControl') return 'Ctrl';
      if (part === 'Super') return 'Win';
      return part;
    })
    .join(' + ');
}
