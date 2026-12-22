<script lang="ts">
  import { ArrowRight, Download, Play, RotateCw, TriangleAlert } from '@lucide/svelte';
  import { onMount, untrack } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import GamePanel from '../components/games/GamePanel.svelte';
  import GameProfile from '../components/games/GameProfile.svelte';
  import ServerPicker from '../components/games/ServerPicker.svelte';
  import Badge from '../components/ui/Badge.svelte';
  import Button from '../components/ui/Button.svelte';
  import ProblemView from '../components/ui/ProblemView.svelte';
  import Select from '../components/ui/Select.svelte';
  import Shelf, { type ShelfItem } from '../components/ui/Shelf.svelte';
  import Toggle from '../components/ui/Toggle.svelte';
  import { api } from '../lib/api';
  import { art } from '../lib/art.svelte';
  import { duration, fpsCapShort, priorityLabel, relativeTime } from '../lib/format';
  import { profileForGame, recentGames, tileId, type RecentGame } from '../lib/games';
  import { isMac } from '../lib/platform';
  import { sceneFor, sceneForGame } from '../lib/scenes';
  import { seasons } from '../lib/season.svelte';
  import { app } from '../lib/store.svelte';
  import type { LaunchTarget } from '../lib/types';

  const WELCOME = 'welcome';
  const narrow = new MediaQuery('max-width: 1240px');

  let target = $state('');
  let parsed = $state<LaunchTarget | null>(null);
  let parseError = $state<string | null>(null);
  let profileGame = $state<RecentGame | null>(null);
  let profileOpen = $state(false);
  let clock = $state(new Date());

  onMount(() => {
    const t = setInterval(() => (clock = new Date()), 30_000);
    return () => clearInterval(t);
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    const value = target;
    clearTimeout(timer);
    if (!value.trim()) {
      parsed = null;
      parseError = null;
      return;
    }
    timer = setTimeout(async () => {
      try {
        parsed = await api.robloxParseTarget(value);
        parseError = null;
      } catch (e) {
        parsed = null;
        parseError = (e as { problem?: { what: string } }).problem?.what ?? 'Not a Roblox link.';
      }
    }, 220);
  });

  const games = $derived(recentGames(app.history.visits, app.nowPlaying, 5));
  const playing = $derived(games.find((g) => g.now));
  const playingId = $derived(playing ? tileId(playing, games) : null);
  function askedTile(): string | null {
    if (!app.asked && app.launch.state !== 'failed') return null;
    const game = games.find((g) => g.key === app.launchedKey);
    return game ? tileId(game, games) : null;
  }
  let picked = $state<string | null>(
    untrack(() => (!app.asked && app.launch.state === 'failed' && playingId ? playingId : (askedTile() ?? playingId))),
  );
  $effect(() => {
    if (!playingId) return;
    const id = playingId;
    const asked = untrack(() => (!app.asked && app.launch.state === 'failed' ? null : askedTile()));
    if (asked && asked !== id) return;
    const frame = requestAnimationFrame(() => (picked = id));
    return () => cancelAnimationFrame(frame);
  });
  $effect(() => art.want(games.map((g) => g.universeId)));

  const scene = $derived(sceneFor(seasons.active));
  type Tile = ShelfItem & { game: RecentGame | null };
  const tiles = $derived<Tile[]>(
    games.length
      ? games.map((g) => ({
          id: tileId(g, games),
          label: g.name ?? `Place ${g.placeId}`,
          note: g.now ? 'Playing' : relativeTime(g.at, clock),
          image: art.of(g.universeId),
          fallback: sceneForGame(g.universeId ?? g.placeId),
          live: !!g.now,
          game: g,
        }))
      : [
          {
            id: WELCOME,
            label: 'Ready to play?',
            fallback: scene,
            position: '50% 62%',
            game: null,
          },
        ],
  );

  const selected = $derived(tiles.some((t) => t.id === picked) ? (picked as string) : tiles[0].id);
  const busy = $derived(app.launching);
  const install = $derived(app.install);
  const pinned = $derived(!!app.settings.roblox.pinnedBuild);
  const profile = $derived(app.activeProfile);
  const gameProfile = $derived.by(() => {
    if (parsed?.kind !== 'experience') return null;
    const placeId = parsed.placeId;
    const visit = app.history.visits.find((v) => v.placeId === placeId);
    const id = profileForGame(app.settings, placeId, visit?.universeId ?? null);
    const p = id ? app.profiles.profiles.find((x) => x.id === id) : undefined;
    return p && p.id !== profile?.id ? p : null;
  });
  const flagCount = $derived(Object.keys(profile?.flags ?? {}).length);
  const ended = $derived(app.ended && !app.robloxRunning ? app.ended : null);

  const busyLabel = $derived.by(() => {
    switch (app.launch.state) {
      case 'preparing':
        return app.launch.step + '…';
      case 'starting':
        return 'Starting Roblox…';
      case 'updating':
        return 'Roblox is updating…';
      default:
        return null;
    }
  });

  const busyTile = $derived.by(() => {
    if (!busy || app.launched?.from === 'join') return null;
    if (!games.length) return WELCOME;
    const game = games.find((g) => g.key === app.launchedKey);
    return game ? tileId(game, games) : null;
  });

  const joinLabel = $derived.by(() => {
    if (busyLabel && !busyTile) return busyLabel;
    if (app.robloxRunning) return parsed?.kind === 'experience' ? 'Restart and join' : 'Restart Roblox';
    return parsed?.kind === 'experience' ? 'Join game' : 'Launch Roblox';
  });

  const hint = $derived.by(() => {
    if (parseError) return parseError;
    if (parsed?.kind === 'shareLink') return 'Share links open in your browser, which hands them to Roblox.';
    if (parsed?.kind === 'experience') {
      const extras = [parsed.linkCode && 'private server', parsed.gameInstanceId && 'specific server'].filter(Boolean);
      const place = `Place ${parsed.placeId}${extras.length ? ' · ' + extras.join(', ') : ''}`;
      return gameProfile ? `${place} · launches with ${gameProfile.name}` : place;
    }
    if (parsed) return 'Opens the Roblox app.';
    if (app.robloxRunning) return 'Changes to flags and settings apply the next time Roblox starts.';
    return 'Paste a link to join a game, or launch the Roblox app.';
  });

  function join() {
    if (parseError || busy || !install) return;
    return app.start(target.trim(), null, 'join');
  }

  function rejoin() {
    if (!ended) return;
    const game = games.find((g) => g.placeId === ended.placeId);
    if (game) picked = tileId(game, games);
    return app.start(ended.joinUrl ?? String(ended.placeId), {
      placeId: ended.placeId,
      universeId: game?.universeId ?? null,
    });
  }

  function setProfile(id: string) {
    app.attempt(() => api.profilesSetActive(id)).then((s) => app.setProfiles(s));
  }

  function chooseProfile(game: RecentGame) {
    profileGame = game;
    profileOpen = true;
  }
</script>

<h1 class="sr-only">Home</h1>

<div class="home">
  <div class="shelf-wrap">
    <Shelf items={tiles} value={selected} label="Your games" stage onchange={(id) => (picked = id)}>
      {#snippet panel(tile)}
        {#if tile.game}
          <GamePanel
            game={tile.game}
            {busy}
            busyLabel={busyTile === tile.id ? busyLabel : null}
            onplay={(input) =>
              app.start(input, tile.game && { placeId: tile.game.placeId, universeId: tile.game.universeId })}
            onprofile={chooseProfile}
          />
        {:else}
          <div class="welcome">
            <h2>{app.robloxRunning ? 'Roblox is open' : 'Ready to play?'}</h2>
            <p>
              {#if !app.settings.games.history}
                History is off, so your games don't show up here.
              {:else if app.robloxRunning}
                Join a game and it shows up here.
              {:else}
                Launch Roblox or paste a game link. The games you play show up here.
              {/if}
            </p>
            <Button
              variant="primary"
              size="lg"
              icon={app.robloxRunning ? RotateCw : Play}
              loading={busyTile === WELCOME}
              disabled={busy || !install}
              onclick={() => app.start('')}
            >
              {busyTile === WELCOME && busyLabel ? busyLabel : app.robloxRunning ? 'Restart Roblox' : 'Launch Roblox'}
            </Button>
          </div>
        {/if}
      {/snippet}
    </Shelf>
  </div>

  {#if app.update.state === 'available'}
    <div class="notice">
      <Download size={16} aria-hidden="true" />
      <p><strong>NOCT {app.update.version} is ready.</strong></p>
      <Button size="sm" onclick={() => app.go('settings', 'updates')}>See update</Button>
    </div>
  {/if}
  {#if app.launch.state === 'failed'}
    <div class="notice failure" {@attach (el) => el.scrollIntoView({ block: 'nearest' })}>
      <ProblemView problem={app.launch.problem} compact onretry={app.launched ? () => app.retryLaunch() : undefined} />
      <Button size="sm" variant="ghost" onclick={() => api.robloxDismissLaunch()}>Dismiss</Button>
    </div>
  {:else if ended}
    <div class="notice">
      <TriangleAlert size={16} aria-hidden="true" class="warnc" />
      <p>
        <strong>Roblox closed while you were in {ended.name ?? `place ${ended.placeId}`}.</strong>
        <span class="muted">
          After {duration(ended.playedSecs * 1000)}, without leaving the game first. A crash, a kick or a lost
          connection can do that.
        </span>
      </p>
      <Button size="sm" icon={RotateCw} disabled={busy} onclick={rejoin}>
        {ended.joinUrl ? 'Rejoin server' : 'Play again'}
      </Button>
      <Button size="sm" variant="ghost" onclick={() => api.playingDismissEnd()}>Dismiss</Button>
    </div>
  {/if}
  {#if !install}
    <div class="notice">
      <TriangleAlert size={16} aria-hidden="true" class="badc" />
      <p>
        <strong>
          {isMac ? "Roblox isn't in your Applications folder." : "Roblox isn't installed for this Windows account."}
        </strong>
        <span class="muted">Install it, open it once, then detect it again from the ⋯ menu below.</span>
      </p>
      <Button size="sm" onclick={() => app.attempt(() => api.openUrl('https://www.roblox.com/download'))}>
        Get Roblox
      </Button>
    </div>
  {:else if pinned}
    <div class="notice">
      <TriangleAlert size={16} aria-hidden="true" class="warnc" />
      <p>
        {#if app.buildIssue?.kind === 'refused'}
          Roblox refused {app.buildIssue.version} when joining (error 280), so it's too old.
        {:else if app.buildIssue?.kind === 'blankApp'}
          Roblox {app.buildIssue.version} can't open its app, so it shows a blank window. It's too old.
        {:else}
          You're on an older Roblox. If it says it's out of date (error 280), this version is too old.
        {/if}
      </p>
      <Button size="sm" onclick={() => (app.versionsOpen = true)}>Change version</Button>
    </div>
  {/if}
  {#if install && app.detection.protocol && app.detection.protocol.owner !== 'Roblox' && app.detection.protocol.owner !== 'NOCT'}
    <p class="note">
      Game links from the website open in {app.detection.protocol.owner}. Launch from NOCT to use your profile.
    </p>
  {/if}

  <div class="below">
    <section class="direct" aria-label="Join a game">
      <h3>Join a game</h3>
      <div class="join" class:invalid={!!parseError}>
        <input
          placeholder={narrow.current ? 'Link or place ID' : 'Game link or place ID'}
          aria-label="Game link or place ID"
          aria-describedby="target-hint"
          bind:value={target}
          onkeydown={(e) => e.key === 'Enter' && join()}
          spellcheck="false"
        />
        <div class="server" title="For games you join from NOCT"><ServerPicker /></div>
        <Button
          icon={app.robloxRunning ? RotateCw : Play}
          loading={busy && !busyTile}
          disabled={busy || !install || !!parseError}
          onclick={join}
        >
          {joinLabel}
        </Button>
      </div>
      <p id="target-hint" class="hint" class:bad={!!parseError}>{hint}</p>
    </section>

    <section class="profile" aria-label="Active profile">
      <h3>Active profile</h3>
      {#if profile}
        <Select
          label="Active profile"
          value={profile.id}
          options={app.profiles.profiles.map((p) => ({ value: p.id, label: p.name }))}
          onchange={setProfile}
        />
        <div class="chips">
          <Badge tone="accent">{fpsCapShort(profile.fpsCap, app.boot?.system.displayHz)}</Badge>
          <Badge>{flagCount} flag{flagCount === 1 ? '' : 's'}</Badge>
          {#if profile.priority !== 'normal' && !isMac}<Badge>{priorityLabel(profile.priority)}</Badge>{/if}
          <button class="link" onclick={() => app.go('profiles')}>
            Edit <ArrowRight size={13} aria-hidden="true" />
          </button>
        </div>
      {/if}
    </section>

    <section class="switches" aria-label="Quick settings">
      <div class="q" title="Show “Using NOCT” on your profile">
        <span>Discord presence</span>
        <Toggle
          label="Discord Rich Presence"
          checked={app.settings.discord.richPresence}
          disabled={!app.boot?.discordConfigured}
          onchange={(v) => app.saveSettings({ discord: { richPresence: v } })}
        />
      </div>
      <div class="q" title="Re-apply after Roblox updates itself">
        <span>Keep flags applied</span>
        <Toggle
          label="Keep flags applied"
          checked={app.settings.roblox.flagMode === 'keepApplied'}
          onchange={(v) => app.saveSettings({ roblox: { flagMode: v ? 'keepApplied' : 'applyOnLaunch' } })}
        />
      </div>
      <div class="q" title="Use the profile's limit">
        <span>Frame-rate limit</span>
        <Toggle
          label="Apply frame-rate limit"
          checked={app.settings.roblox.applyFpsCap}
          onchange={(v) => app.saveSettings({ roblox: { applyFpsCap: v } })}
        />
      </div>
    </section>
  </div>
</div>

{#if profileGame}
  <GameProfile
    bind:open={profileOpen}
    placeId={profileGame.placeId}
    universeId={profileGame.universeId}
    name={profileGame.name}
  />
{/if}

<style>
  .home {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .shelf-wrap {
    flex: 1 0 clamp(300px, 46vh, 420px);
    display: grid;
  }
  .welcome {
    position: absolute;
    inset: auto 0 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: clamp(24px, 3.4vw, 56px);
  }
  .welcome h2 {
    font-size: clamp(34px, min(6vw, 10vh), 110px);
    font-weight: 720;
    letter-spacing: -0.055em;
    line-height: 1;
  }
  .welcome p {
    margin: 14px 0 26px;
    max-width: 44ch;
    font-size: 15px;
    color: var(--text-2);
  }
  .notice {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: 10px 10px 10px 16px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-strong);
    background: var(--surface-solid);
    font-size: var(--text-sm);
  }
  .notice p {
    flex: 1;
    min-width: 0;
  }
  .notice :global(svg) {
    flex: none;
  }
  .notice :global(.warnc) {
    color: var(--warn);
  }
  .notice :global(.badc) {
    color: var(--bad);
  }
  .failure {
    align-items: flex-start;
    justify-content: space-between;
    border-color: color-mix(in srgb, var(--bad) 40%, transparent);
  }
  .note {
    font-size: var(--text-sm);
    color: var(--text-3);
  }
  :global(:root:is([data-season], [data-custom-bg='on'])) .below::before {
    content: '';
    position: absolute;
    inset: 0 calc(10px - var(--pad)) 0 calc(var(--pad) * -1);
    z-index: -1;
    pointer-events: none;
    background: linear-gradient(transparent, color-mix(in srgb, var(--bg) 78%, transparent) 16px);
    mask-image: linear-gradient(to left, transparent, #000 40px);
  }
  .below {
    position: relative;
    isolation: isolate;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(196px, 21%);
    gap: clamp(20px, 2.4vw, 44px);
    padding: var(--space-3) 4px var(--space-4);
  }
  h3 {
    margin-bottom: 10px;
    font-size: var(--text-sm);
    font-weight: 600;
    letter-spacing: 0;
    color: var(--text-2);
  }
  .join {
    display: flex;
    align-items: center;
    gap: 4px;
    height: 50px;
    padding: 5px;
    border-radius: 14px;
    border: 1px solid var(--border-strong);
    background: var(--surface-solid);
    transition: border-color var(--dur-fast);
  }
  .join:focus-within {
    border-color: var(--accent);
  }
  .join.invalid {
    border-color: var(--bad);
  }
  .join input {
    flex: 1 0 118px;
    min-width: 0;
    height: 100%;
    padding: 0 10px;
    border: 0;
    background: none;
    box-shadow: none;
  }
  .join input::placeholder {
    color: var(--text-3);
    opacity: 1;
  }
  .join :global(.btn) {
    flex: 0 1 auto;
    min-width: 0;
    height: 38px;
    border-radius: 10px;
    border-color: transparent;
    background: color-mix(in srgb, var(--accent) 20%, transparent);
    color: var(--accent-strong);
    font-weight: 620;
  }
  .join :global(.btn > :not(.text)) {
    flex: none;
  }
  .join :global(.btn .text) {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .join :global(.btn:hover:not(:disabled)) {
    background: var(--accent);
    color: var(--text-on-accent);
  }
  .server {
    flex: none;
    padding-left: 4px;
    border-left: 1px solid var(--border-strong);
  }
  .server :global(select) {
    width: 172px;
    border-color: transparent;
    background: transparent;
    text-overflow: ellipsis;
  }
  .server :global(select:hover) {
    background: var(--surface-2);
  }
  .server :global(option) {
    background: var(--surface-solid);
  }
  .hint {
    margin-top: 7px;
    padding-left: 2px;
    font-size: var(--text-sm);
    color: var(--text-3);
  }
  .hint.bad {
    color: var(--bad);
  }
  .profile {
    padding: 0 clamp(20px, 2.4vw, 44px);
    border-inline: 1px solid var(--border-strong);
  }
  .profile :global(select) {
    min-width: 190px;
    height: 38px;
    font-size: 16px;
    font-weight: 650;
  }
  .chips {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 11px;
  }
  .link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-left: 4px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--accent-strong);
    font-size: var(--text-sm);
    font-weight: 600;
    cursor: pointer;
  }
  .link:hover {
    text-decoration: underline;
  }
  .switches {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 8px;
    padding: 1px 0 3px;
  }
  .q {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    font-weight: 560;
  }
  @media (max-width: 1060px) {
    .server :global(select) {
      width: 118px;
    }
    .profile :global(select) {
      min-width: 150px;
    }
    .below {
      grid-template-columns: minmax(0, 1fr) auto 172px;
      gap: 18px;
    }
    .profile {
      padding-inline: 18px;
    }
  }
  @media (max-width: 920px) {
    .shelf-wrap {
      flex-basis: clamp(340px, 46vh, 420px);
    }
    .below {
      grid-template-columns: minmax(0, 1fr) minmax(172px, 0.8fr);
      gap: 14px 22px;
    }
    .direct {
      grid-column: 1 / -1;
    }
    .profile {
      padding-left: 0;
      border-left: 0;
    }
  }
</style>
