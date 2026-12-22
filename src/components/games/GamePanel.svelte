<script lang="ts">
  import { Copy, ExternalLink, History, Layers, LogIn, MapPin, Clock, Play, RotateCw } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import Button from '../ui/Button.svelte';
  import Menu from '../ui/Menu.svelte';
  import { api } from '../../lib/api';
  import { duration, relativeTime, serverKindLabel } from '../../lib/format';
  import { profileForGame, titleScale, type RecentGame } from '../../lib/games';
  import { app } from '../../lib/store.svelte';

  interface Props {
    game: RecentGame;
    busy: boolean;
    busyLabel?: string | null;
    compact?: boolean;
    onplay: (input: string | null) => void;
    onprofile: (game: RecentGame) => void;
  }
  let { game, busy, busyLabel = null, compact = false, onplay, onprofile }: Props = $props();

  let at = $state(new Date());
  onMount(() => {
    const t = setInterval(() => (at = new Date()), 15_000);
    return () => clearInterval(t);
  });

  const now = $derived(game.now);
  const name = $derived(game.name ?? `Place ${game.placeId}`);
  const place = $derived(now ? now.location : game.visit?.location);
  const kind = $derived(serverKindLabel(now ? now.kind : (game.visit?.kind ?? 'public')));
  const played = $derived.by(() => {
    if (now) return duration(at.getTime() - new Date(now.joinedAt).getTime());
    const v = game.visit;
    return v?.leftAt ? duration(new Date(v.leftAt).getTime() - new Date(v.joinedAt).getTime()) : null;
  });
  const serverUrl = $derived(
    !now && game.visit?.kind === 'public'
      ? `https://www.roblox.com/games/start?placeId=${game.placeId}&gameInstanceId=${game.visit.jobId}`
      : null,
  );
  const profile = $derived.by(() => {
    const id = profileForGame(app.settings, game.placeId, game.universeId);
    return id ? (app.profiles.profiles.find((p) => p.id === id)?.name ?? null) : null;
  });

  async function copyLink() {
    if (!now?.joinUrl) return;
    try {
      await navigator.clipboard.writeText(now.joinUrl);
      app.toast('Server link copied. Anyone with Roblox can open it to join you.', 'ok');
    } catch {
      app.toast("Couldn't copy the link.", 'warn');
    }
  }
</script>

<div class="caption" class:compact style:--scale={titleScale(name)}>
  <p class="tag">
    {#if now}<span class="live" aria-hidden="true"></span>Now playing{:else}<History size={14} aria-hidden="true" />
      Played {relativeTime(game.at, at)}{/if}
  </p>
  <h2 class:tall={/[\u0300-\u1fff]/.test(name)} title={name}>{name}</h2>
  <p class="by">
    {#if game.creator}<span class="who">by {game.creator}</span>{/if}
    {#if place}<span class="meta"><MapPin size={14} aria-hidden="true" />{place}</span>{/if}
    {#if played}<span class="meta"><Clock size={14} aria-hidden="true" />{played}</span>{/if}
    {#if kind}<span class="meta">{kind}</span>{/if}
    {#if profile}<span class="meta" title="Launches with this profile">
        <Layers size={14} aria-hidden="true" />{profile}
      </span>{/if}
  </p>
  <div class="actions">
    <Button
      variant="primary"
      size="lg"
      icon={now ? RotateCw : Play}
      loading={busy && !!busyLabel}
      disabled={busy || !app.install}
      title={now
        ? now.joinUrl
          ? 'Force-quit Roblox and open it again in this same server'
          : 'Force-quit Roblox and open this game again (this server can only be joined by invite)'
        : app.robloxRunning
          ? 'Closes Roblox and opens this game'
          : 'Play this game in any server'}
      onclick={() => onplay(now ? null : String(game.placeId))}
    >
      {busy && busyLabel
        ? busyLabel
        : now
          ? now.joinUrl
            ? 'Restart and rejoin'
            : 'Restart game'
          : app.robloxRunning
            ? 'Restart and play'
            : 'Play'}
    </Button>
    {#if now?.joinUrl}
      <Button size="lg" icon={Copy} onclick={copyLink} title="Copy a link that joins this exact server">
        Copy join link
      </Button>
    {:else if serverUrl}
      <Button
        size="lg"
        icon={LogIn}
        disabled={busy || !app.install}
        title="Join the same server as last time, if it's still open"
        onclick={() => onplay(serverUrl)}
      >
        Same server
      </Button>
    {/if}
    <Menu
      size="md"
      align="start"
      label="More for {name}"
      items={[
        { label: 'Profile for this game', icon: Layers, onselect: () => onprofile(game) },
        {
          label: 'Open game page',
          icon: ExternalLink,
          onselect: () => app.attempt(() => api.openUrl(`https://www.roblox.com/games/${game.placeId}`)),
        },
      ]}
    />
  </div>
</div>

<style>
  .caption {
    position: absolute;
    inset: auto 0 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: clamp(20px, 2.7vw, 44px);
  }
  .tag {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    padding: 6px 11px;
    border-radius: 9px;
    border: 1px solid rgba(234, 255, 238, 0.17);
    background: rgba(8, 21, 16, 0.86);
    color: var(--accent-strong);
    font-size: 12.5px;
    font-weight: 600;
  }
  .live {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--ok);
  }
  h2 {
    display: -webkit-box;
    max-width: min(100%, calc(11em / var(--scale) + 0.07em));
    margin: calc(12px - 0.26em) 0 calc(12px - 0.04em) -0.04em;
    padding: 0.26em 0.07em 0.1em 0;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    font-size: calc(clamp(35px, min(6vw, 9.4vh), 116px) * var(--scale));
    font-weight: 720;
    letter-spacing: -0.055em;
    line-height: 0.99;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
  h2.tall {
    line-height: 1.2;
  }
  .compact h2 {
    font-size: calc(clamp(32px, min(5vw, 7.6vh), 88px) * var(--scale));
  }
  .by {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px 14px;
    font-size: 13.5px;
    color: var(--text);
  }
  .who {
    font-size: 14.5px;
  }
  .meta {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--text-2);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: clamp(14px, 2.8vh, 30px);
  }
  .actions :global(.btn) {
    border-radius: 11px;
  }
  .actions :global(.btn:not(.primary)) {
    backdrop-filter: blur(14px);
  }
  .actions :global(.menu .trigger) {
    --h: 46px;
    border-radius: 11px;
    border-color: var(--border);
    background: var(--surface-2);
    color: var(--text);
  }
  @media (max-width: 920px) {
    .actions :global(.btn) {
      height: 40px;
      padding: 0 15px;
      font-size: var(--text-md);
    }
    .actions :global(.menu .trigger) {
      --h: 40px;
    }
  }
  .actions :global(.menu .trigger:hover),
  .actions :global(.menu .trigger[aria-expanded='true']) {
    border-color: var(--border-strong);
    background: var(--surface-3);
  }
</style>
