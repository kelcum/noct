import catalog from '../../src-tauri/resources/flags/catalog.json';
import sampleFont from '../../assets/fonts/Geist-SemiBold.ttf?url';
import pkg from '../../package.json';
import cursorScope from '../../src/assets/mods/cursor-scope.png';
import defaults from './defaults.json';
import skySunset from './sky-sunset.png';
import harbor from './art/harbor.webp';
import kart from './art/kart.webp';
import meadow from './art/meadow.webp';
import skyline from './art/skyline.webp';
import sunset from './art/sunset.webp';

const running = location.search.includes('running');
const empty = location.search.includes('empty');
const mac = new URLSearchParams(location.search).get('platform') === 'macos';
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const version = '0.742.0.7421053';
const versionHash = 'version-cec3ad5889b447cf';

const settings = structuredClone(defaults.settings) as Record<string, any>;
settings.general = { ...settings.general, startWithWindows: true };
settings.discord = {
  ...settings.discord,
  richPresence: true,
  showGame: true,
  showPlayTime: true,
  joinButton: true,
  profileButton: true,
};
settings.servers = { pick: 'lowestPing', region: 'us-east' };
settings.general = { ...settings.general, afterLaunch: 'hidden' };
settings.games = { history: true, locateServers: true, profiles: { 'universe:2100000002': 'competitive' } };
settings.shaders = {
  enabled: true,
  preset: 'night-vision',
  params: {
    exposure: 0.26,
    contrast: 1.12,
    saturation: 0.28,
    vibrance: 0,
    temperature: 0,
    tint: 0,
    sharpen: 0.19,
    vignette: 0.48,
    bloom: 0.29,
    tonemap: 0,
    phosphor: 0.94,
  },
  hotkey: null,
};
settings.lastLaunch = {
  at: minutesAgo(12),
  robloxVersion: version,
  profile: 'balanced',
  target: 'app',
  outcome: 'started',
};
let profiles = structuredClone(defaults.profiles) as Record<string, any>;

const install = {
  id: `official:${versionHash}`,
  source: 'official',
  versionHash,
  version,
  location: mac ? '/Applications/Roblox.app/Contents/MacOS' : `%LOCALAPPDATA%\\Roblox\\Versions\\${versionHash}`,
  registered: true,
  managedBy: null,
  modified: minutesAgo(600),
  hasFlagsFile: true,
};
const detection = {
  installs: [install],
  preferred: install.id,
  protocol: { owner: 'Roblox', command: `"%LOCALAPPDATA%\\Roblox\\Versions\\${versionHash}\\RobloxPlayerBeta.exe" %1` },
  storeAppPresent: false,
  overrideProblem: null,
};
const published = {
  values: { DFIntCSGLevelOfDetailSwitchingDistance: '250', DFIntCSGLevelOfDetailSwitchingDistanceL12: '500' },
  fetchedAt: minutesAgo(30),
};
const system = mac
  ? {
      platform: 'macos',
      os: 'macOS 15.1 (build 24B83)',
      cpu: 'Apple M3 Pro',
      logicalProcessors: 12,
      memoryTotal: 19_327_352_832,
      gpus: [{ name: 'Apple M3 Pro GPU', dedicatedMemory: 0, vendorId: 4203 }],
      displayHz: 120,
    }
  : {
      platform: 'windows',
      os: 'Windows 11 Pro 24H2',
      cpu: 'Intel(R) Core(TM) i5-13600K',
      logicalProcessors: 20,
      memoryTotal: 34_359_738_368,
      gpus: [{ name: 'NVIDIA GeForce RTX 3060', dedicatedMemory: 12_878_610_432, vendorId: 4318 }],
      displayHz: 144,
    };
const verification = {
  flags: {
    FFlagHandleAltEnterFullscreenManually: { verdict: 'accepted', robloxVersion: version, checkedAt: minutesAgo(12) },
  },
  lastReport: {
    robloxVersion: version,
    checkedAt: minutesAgo(12),
    accepted: ['FFlagHandleAltEnterFullscreenManually'],
    denied: [],
    notRead: [],
    complete: true,
  },
};
const dusk = (layer: string) => `/src-tauri/resources/mods/wheels/dusk/${layer}.png`;
const modsView = {
  config: {
    cursor: { source: { kind: 'preset', id: 'scope' }, scale: 115, color: '#a3d9b4', shiftLock: true },
    emoteWheel: { source: { kind: 'preset', id: 'dusk' }, accent: '#a3d9b4', look: { dim: 30, dividers: true } },
    font: { name: "Fishstrap's font" },
    deathSound: null,
    sky: { source: { kind: 'preset', id: 'sunset' }, layout: 'panorama' },
    customFiles: false,
  },
  cursorPresets: [
    { id: 'scope', label: 'Scope' },
    { id: 'focus', label: 'Focus' },
    { id: 'dial', label: 'Dial' },
    { id: 'dot', label: 'NOCT dot' },
    { id: 'crosshair', label: 'Crosshair' },
    { id: 'ring', label: 'Ring' },
    { id: 'plus', label: 'Plus' },
    { id: 'arrow', label: 'Arrow' },
  ],
  skyPresets: [
    { id: 'midnight', label: 'Midnight' },
    { id: 'sunset', label: 'Sunset' },
    { id: 'dawn', label: 'Dawn' },
    { id: 'overcast', label: 'Overcast' },
    { id: 'void', label: 'Void' },
  ],
  wheelPresets: [
    { id: 'dusk', label: 'Dusk' },
    { id: 'glass', label: 'Glass' },
    { id: 'minimal', label: 'Minimal' },
  ],
  customDir: '%APPDATA%\\NOCT\\mods\\custom',
  customFileCount: 0,
  cursorScale: [30, 150],
  maxWheelDim: 80,
  launcherFonts: ['Fishstrap'],
  fontName: 'Geist SemiBold',
  lastReport: null,
  robloxRunning: running,
  appliedNow: false,
  previews: {
    cursor: cursorScope,
    wheelBackground: dusk('CircleBackground'),
    wheelRing: dusk('SegmentedCircle'),
    wheelGradient: null,
    wheelLine: null,
    font: sampleFont,
    sky: skySunset,
  },
};

const icon = (seed: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${seed}'/><stop offset='1' stop-color='#1b1b2a'/></linearGradient></defs><rect width='64' height='64' fill='url(#g)'/></svg>`)}`;
const nowPlaying = running
  ? {
      placeId: 1100000001,
      universeId: 2100000001,
      jobId: '0d6a1c3e-4b7f-4e21-9a55-3f0c2d8e1b11',
      kind: 'public',
      joinedAt: minutesAgo(23),
      game: {
        universeId: 2100000001,
        rootPlaceId: 1100000001,
        name: 'Skyline Obby',
        creator: 'Nimbus Studio',
        iconUrl: icon('#e35d6a'),
      },
      location: 'Ashburn, US',
      joinUrl:
        'https://www.roblox.com/games/start?placeId=1100000001&gameInstanceId=0d6a1c3e-4b7f-4e21-9a55-3f0c2d8e1b11',
      pageUrl: 'https://www.roblox.com/games/1100000001',
    }
  : null;
const playtime = (() => {
  const names = ['Skyline Obby', 'Harbor Heist', 'Pet Meadow', 'Sunset Town 🏡RP', 'Tiny Kart League', 'Lantern Woods'];
  const makers = ['Nimbus Studio', 'Quayside Games', 'Clover Lab', 'Porchlight', 'Pocket Works', 'Fern & Co'];
  const colors = ['#e35d6a', '#3b7ae8', '#f2c94c', '#3fbf6f', '#b07cf0', '#e8925a'];
  const games = Object.fromEntries(
    names.map((name, i) => [
      `universe:${2100000001 + i}`,
      {
        placeId: 1100000001 + i,
        universeId: 2100000001 + i,
        name,
        creator: makers[i],
        iconUrl: icon(colors[i]),
      },
    ]),
  );
  const keys = Object.keys(games);
  const days: Record<string, Record<string, number>> = {};
  const day = new Date();
  for (let i = 0; i < 300; i++) {
    const r = (n: number) => Math.abs(Math.sin(i * 12.9 + n * 78.2) * 43758.5) % 1;
    if (i > 5 && r(1) < 0.3) {
      day.setDate(day.getDate() - 1);
      continue;
    }
    const k = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    days[k] = {
      [keys[Math.floor(r(2) * 2)]]: Math.round(1500 + r(3) * 6800),
      [keys[2 + Math.floor(r(4) * 4)]]: Math.round(600 + r(5) * 3600),
    };
    day.setDate(day.getDate() - 1);
  }
  return { days: empty ? {} : days, games, counted: [] };
})();
const long = location.search.includes('long');
const pictures: Record<string, string> = {
  2100000001: skyline,
  2100000002: harbor,
  2100000003: meadow,
  2100000004: sunset,
  2100000005: kart,
};
const history = {
  visits: empty
    ? []
    : [
        ...(nowPlaying
          ? [
              {
                ...nowPlaying,
                name: 'Skyline Obby',
                creator: 'Nimbus Studio',
                iconUrl: icon('#e35d6a'),
                leftAt: null,
                pinned: false,
              },
            ]
          : []),
        {
          placeId: 1100000002,
          universeId: 2100000002,
          jobId: '3f8b2a61-6c0d-4e9f-8a1b-5d7e2c9f0a33',
          kind: 'public',
          name: 'Harbor Heist',
          creator: 'Quayside Games',
          iconUrl: icon('#3b7ae8'),
          location: 'New York City, US',
          joinedAt: minutesAgo(180),
          leftAt: minutesAgo(118),
          pinned: true,
        },
        {
          placeId: 1100000003,
          universeId: 2100000003,
          jobId: '9a4d7e12-2b6f-4c80-9e3a-1f5b8c7d6e44',
          kind: 'private',
          name: 'Pet Meadow',
          creator: 'Clover Lab',
          iconUrl: icon('#f2c94c'),
          location: 'Chicago, US',
          joinedAt: minutesAgo(60 * 27),
          leftAt: minutesAgo(60 * 26),
          pinned: false,
        },
        {
          placeId: 1100000004,
          universeId: 2100000004,
          jobId: '5e1c9b80-7a2d-4f63-8b4e-0c6d3a9f2b55',
          kind: 'public',
          name: 'Sunset Town 🏡RP',
          creator: 'Porchlight',
          iconUrl: icon('#3fbf6f'),
          location: 'Ashburn, US',
          joinedAt: minutesAgo(60 * 50),
          leftAt: minutesAgo(60 * 49),
          pinned: false,
        },
        {
          placeId: 1100000005,
          universeId: 2100000005,
          jobId: '7c2f4a19-8d3e-4b52-a6c7-2e9b1d5f8c66',
          kind: 'public',
          name: long ? '[🎄 XMAS EVENT] Tiny Kart League Simulator: Racing Tycoon' : 'Tiny Kart League',
          creator: 'Pocket Works',
          iconUrl: icon('#b07cf0'),
          location: 'Dallas, US',
          joinedAt: minutesAgo(60 * 76),
          leftAt: minutesAgo(60 * 75),
          pinned: false,
        },
        {
          placeId: 1100000001,
          universeId: 2100000001,
          jobId: '2b9e6d04-1f7c-4a38-b5d2-8c4e0a7f3d77',
          kind: 'public',
          name: 'Skyline Obby',
          creator: 'Nimbus Studio',
          iconUrl: icon('#e35d6a'),
          location: 'Ashburn, US',
          joinedAt: minutesAgo(60 * 98),
          leftAt: minutesAgo(60 * 97),
          pinned: false,
        },
      ],
};
const regions = [
  { id: 'us-east', label: 'NA East' },
  { id: 'us-central', label: 'NA Central' },
  { id: 'us-west', label: 'NA West' },
  { id: 'latam', label: 'Latin America' },
  { id: 'eu-west', label: 'Europe West' },
  { id: 'eu-east', label: 'Europe East & Middle East' },
  { id: 'asia', label: 'Asia' },
  { id: 'oceania', label: 'Oceania' },
  { id: 'africa', label: 'Africa' },
];
const city = (cityName: string, cc: string, region: string, ms: number, measured = true) => ({
  key: `city:${cc}:${cityName}`,
  city: cityName,
  countryCode: cc,
  region,
  regionLabel: regions.find((r) => r.id === region)!.label,
  ms,
  measured,
  servers: 0,
});
const pings = [
  city('Ashburn', 'US', 'us-east', 14),
  city('New York City', 'US', 'us-east', 19, false),
  city('Chicago', 'US', 'us-central', 31, false),
  city('Dallas', 'US', 'us-central', 44, false),
  city('Los Angeles', 'US', 'us-west', 68, false),
  city('San Jose', 'US', 'us-west', 71),
  city('São Paulo', 'BR', 'latam', 128),
  city('London', 'GB', 'eu-west', 81),
  city('Amsterdam', 'NL', 'eu-west', 88, false),
  city('Frankfurt am Main', 'DE', 'eu-west', 92),
  city('Warsaw', 'PL', 'eu-east', 112, false),
  city('Tokyo', 'JP', 'asia', 162),
  city('Singapore', 'SG', 'asia', 231),
  city('Sydney', 'AU', 'oceania', 214),
  city('Cape Town', 'ZA', 'africa', 238),
];

const bootstrap = () => ({
  version: pkg.version,
  portable: false,
  settings,
  profiles,
  detection,
  catalog,
  verification,
  system,
  presence: { state: 'connected' },
  discordConfigured: true,
  update: { state: 'upToDate', checkedAt: minutesAgo(3) },
  launch: running ? { state: 'running', pid: 4242 } : { state: 'idle' },
  robloxRunning: running,
  latestRoblox: { version, versionHash, fetchedAt: minutesAgo(30) },
  published,
  notices: [],
});

function merge(target: Record<string, any>, patch: Record<string, any>) {
  for (const [k, v] of Object.entries(patch)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object')
      merge(target[k], v);
    else target[k] = v;
  }
  return target;
}

const callbacks = new Map<number, (payload: unknown) => void>();
const listeners = new Map<string, number[]>();
let nextId = 1;
function emit(event: string, payload: unknown) {
  for (const id of listeners.get(event) ?? []) callbacks.get(id)?.({ event, id, payload });
}

let cpu = 18;
setInterval(() => {
  cpu = Math.max(4, Math.min(60, cpu + (Math.random() - 0.5) * 8));
  emit('perf://sample', {
    at: Date.now(),
    system: {
      cpuPercent: cpu,
      memoryUsed: 14_600_000_000,
      memoryTotal: system.memoryTotal,
      gpuPercent: running ? 62 : 6,
    },
    roblox: running
      ? {
          pid: 4242,
          processes: 1,
          cpuPercent: cpu * 0.6,
          workingSet: 1_210_000_000,
          privateBytes: 1_480_000_000,
          gpuPercent: 58,
          gpuMemory: 1_900_000_000,
          frames: { fps: 143.6, frameTimeAvgMs: 6.96, frameTimeP99Ms: 9.8, frames: 1436 },
        }
      : null,
    gpuError: null,
    fpsStatus: running ? { state: 'measuring' } : { state: 'off' },
  });
}, 1000);

const handlers: Record<string, (args: any) => unknown> = {
  bootstrap,
  first_run_finish: bootstrap,
  notices_take: () => [],
  settings_update: ({ patch }) => {
    merge(settings, patch);
    emit('settings://changed', settings);
    return settings;
  },
  roblox_launch: () => {
    emit('launch://status', { state: 'starting' });
    setTimeout(() => {
      emit('launch://status', { state: 'running', pid: 4242 });
      emit('launch://iris', null);
      setTimeout(() => {
        emit('launch://clear', null);
        emit('launch://status', { state: 'idle' });
      }, 780);
    }, 470);
  },
  roblox_detect: () => detection,
  roblox_latest: () => bootstrap().latestRoblox,
  builds_status: () => ({ state: 'idle' }),
  builds_issue: () => null,
  builds_install: ({ hash, version: picked }) => {
    const total = 238_000_000;
    let done = 0;
    emit('builds://status', { state: 'working', version: picked, hash, done, total });
    const timer = setInterval(() => {
      done = Math.min(total, done + 40_000_000);
      if (done < total) {
        emit('builds://status', { state: 'working', version: picked, hash, done, total });
        return;
      }
      clearInterval(timer);
      merge(settings, { roblox: { pinnedBuild: hash, installDir: `C:\\NOCT\\${hash}` } });
      emit('settings://changed', settings);
      emit('builds://status', { state: 'idle' });
    }, 900);
  },
  builds_cancel: () => emit('builds://status', { state: 'idle' }),
  builds_dismiss: () => emit('builds://status', { state: 'idle' }),
  builds_use_latest: () => {
    merge(settings, { roblox: { pinnedBuild: null, installDir: null } });
    emit('settings://changed', settings);
    return settings;
  },
  builds_list: () => ({
    base: version,
    partial: false,
    builds: [
      {
        version: '0.741.0.7411058',
        hash: 'version-02c37bc51a384b8f',
        released: minutesAgo(9360),
        versionsBack: 1,
        tooOld: false,
      },
      {
        version: '0.740.0.7400927',
        hash: 'version-2366ba214ec740ca',
        released: minutesAgo(21600),
        versionsBack: 2,
        tooOld: false,
      },
      {
        version: '0.739.0.7390687',
        hash: 'version-4310300497aa4917',
        released: minutesAgo(30240),
        versionsBack: 3,
        tooOld: false,
      },
      {
        version: '0.738.0.7381397',
        hash: 'version-c5aecda2245e4fae',
        released: minutesAgo(38880),
        versionsBack: 4,
        tooOld: true,
      },
      {
        version: '0.737.0.7371584',
        hash: 'version-e7d81637d42c4b23',
        released: minutesAgo(49680),
        versionsBack: 5,
        tooOld: true,
      },
    ],
  }),
  flags_validate: () => [],
  flags_published: () => published,
  flags_installed: () => ({
    file: `%LOCALAPPDATA%\\Roblox\\Versions\\${versionHash}\\ClientSettings\\ClientAppSettings.json`,
    flags: { FFlagHandleAltEnterFullscreenManually: 'False' },
    error: null,
    writtenByNoct: true,
  }),
  profiles_get: () => profiles,
  profiles_set_active: ({ id }) => ((profiles = { ...profiles, active: id }), profiles),
  profiles_set_default: ({ id }) => ((profiles = { ...profiles, default: id }), profiles),
  fps_cap_status: () => ({
    current: 144,
    original: -1,
    displayHz: 144,
    error: null,
    locked: location.search.includes('locked'),
  }),
  system_info: () => system,
  backups_list: () => [
    {
      id: 'b1',
      createdAt: minutesAgo(60 * 26),
      reason: 'manual',
      appVersion: '0.1.0',
      profileCount: 5,
      sizeBytes: 18_432,
    },
  ],
  logs_tail: () => [
    {
      ts: minutesAgo(12),
      level: 'INFO',
      area: 'session',
      msg: `Started Roblox ${version} (pid 4242, priority Normal)`,
    },
    {
      ts: minutesAgo(12),
      level: 'INFO',
      area: 'session',
      msg: `Roblox ${version} accepted 1 flag(s), denied 0, didn't read 0`,
    },
  ],
  discord_status: () => ({ status: { state: 'connected' }, configured: true }),
  diagnostics_text: () => 'NOCT 0.4.0 (preview)',
  updates_check: () => ({ state: 'upToDate', checkedAt: new Date().toISOString() }),
  mods_get: () => modsView,
  mods_set_cursor: ({ preset, scale, color, shiftLock }) => {
    const cursor = modsView.config.cursor;
    if (preset) {
      cursor.source.id = preset;
      const images = import.meta.glob('../../src/assets/mods/cursor-*.png', {
        eager: true,
        import: 'default',
      }) as Record<string, string>;
      modsView.previews.cursor = images['../../src/assets/mods/cursor-' + preset + '.png'];
    }
    cursor.scale = scale ?? cursor.scale;
    cursor.color = color;
    cursor.shiftLock = shiftLock ?? cursor.shiftLock;
    return modsView;
  },
  playing_get: () => ({
    now: nowPlaying,
    player: {
      id: 1,
      info: { id: 1, name: 'player', displayName: 'Player' },
      profileUrl: 'https://www.roblox.com/users/1/profile',
    },
  }),
  games_art: ({ universeIds }) =>
    location.search.includes('noart')
      ? {}
      : Object.fromEntries(universeIds.filter((id: number) => pictures[id]).map((id: number) => [id, pictures[id]])),
  history_get: () => history,
  playtime_get: () => playtime,
  playtime_save_card: () => null,
  history_pin: ({ jobId, pinned }) => {
    const v = history.visits.find((x) => x.jobId === jobId);
    if (v) v.pinned = pinned;
    return history;
  },
  games_profile_set: ({ key, profile }) => {
    if (profile) settings.games.profiles[key] = profile;
    else delete settings.games.profiles[key];
    return settings;
  },
  shortcut_check: () => null,
  playing_dismiss_end: () => null,
  servers_regions: () => regions,
  servers_scan: async () => (await new Promise((r) => setTimeout(r, 600)), pings),
  shaders_preset: ({ id }) => {
    const looks: Record<string, Record<string, number>> = {
      vivid: { contrast: 1.08, saturation: 1.12, vibrance: 0.35, sharpen: 0.25 },
      cinematic: {
        contrast: 1.12,
        saturation: 0.92,
        temperature: 0.12,
        tint: 0.04,
        vignette: 0.35,
        tonemap: 0.7,
        bloom: 0.15,
      },
      crisp: { contrast: 1.05, vibrance: 0.15, sharpen: 0.6 },
      warm: { exposure: 0.05, temperature: 0.45, saturation: 1.08, bloom: 0.25, vignette: 0.2 },
      cool: { exposure: -0.1, temperature: -0.45, tint: 0.05, contrast: 1.06, vignette: 0.3 },
      soft: { bloom: 0.55, contrast: 0.95, vibrance: 0.2, tonemap: 0.4 },
      noir: { saturation: 0, contrast: 1.25, vignette: 0.45, sharpen: 0.2, tonemap: 0.3 },
      'night-vision': {
        exposure: 0.26,
        contrast: 1.12,
        saturation: 0.28,
        phosphor: 0.94,
        sharpen: 0.19,
        bloom: 0.29,
        vignette: 0.48,
      },
    };
    return {
      contrast: 1,
      saturation: 1,
      exposure: 0,
      temperature: 0,
      tint: 0,
      vibrance: 0,
      sharpen: 0,
      vignette: 0,
      bloom: 0,
      tonemap: 0,
      phosphor: 0,
      ...looks[id],
    };
  },
  shaders_info: () => ({
    status: { state: running ? 'running' : 'waiting' },
    presets: [
      { id: 'vivid', label: 'Vivid' },
      { id: 'cinematic', label: 'Cinematic' },
      { id: 'crisp', label: 'Crisp' },
      { id: 'warm', label: 'Golden hour' },
      { id: 'cool', label: 'Moonlight' },
      { id: 'soft', label: 'Soft glow' },
      { id: 'noir', label: 'Noir' },
      { id: 'night-vision', label: 'Night vision' },
    ],
  }),
  app_loading: () => (location.search.includes('boot') ? 'full' : null),
  appearance_background_data: () => null,
  'plugin:event|listen': ({ event, handler }) => {
    listeners.set(event, [...(listeners.get(event) ?? []), handler]);
    return handler;
  },
};

const themeAsked = new URLSearchParams(location.search).get('theme');
if (themeAsked) settings.appearance.theme = themeAsked;

(window as any).__TAURI_INTERNALS__ = {
  metadata: { currentWindow: { label: 'main' }, currentWebview: { windowLabel: 'main', label: 'main' } },
  transformCallback: (cb: (payload: unknown) => void) => {
    const id = nextId++;
    callbacks.set(id, cb);
    return id;
  },
  unregisterCallback: (id: number) => callbacks.delete(id),
  invoke: async (cmd: string, args: unknown) => {
    const h = handlers[cmd];
    return h ? structuredClone(await h(args ?? {})) : null;
  },
  convertFileSrc: (p: string) => p,
};
(window as any).__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener: () => {} };

if (location.search.includes('still')) {
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (keyframes, options) {
    const o = typeof options === 'number' ? {} : (options ?? {});
    return animate.call(this, keyframes, { ...o, duration: 0, delay: 0 });
  };
  const style = document.createElement('style');
  style.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }';
  document.head.append(style);
}

await import('../../src/main');
const { app } = await import('../../src/lib/store.svelte');
(window as any).__preview = { app, emit, settings, handlers };
const page = location.hash.slice(1);
if (page) setTimeout(() => app.go(page as never), 300);
const query = new URLSearchParams(location.search);
const click = query.get('click');
if (click) setTimeout(() => document.querySelector<HTMLElement>(click)?.click(), 700);
const focus = query.get('focus');
if (focus)
  setTimeout(() => {
    const el = document.querySelector(focus);
    el?.scrollIntoView({ block: 'start' });
    el?.closest('.scroll')?.scrollBy(0, Number(query.get('offset') ?? -64));
  }, 1800);
