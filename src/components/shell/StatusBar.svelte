<script lang="ts">
  import { ChevronRight, FolderOpen, History, RefreshCw, ShieldCheck, TriangleAlert } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import Badge from '../ui/Badge.svelte';
  import Menu from '../ui/Menu.svelte';
  import { api } from '../../lib/api';
  import { bytes, compareVersions, minorVersion, percent, relativeTime } from '../../lib/format';
  import { app } from '../../lib/store.svelte';
  import type { LatestVersion } from '../../lib/types';

  let latest = $state<LatestVersion | null>(app.boot?.latestRoblox ?? null);
  let now = $state(new Date());

  function refresh() {
    api
      .robloxLatest(false)
      .then((l) => (latest = l))
      .catch(() => {});
  }

  onMount(() => {
    const watch = () => {
      api.perfWatch('status', !document.hidden);
      if (document.hidden) return;
      now = new Date();
      refresh();
    };
    watch();
    document.addEventListener('visibilitychange', watch);
    const clock = setInterval(() => (now = new Date()), 30_000);
    return () => {
      document.removeEventListener('visibilitychange', watch);
      clearInterval(clock);
      api.perfWatch('status', false);
    };
  });

  async function detect() {
    const found = await app.attempt(() => api.robloxDetect());
    if (found) app.detection = found;
  }

  const install = $derived(app.install);
  const pinned = $derived(!!app.settings.roblox.pinnedBuild);
  const outdated = $derived(!!(install?.version && latest && compareVersions(latest.version, install.version) > 0));
  const report = $derived(app.lastReport);
  const perf = $derived(app.latestPerf);

  const status = $derived.by(() => {
    if (app.robloxRunning) return { tone: 'ok', label: 'Roblox running' };
    if (!install) return { tone: 'bad', label: 'Roblox not found' };
    return { tone: 'idle', label: 'Roblox ready' };
  });

  const stats = $derived.by(() => {
    if (!perf || !app.settings.performance.monitoring) return [];
    if (app.robloxRunning && perf.roblox) {
      return [
        { label: 'FPS', value: perf.roblox.frames ? perf.roblox.frames.fps.toFixed(0) : '—' },
        { label: 'CPU', value: percent(perf.roblox.cpuPercent, 1) },
        { label: 'Memory', value: bytes(perf.roblox.workingSet) },
      ];
    }
    return [
      { label: 'CPU', value: percent(perf.system.cpuPercent) },
      { label: 'GPU', value: percent(perf.system.gpuPercent) },
      { label: 'Memory', value: bytes(perf.system.memoryUsed) },
    ];
  });

  const missed = $derived(report ? report.denied.length + report.notRead.length : 0);
  const check = $derived.by(() => {
    if (!report) return 'No flags checked yet';
    const n = report.accepted.length;
    if (!missed) return `${n} flag${n === 1 ? '' : 's'} accepted`;
    return [
      report.denied.length && `${report.denied.length} denied`,
      report.notRead.length && `${report.notRead.length} not read`,
    ]
      .filter(Boolean)
      .join(', ');
  });
  const counts = $derived(missed && report ? `${check}, ${report.accepted.length} accepted. ` : '');
  const checkTitle = $derived.by(() => {
    if (report?.notRead.length) {
      return `${counts}Some flags weren't read, likely because a different Roblox copy was launched. Open Fast Flags`;
    }
    if (report && !report.complete) {
      return `${counts}Roblox's log ended early, so some flags may be missing. Open Fast Flags`;
    }
    return `${counts}Open Fast Flags`;
  });
</script>

<footer class="statusbar">
  <div class="side">
    <span class="state {status.tone}"><span class="dot" aria-hidden="true"></span>{status.label}</span>
    {#if install}
      <button class="link mono version" title="Roblox versions" onclick={() => (app.versionsOpen = true)}>
        {install.version ? `v${install.version}` : 'Unknown version'}
      </button>
      {#if pinned}
        <Badge tone="warn" title="NOCT launches this version until you go back to latest.">Older version</Badge>
      {:else if outdated && latest}
        <Badge tone="warn" title="Roblox updates itself when it next starts.">
          Update {minorVersion(latest.version)}
        </Badge>
      {/if}
    {/if}
    <Menu
      label="More for Roblox"
      align="start"
      items={[
        ...(install ? [{ label: 'Roblox versions', icon: History, onselect: () => (app.versionsOpen = true) }] : []),
        {
          label: 'Detect Roblox again',
          icon: RefreshCw,
          onselect: detect,
        },
        ...(install
          ? [
              {
                label: 'Open Roblox folder',
                icon: FolderOpen,
                onselect: () => app.attempt(() => api.openFolder('roblox')),
              },
            ]
          : []),
      ]}
    />
  </div>

  {#if stats.length}
    <button
      class="link stats"
      title="{app.robloxRunning ? 'Roblox right now' : 'This computer right now'}. Open Performance"
      onclick={() => app.go('performance')}
    >
      {#each stats as s (s.label)}
        <span class={s.label.toLowerCase()}>{s.label} <strong>{s.value}</strong></span>
      {/each}
    </button>
  {/if}

  <button
    class="link check"
    class:warn={missed > 0}
    class:none={!report}
    title={checkTitle}
    onclick={() => app.go('flags')}
  >
    {#if missed}
      <TriangleAlert size={15} aria-hidden="true" />
    {:else}
      <ShieldCheck size={15} aria-hidden="true" />
    {/if}
    <span class="what">
      {check}{#if report}<span class="when">&nbsp;· {relativeTime(report.checkedAt, now)}</span>{/if}
    </span>
    <ChevronRight size={13} aria-hidden="true" />
  </button>
</footer>

<style>
  .statusbar {
    display: grid;
    position: relative;
    isolation: isolate;
    z-index: 26;
    grid-template-columns: minmax(max-content, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: var(--space-4);
    height: var(--statusbar);
    flex: none;
    margin: 0 var(--pad);
    border-top: 1px solid var(--border-strong);
    font-size: var(--text-sm);
    color: var(--text-2);
  }
  :global(:root[data-season]) .statusbar::before,
  :global(:root[data-custom-bg='on']) .statusbar::before {
    content: '';
    position: absolute;
    inset: 0 calc(var(--pad) * -1);
    z-index: -1;
    pointer-events: none;
    background: color-mix(in srgb, var(--bg) 78%, transparent);
  }
  .side {
    display: flex;
    align-items: center;
    gap: 12px;
    white-space: nowrap;
  }
  .state {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    font-weight: 600;
    color: var(--text);
  }
  .side {
    padding-left: 4px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--text-3);
  }
  .ok .dot {
    background: var(--ok);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--ok) 22%, transparent);
  }
  .bad .dot {
    background: var(--bad);
  }
  .link {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 30px;
    padding: 0 8px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--text-2);
    font-size: var(--text-sm);
    white-space: nowrap;
    cursor: pointer;
  }
  .link:hover {
    background: var(--surface-2);
    color: var(--text);
  }
  .stats {
    grid-column: 2;
    gap: 18px;
    font-variant-numeric: tabular-nums;
  }
  .stats strong {
    display: inline-block;
    min-width: 5.4ch;
    margin-left: 3px;
    text-align: left;
    color: var(--text);
    font-weight: 650;
  }
  .stats .fps strong {
    min-width: 3ch;
  }
  .stats .memory strong {
    min-width: 7ch;
  }
  .check {
    grid-column: 3;
    justify-self: end;
    min-width: 0;
    max-width: calc(100% + 8px);
    margin-right: -8px;
  }
  .check :global(svg) {
    flex: none;
  }
  .what {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .check :global(svg:first-child) {
    color: var(--ok);
  }
  .check.none :global(svg:first-child) {
    color: var(--text-3);
  }
  .check.warn :global(svg:first-child) {
    color: var(--warn);
  }
  @media (max-width: 1060px) {
    .when {
      display: none;
    }
    .stats {
      gap: 10px;
    }
  }
  @media (max-width: 920px) {
    .stats {
      display: none;
    }
  }
  @media (max-width: 720px) {
    .version {
      display: none;
    }
  }
</style>
