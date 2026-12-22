import { tick } from 'svelte';
import { emit, listen } from '@tauri-apps/api/event';
import { api, toProblem } from './api';
import { applyAppearance } from './appearance';
import { keyOf } from './games';
import type {
  Bootstrap,
  BuildIssue,
  BuildStatus,
  Detection,
  GameEnd,
  History,
  LaunchReport,
  NowPlaying,
  Player,
  Playtime,
  ShaderStatus,
  LaunchStatus,
  PerfSample,
  PresenceStatus,
  Problem,
  Profile,
  ProfileStore,
  Settings,
  SettingsPatch,
  UpdateState,
} from './types';

export type PageId = 'home' | 'recent' | 'profiles' | 'flags' | 'customize' | 'performance' | 'settings' | 'about';

export interface Toast {
  id: number;
  message: string;
  tone: 'ok' | 'info' | 'warn' | 'bad';
}

export interface LaunchRequest {
  input: string | null;
  back: string | null;
  game: { placeId: number; universeId: number | null } | null;
  from: 'panel' | 'join';
}

const PERF_WINDOW = 120_000;
const ASKED_WINDOW = 5_000;
const BUSY = ['preparing', 'starting', 'updating'];

class AppStore {
  ready = $state(false);
  splash = $state<'full' | 'reduced' | null>(null);
  closingIris = $state(false);
  bootError = $state<Problem | null>(null);
  boot = $state<Bootstrap | null>(null);

  settings = $state<Settings>(null as unknown as Settings);
  profiles = $state<ProfileStore>({ active: '', default: '', profiles: [] });
  detection = $state<Detection>({
    installs: [],
    preferred: null,
    protocol: null,
    storeAppPresent: false,
    overrideProblem: null,
  });
  launch = $state<LaunchStatus>({ state: 'idle' });
  launched = $state<LaunchRequest | null>(null);
  robloxRunning = $state(false);
  presence = $state<PresenceStatus>({ state: 'disabled' });
  update = $state<UpdateState>({ state: 'idle' });
  perf = $state<PerfSample[]>([]);
  lastReport = $state<LaunchReport | null>(null);
  nowPlaying = $state<NowPlaying | null>(null);
  player = $state<Player | null>(null);
  history = $state<History>({ visits: [] });
  playtime = $state.raw<Playtime>({ days: {}, games: {} });
  ended = $state<GameEnd | null>(null);
  shaders = $state<ShaderStatus>({ state: 'off' });
  builds = $state<BuildStatus>({ state: 'idle' });
  buildIssue = $state<BuildIssue | null>(null);

  page = $state<PageId>('home');
  settingsSection = $state<string | null>(null);
  toasts = $state<Toast[]>([]);
  problem = $state<Problem | null>(null);
  closePrompt = $state(false);
  versionsOpen = $state(false);
  settled = $state(0);

  #toastId = 0;
  #askedAt = -Infinity;
  #saving = 0;
  #saved: Settings | null = null;

  get activeProfile(): Profile | undefined {
    return this.profiles.profiles.find((p) => p.id === this.profiles.active);
  }

  get install() {
    return this.detection.installs.find((i) => i.id === this.detection.preferred) ?? null;
  }

  get latestPerf(): PerfSample | null {
    return this.perf.length ? this.perf[this.perf.length - 1] : null;
  }

  async init() {
    try {
      const motion = await api.appLoading();
      const quiet = motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (motion && motion !== 'off') this.splash = quiet ? 'reduced' : 'full';
      const settled = this.splash ? new Promise<void>((resolve) => setTimeout(resolve, quiet ? 180 : 2700)) : null;
      const b = await api.bootstrap();
      this.applyBoot(b);
      await this.subscribe();
      const [playing, history, playtime, shaders, builds, buildIssue] = await Promise.all([
        api.playingGet().catch(() => null),
        api.historyGet().catch(() => null),
        api.playtimeGet().catch(() => null),
        api.shadersInfo().catch(() => null),
        api.buildsStatus().catch(() => null),
        api.buildsIssue().catch(() => null),
      ]);
      if (playing) {
        this.nowPlaying = playing.now;
        this.player = playing.player;
        this.ended = playing.ended ?? null;
      }
      if (history) this.history = history;
      if (playtime) this.playtime = playtime;
      if (shaders) this.shaders = shaders.status;
      if (builds) this.builds = builds;
      this.buildIssue = buildIssue;
      await applyAppearance(this.settings.appearance);
      await settled;
      this.ready = true;
      for (const n of b.notices) this.toast(n, 'info');
    } catch (err) {
      this.bootError = toProblem(err);
      this.ready = true;
    } finally {
      requestAnimationFrame(() => api.appReady().catch(() => {}));
    }
  }

  applyBoot(b: Bootstrap) {
    this.boot = b;
    this.settings = b.settings;
    this.profiles = b.profiles;
    this.detection = b.detection;
    this.launch = b.launch;
    this.robloxRunning = b.robloxRunning;
    this.presence = b.presence;
    this.update = b.update;
    this.lastReport = b.verification.lastReport;
  }

  async subscribe() {
    await Promise.all([
      listen<{ running: boolean }>('roblox://running', (e) => (this.robloxRunning = e.payload.running)),
      listen<Detection>('roblox://detection', (e) => (this.detection = e.payload)),
      listen('launch://iris', () => {
        if (
          document.documentElement.dataset.motion !== 'full' ||
          document.hidden ||
          matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          void emit('launch://closed');
        } else {
          this.closingIris = true;
        }
      }),
      listen('launch://clear', () => (this.closingIris = false)),
      listen<LaunchStatus>('launch://status', (e) => this.onLaunch(e.payload)),
      listen<LaunchReport>('launch://verified', (e) => this.onVerified(e.payload)),
      listen<PerfSample>('perf://sample', (e) => {
        this.perf = [...this.perf.filter((x) => e.payload.at - x.at < PERF_WINDOW), e.payload];
      }),
      listen<PresenceStatus>('discord://status', (e) => (this.presence = e.payload)),
      listen<UpdateState>('update://state', (e) => (this.update = e.payload)),
      listen<ProfileStore>('profiles://changed', (e) => (this.profiles = e.payload)),
      listen<Settings>('settings://changed', (e) => {
        if (this.#saving) this.#saved = e.payload;
        else this.settings = e.payload;
        applyAppearance(e.payload.appearance);
      }),
      listen('app://close-requested', () => this.onCloseRequested()),
      listen<NowPlaying | null>('roblox://activity', (e) => (this.nowPlaying = e.payload)),
      listen<Player | null>('roblox://player', (e) => (this.player = e.payload)),
      listen<History>('history://changed', (e) => (this.history = e.payload)),
      listen<Playtime>('playtime://changed', (e) => (this.playtime = e.payload)),
      listen<GameEnd | null>('roblox://ended', (e) => this.onEnded(e.payload)),
      listen<ShaderStatus>('shaders://status', (e) => (this.shaders = e.payload)),
      listen<BuildStatus>('builds://status', (e) => this.onBuilds(e.payload)),
      listen<BuildIssue | null>('builds://issue', (e) => (this.buildIssue = e.payload)),
      listen<string>('app://navigate', (e) => this.go(e.payload as PageId)),
    ]);
  }

  onLaunch(s: LaunchStatus) {
    const previous = this.launch.state;
    this.launch = s;
    if (BUSY.includes(s.state) && !BUSY.includes(previous)) {
      if (performance.now() - this.#askedAt > ASKED_WINDOW) this.launched = null;
      this.#askedAt = -Infinity;
    }
    if (s.state === 'running' && previous !== 'running') this.toast('Roblox is running', 'ok');
    if (s.state === 'failed' && previous !== 'failed' && this.page !== 'home') {
      this.toast(`${s.problem.title}. See Home for details.`, 'bad');
    }
    if (s.state === 'running' || s.state === 'failed') {
      api
        .noticesTake()
        .then((ns) => ns.forEach((n) => this.toast(n, 'info')))
        .catch(() => {});
    }
  }

  get launching(): boolean {
    return BUSY.includes(this.launch.state);
  }

  get asked(): boolean {
    return this.launching || performance.now() - this.#askedAt < ASKED_WINDOW;
  }

  get launchedKey(): string | null {
    const game = this.launched?.game;
    return game ? keyOf(game, this.history.visits, this.nowPlaying) : null;
  }

  async start(input: string | null, game: LaunchRequest['game'] = null, from: LaunchRequest['from'] = 'panel') {
    const now = this.nowPlaying;
    this.launched = { input, back: now ? (now.joinUrl ?? String(now.placeId)) : null, game, from };
    this.#askedAt = performance.now();
    await this.attempt(() => {
      if (input === null) return api.robloxRestart(null, true);
      return this.robloxRunning ? api.robloxRestart(input || null, false) : api.robloxLaunch(input);
    });
  }

  retryLaunch() {
    const last = this.launched;
    if (!last) return;
    const input = last.input === null && !this.robloxRunning ? (last.back ?? '') : last.input;
    return this.start(input, last.game, last.from);
  }

  onBuilds(s: BuildStatus) {
    const previous = this.builds;
    this.builds = s;
    if (previous.state === 'working' && s.state === 'idle' && this.settings.roblox.pinnedBuild === previous.hash) {
      this.toast(`Roblox ${previous.version} is ready. NOCT will launch it from now on.`, 'ok');
    }
  }

  onVerified(r: LaunchReport) {
    this.lastReport = r;
    if (this.boot) {
      const flags = { ...this.boot.verification.flags };
      for (const name of r.accepted)
        flags[name] = { verdict: 'accepted', robloxVersion: r.robloxVersion, checkedAt: r.checkedAt };
      for (const name of r.denied)
        flags[name] = { verdict: 'denied', robloxVersion: r.robloxVersion, checkedAt: r.checkedAt };
      this.boot.verification = { flags, lastReport: r };
    }
    if (r.denied.length) {
      this.toast(
        `Roblox denied ${r.denied.length} flag${r.denied.length === 1 ? '' : 's'}. See Fast Flags for details.`,
        'warn',
      );
    } else if (r.notRead.length) {
      this.toast(
        `Roblox didn't read ${r.notRead.length} flag${r.notRead.length === 1 ? '' : 's'}. See Fast Flags for details.`,
        'warn',
      );
    } else if (r.accepted.length) {
      this.toast(
        r.accepted.length === 1 ? 'Roblox accepted your flag.' : `Roblox accepted all ${r.accepted.length} flags.`,
        'ok',
      );
    }
  }

  onEnded(e: GameEnd | null) {
    this.ended = e;
    if (e) this.toast(`Roblox closed while you were in ${e.name ?? 'a game'}.`, 'warn');
  }

  onCloseRequested() {
    if (this.settings.general.trayHintShown) api.appHide();
    else {
      this.problem = null;
      this.closePrompt = true;
    }
  }

  go(page: PageId, section: string | null = null) {
    this.page = page;
    this.settingsSection = section;
  }

  toast(message: string, tone: Toast['tone'] = 'info') {
    const id = ++this.#toastId;
    this.toasts = [...this.toasts.filter((t) => t.message !== message), { id, message, tone }].slice(-4);
    setTimeout(() => (this.toasts = this.toasts.filter((t) => t.id !== id)), tone === 'bad' ? 7000 : 4200);
  }

  async attempt<T>(fn: () => Promise<T>, success?: string): Promise<T | undefined> {
    try {
      const r = await fn();
      if (success) this.toast(success, 'ok');
      return r;
    } catch (err) {
      this.problem = toProblem(err);
      void this.settle();
      return undefined;
    }
  }

  async saveSettings(patch: SettingsPatch) {
    this.#saving += 1;
    const s = await this.attempt(() => api.settingsUpdate(patch));
    if (s) this.#saved = s;
    this.#saving -= 1;
    if (this.#saving) return s;
    this.settings = this.#saved ?? $state.snapshot(this.settings);
    this.#saved = null;
    void this.settle();
    return s;
  }

  async settle() {
    await tick();
    this.settled += 1;
  }

  setProfiles(store: ProfileStore | undefined) {
    this.profiles = store ?? $state.snapshot(this.profiles);
    void this.settle();
  }
}

export const app = new AppStore();
