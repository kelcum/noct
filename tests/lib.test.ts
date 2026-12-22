import { describe, expect, it } from 'vitest';
import catalogJson from '../src-tauri/resources/flags/catalog.json';
import {
  buildRows,
  categoryCounts,
  filterRows,
  kindOf,
  normalizeValue,
  parseFlagJson,
  verificationBadge,
} from '../src/lib/flags';
import {
  balancedColumns,
  bytes,
  compareVersions,
  duration,
  fpsCapLabel,
  minorVersion,
  percent,
  rangeLabel,
  relativeTime,
  serverKindLabel,
  signedValue,
} from '../src/lib/format';
import {
  gameKey,
  hotkeyLabel,
  keyOf,
  matchesQuery,
  profileForGame,
  recentGames,
  tileId,
  titleScale,
  totalsByGame,
} from '../src/lib/games';
import type { Visit } from '../src/lib/types';
import type { Catalog } from '../src/lib/types';
import { palettes, parseDay, seasonForDate } from '../src/lib/season';
import { holidayForDate } from '../src/lib/holiday';
import { buildRecap, dayKey, hoursLabel, withCurrent } from '../src/lib/recap';

const catalog = catalogJson as unknown as Catalog;

describe('format', () => {
  it('formats bytes and percentages', () => {
    expect(bytes(0)).toBe('0 B');
    expect(bytes(1536)).toBe('1.5 KB');
    expect(bytes(16 * 1024 ** 3)).toBe('16.0 GB');
    expect(bytes(null)).toBe('—');
    expect(percent(12.345, 1)).toBe('12.3%');
    expect(percent(undefined)).toBe('—');
  });

  it('describes relative times', () => {
    const now = new Date('2026-10-10T12:00:00Z');
    expect(relativeTime('2026-10-10T11:59:50Z', now)).toBe('just now');
    expect(relativeTime('2026-10-10T11:50:00Z', now)).toBe('10 min ago');
    expect(relativeTime('2026-10-10T09:00:00Z', now)).toBe('3 h ago');
    expect(relativeTime('2026-10-08T12:00:00Z', now)).toBe('2 days ago');
    expect(relativeTime(null, now)).toBe('never');
  });

  it('labels frame-rate caps without promising frame rates', () => {
    expect(fpsCapLabel(null)).toBe("Roblox's setting");
    expect(fpsCapLabel({ mode: 'matchDisplay' }, 144)).toBe('Match display (144 FPS)');
    expect(fpsCapLabel({ mode: 'fixed', value: 240 })).toBe('240 FPS');
    expect(fpsCapLabel({ mode: 'unlimited' })).toBe('Unlimited');
  });

  it('compares Roblox versions numerically', () => {
    expect(compareVersions('0.741.0.7411058', '0.740.0.7400927')).toBeGreaterThan(0);
    expect(compareVersions('0.99.0.1', '0.741.0.1')).toBeLessThan(0);
    expect(compareVersions('0.741.0.1', '0.741.0.1')).toBe(0);
    expect(minorVersion('0.742.0.7421053')).toBe('0.742');
  });
});

describe('format helpers added in 0.3.9', () => {
  it('labels chart ranges from known samples only', () => {
    expect(rangeLabel([], '%')).toBe('—');
    expect(rangeLabel([null, undefined], '%')).toBe('—');
    expect(rangeLabel([12.4, null, 12.2], '%')).toBe('12%');
    expect(rangeLabel([8.2, 11.4, 9], '%')).toBe('8–11%');
    expect(rangeLabel([143.6, 144.2, Number.NaN], ' FPS')).toBe('144 FPS');
  });

  it('signs values only on sliders that go below zero', () => {
    expect(signedValue(40, 0)).toBe('40');
    expect(signedValue(40, -100)).toBe('+40');
    expect(signedValue(-25, -100)).toBe('−25');
    expect(signedValue(0, -100)).toBe('0');
  });

  it('balances tile rows instead of leaving orphans', () => {
    expect(balancedColumns(0)).toBe(1);
    expect(balancedColumns(4)).toBe(4);
    expect(balancedColumns(5)).toBe(5);
    expect(balancedColumns(7)).toBe(4);
    expect(balancedColumns(8)).toBe(4);
    expect(balancedColumns(9)).toBe(5);
    expect(balancedColumns(11)).toBe(4);
  });

  it('describes durations and server kinds', () => {
    expect(duration(20_000)).toBe('less than a minute');
    expect(duration(23 * 60_000)).toBe('23 min');
    expect(duration(120 * 60_000)).toBe('2 h');
    expect(duration(135 * 60_000)).toBe('2 h 15 min');
    expect(serverKindLabel('public')).toBeNull();
    expect(serverKindLabel('private')).toBe('Private server');
    expect(serverKindLabel('reserved')).toBe('Reserved server');
  });
});

describe('flag rows', () => {
  const rows = buildRows(
    catalog,
    { FIntDebugForceMSAASamples: '4', DFIntTaskSchedulerTargetFps: '240', FFlagMyCustom: 'True' },
    {
      FFlagHandleAltEnterFullscreenManually: {
        verdict: 'accepted',
        robloxVersion: '0.742.0.7421053',
        checkedAt: '2026-10-10T00:00:00Z',
      },
    },
    [],
  );

  it('includes every catalog flag plus custom ones', () => {
    expect(rows.filter((r) => !r.custom)).toHaveLength(catalog.flags.length);
    expect(rows.filter((r) => r.custom).map((r) => r.name)).toEqual(['DFIntTaskSchedulerTargetFps', 'FFlagMyCustom']);
  });

  it('flags known-ignored entries with their reason', () => {
    const fps = rows.find((r) => r.name === 'DFIntTaskSchedulerTargetFps')!;
    expect(fps.ignoredReason).toMatch(/allowlist/);
    expect(verificationBadge(fps).tone).toBe('bad');
  });

  it('never claims verification it does not have', () => {
    const msaa = rows.find((r) => r.name === 'FIntDebugForceMSAASamples')!;
    expect(verificationBadge(msaa).label).toBe('Allowlisted · not verified');
    const alt = rows.find((r) => r.name === 'FFlagHandleAltEnterFullscreenManually')!;
    expect(verificationBadge(alt)).toMatchObject({ tone: 'ok', label: 'Accepted · 0.742' });
    const custom = rows.find((r) => r.name === 'FFlagMyCustom')!;
    expect(verificationBadge(custom).label).toBe('Not on allowlist');
  });

  it('searches titles, names and categories with every word', () => {
    expect(filterRows(rows, 'anti aliasing', null, 'all').map((r) => r.name)).toEqual(['FIntDebugForceMSAASamples']);
    expect(filterRows(rows, 'vulkan', null, 'all').map((r) => r.name)).toEqual(['FFlagDebugGraphicsPreferVulkan']);
    expect(filterRows(rows, '', 'engine', 'all').length).toBe(3);
    expect(
      filterRows(rows, '', null, 'set')
        .map((r) => r.name)
        .sort(),
    ).toEqual(['DFIntTaskSchedulerTargetFps', 'FFlagMyCustom', 'FIntDebugForceMSAASamples'].sort());
  });

  it('counts categories including empty ones', () => {
    const c = categoryCounts(rows);
    expect(c.networking).toBe(0);
    expect(c.physics).toBe(0);
    expect(c.rendering).toBeGreaterThan(0);
  });
});

describe('catalog', () => {
  it('lists exactly the 18 allowlisted flags with unique names', () => {
    const names = catalog.flags.map((f) => f.name);
    expect(names).toHaveLength(18);
    expect(new Set(names).size).toBe(names.length);
  });

  it('keeps known-ignored entries off the allowlist', () => {
    const names = new Set(catalog.flags.map((f) => f.name));
    for (const k of catalog.knownIgnored) expect(names.has(k.name)).toBe(false);
  });

  it('has a valid review date that is not in the future', () => {
    const reviewed = new Date(`${catalog.reviewed}T00:00:00Z`);
    expect(Number.isNaN(reviewed.getTime())).toBe(false);
    expect(reviewed.getTime()).toBeLessThanOrEqual(Date.now());
  });
});

describe('flag values', () => {
  it('infers types from prefixes like Roblox does', () => {
    expect(kindOf('FFlagDebugSkyGray')).toBe('bool');
    expect(kindOf('DFIntTextureQualityOverride')).toBe('int');
    expect(kindOf('FStringX')).toBe('string');
    expect(kindOf('Nope')).toBeNull();
  });

  it('normalises values', () => {
    expect(normalizeValue('FFlagX', ' true ')).toEqual({ value: 'True' });
    expect(normalizeValue('FIntX', '042')).toEqual({ value: '42' });
    expect(normalizeValue('FIntX', '1.5').error).toBeTruthy();
    expect(normalizeValue('Bad', '1').error).toBeTruthy();
  });

  it('parses pasted flag JSON', () => {
    expect(parseFlagJson('{"FFlagA": true, "FIntB": 3}')).toEqual({ flags: { FFlagA: 'True', FIntB: '3' } });
    expect(parseFlagJson('[1]').error).toBeTruthy();
    expect(parseFlagJson('{oops').error).toBeTruthy();
  });
});

describe('games', () => {
  const visit = (over: Partial<Visit>): Visit => ({
    placeId: 1,
    universeId: 10,
    jobId: 'job',
    kind: 'public',
    name: 'Skyline Obby',
    creator: 'Nimbus',
    iconUrl: null,
    location: 'Amsterdam, NL',
    joinedAt: '2026-11-09T10:00:00Z',
    leftAt: '2026-11-09T10:30:00Z',
    pinned: false,
    ...over,
  });

  it('keys games by universe when known, place otherwise', () => {
    expect(gameKey(5, 7)).toBe('universe:7');
    expect(gameKey(5, null)).toBe('place:5');
    const settings = {
      games: { history: true, locateServers: false, profiles: { 'universe:7': 'a', 'place:9': 'b' } },
    };
    expect(profileForGame(settings, 5, 7)).toBe('a');
    expect(profileForGame(settings, 9, null)).toBe('b');
    expect(profileForGame(settings, 9, 123)).toBe('b');
    expect(profileForGame(settings, 1, 2)).toBeNull();
  });

  it('adds up time per game and sorts by it', () => {
    const now = new Date('2026-11-09T12:00:00Z');
    const totals = totalsByGame(
      [
        visit({ jobId: 'a' }),
        visit({ jobId: 'b', joinedAt: '2026-11-09T11:00:00Z', leftAt: null }),
        visit({ jobId: 'c', placeId: 2, universeId: 20, name: 'Harbor Heist', leftAt: '2026-11-09T10:05:00Z' }),
      ],
      now,
    );
    expect(totals.map((t) => t.name)).toEqual(['Skyline Obby', 'Harbor Heist']);
    expect(totals[0].totalMs).toBe(90 * 60_000);
    expect(totals[0].visits).toBe(2);
    expect(totals[1].totalMs).toBe(5 * 60_000);
  });

  it('lists each game once, playing first, then the latest visit', () => {
    const visits = [
      visit({ jobId: 'a', joinedAt: '2026-11-08T10:00:00Z' }),
      visit({ jobId: 'b', placeId: 2, universeId: 20, name: 'Harbor Heist', joinedAt: '2026-11-09T10:00:00Z' }),
      visit({ jobId: 'c', joinedAt: '2026-11-10T10:00:00Z' }),
      visit({ jobId: 'd', placeId: 3, universeId: 30, name: 'Pet Meadow', joinedAt: '2026-11-07T10:00:00Z' }),
    ];
    const idle = recentGames(visits, null);
    expect(idle.map((g) => g.placeId)).toEqual([1, 2, 3]);
    expect(idle[0].visit?.jobId).toBe('c');
    expect(recentGames(visits, null, 2)).toHaveLength(2);
    const now = {
      placeId: 3,
      universeId: 30,
      jobId: 'e',
      kind: 'public' as const,
      joinedAt: '2026-11-11T10:00:00Z',
      location: null,
      game: null,
      joinUrl: null,
      pageUrl: 'https://www.roblox.com/games/3',
    };
    const playing = recentGames(visits, now);
    expect(playing.map((g) => g.placeId)).toEqual([3, 1, 2]);
    expect(playing[0].name).toBe('Pet Meadow');
    expect(playing[0].now).toBe(now);
  });

  it('treats visits of one place as one game when a lookup failed', () => {
    const old = visit({ jobId: 'a', universeId: null, name: null, joinedAt: '2026-11-08T10:00:00Z' });
    const fresh = visit({ jobId: 'b', joinedAt: '2026-11-09T10:00:00Z' });
    const now = { ...fresh, game: null, joinUrl: null, pageUrl: 'https://www.roblox.com/games/1' };
    expect(recentGames([old, fresh], null)).toHaveLength(1);
    expect(recentGames([old], now)).toHaveLength(1);
    expect(totalsByGame([old, fresh]).map((t) => [t.name, t.visits])).toEqual([['Skyline Obby', 2]]);
    expect(keyOf(old, [old, fresh])).toBe(keyOf(fresh, []));
    expect(keyOf(old, [old], now)).toBe(keyOf(fresh, []));
  });

  it('gives every poster its own id', () => {
    let seed = 7;
    const pick = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let round = 0; round < 20_000; round++) {
      const visits = Array.from({ length: 1 + pick(5) }, (_, i) => {
        const placeId = 1 + pick(6);
        return visit({
          jobId: `j${i}`,
          placeId,
          universeId: pick(3) ? 100 + (placeId % 3) : null,
          joinedAt: new Date(1_760_000_000_000 + pick(1000) * 60_000).toISOString(),
        });
      });
      const games = recentGames(visits, null, 5);
      const ids = games.map((g) => tileId(g, games));
      expect(new Set(ids).size, JSON.stringify(visits.map((v) => [v.placeId, v.universeId]))).toBe(ids.length);
    }
  });

  it('shrinks long game titles', () => {
    expect(titleScale('Skyline Obby')).toBe(1);
    expect(titleScale('x'.repeat(50))).toBeLessThan(titleScale('x'.repeat(20)));
  });

  it('searches names, creators, places and locations', () => {
    const v = visit({});
    expect(matchesQuery(v, '')).toBe(true);
    expect(matchesQuery(v, 'skyline')).toBe(true);
    expect(matchesQuery(v, 'NIMBUS')).toBe(true);
    expect(matchesQuery(v, 'amster')).toBe(true);
    expect(matchesQuery(v, '1')).toBe(true);
    expect(matchesQuery(v, 'heist')).toBe(false);
  });

  it('shows hotkeys in plain words', () => {
    expect(hotkeyLabel(null)).toBe('None');
    expect(hotkeyLabel('Ctrl+Alt+KeyS')).toBe('Ctrl + Alt + S');
    expect(hotkeyLabel('CmdOrCtrl+Shift+Digit1')).toBe('Ctrl + Shift + 1');
    expect(hotkeyLabel('Super+F8')).toBe('Win + F8');
  });
});

describe('seasonForDate', () => {
  it('follows the calendar month, including the boundaries', () => {
    expect(seasonForDate(new Date(2028, 1, 29))).toBe('winter');
    expect(seasonForDate(new Date(2027, 2, 1))).toBe('spring');
    expect(seasonForDate(new Date(2027, 4, 31))).toBe('spring');
    expect(seasonForDate(new Date(2027, 5, 1))).toBe('summer');
    expect(seasonForDate(new Date(2027, 7, 31))).toBe('summer');
    expect(seasonForDate(new Date(2027, 8, 1))).toBe('autumn');
    expect(seasonForDate(new Date(2027, 10, 30))).toBe('autumn');
    expect(seasonForDate(new Date(2027, 11, 1))).toBe('winter');
    expect(seasonForDate(new Date(2027, 0, 1))).toBe('winter');
  });

  it('parses only plain yyyy-mm-dd days', () => {
    expect(parseDay('2026-07-15')?.getMonth()).toBe(6);
    expect(parseDay('July')).toBeNull();
    expect(parseDay(null)).toBeNull();
  });

  it('has an accent for every season', () => {
    for (const p of Object.values(palettes)) expect(p.accent).toMatch(/^#[0-9A-F]{6}$/);
  });
});

describe('holidayForDate', () => {
  it('covers each event and nothing around it', () => {
    const on = (m: number, d: number) => holidayForDate(new Date(2026, m - 1, d));
    expect([on(10, 24), on(10, 25), on(10, 31), on(11, 1)]).toEqual([null, 'halloween', 'halloween', null]);
    expect([on(12, 17), on(12, 18), on(12, 26), on(12, 27)]).toEqual([null, 'christmas', 'christmas', null]);
    expect([on(12, 30), on(12, 31), on(1, 1), on(1, 2)]).toEqual([null, 'newyear', 'newyear', null]);
  });
});

describe('recap', () => {
  const game = (name: string) => ({ placeId: 1, universeId: 1, name, creator: null, iconUrl: null });
  const at = new Date(2026, 11, 22, 12);
  const time = {
    games: { a: game('A'), b: game('B') },
    days: {
      '2026-12-01': { b: 600 },
      '2026-12-10': { a: 1200 },
      '2026-12-15': { a: 60 },
      '2026-12-20': { a: 3600, b: 7200 },
      '2026-12-21': { a: 1800 },
    } as Record<string, Record<string, number>>,
  };

  it('adds up a week, ranks games and compares with the week before', () => {
    const r = buildRecap(time, 'week', at);
    expect(r.totalMs).toBe(12_600_000);
    expect(r.previousMs).toBe(1_260_000);
    expect(r.games.map((g) => g.name)).toEqual(['B', 'A']);
    expect(r.bars).toHaveLength(7);
    expect(r.daysPlayed).toBe(2);
  });

  it('keeps a streak going until today is over, and breaks it after a missed day', () => {
    expect(buildRecap(time, 'week', at).streak).toBe(2);
    expect(buildRecap(time, 'week', new Date(2026, 11, 23, 12)).streak).toBe(0);
  });

  it('leaves out the comparison when records start too late, and handles an empty ledger', () => {
    expect(buildRecap(time, 'month', at).previousMs).toBeNull();
    const none = buildRecap({ days: {}, games: {} }, 'year', at);
    expect([none.totalMs, none.streak, none.games.length, none.bars.length]).toEqual([0, 0, 0, 12]);
  });

  it('counts the game being played now, split at midnight', () => {
    const now = { placeId: 7, universeId: null, joinedAt: new Date(2026, 11, 21, 23, 30).toISOString(), game: null };
    const p = withCurrent({ days: {}, games: {} }, now as never, new Date(2026, 11, 22, 1));
    expect(p.days['2026-12-21']['place:7']).toBe(1800);
    expect(p.days[dayKey(new Date(2026, 11, 22))]['place:7']).toBe(3600);
  });

  it('labels totals', () => {
    expect(hoursLabel(59 * 60_000)).toEqual({ value: '59', unit: 'minutes' });
    expect(hoursLabel(90 * 60_000)).toEqual({ value: '1.5', unit: 'hours' });
  });
});
