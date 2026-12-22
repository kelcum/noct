<script lang="ts">
  import Boot from './components/shell/Boot.svelte';
  import SeasonFx from './components/shell/SeasonFx.svelte';
  import { seasons } from './lib/season.svelte';
  import { emit } from '@tauri-apps/api/event';
  import { fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import StatusBar from './components/shell/StatusBar.svelte';
  import TitleBar from './components/shell/TitleBar.svelte';
  import TopBar from './components/shell/TopBar.svelte';
  import VersionPicker from './components/games/VersionPicker.svelte';
  import Button from './components/ui/Button.svelte';
  import Dialog from './components/ui/Dialog.svelte';
  import ProblemView from './components/ui/ProblemView.svelte';
  import Toasts from './components/ui/Toasts.svelte';
  import { api } from './lib/api';
  import { ms } from './lib/motion';
  import { isMac, trayName } from './lib/platform';
  import { app } from './lib/store.svelte';
  import About from './pages/About.svelte';
  import Recent from './pages/Recent.svelte';
  import Customize from './pages/Customize.svelte';
  import FastFlags from './pages/FastFlags.svelte';
  import FirstRun from './pages/FirstRun.svelte';
  import Home from './pages/Home.svelte';
  import Performance from './pages/Performance.svelte';
  import Profiles from './pages/Profiles.svelte';
  import Settings from './pages/Settings.svelte';

  const pages = {
    home: Home,
    recent: Recent,
    profiles: Profiles,
    flags: FastFlags,
    customize: Customize,
    performance: Performance,
    settings: Settings,
    about: About,
  };

  $effect(() => {
    const root = document.documentElement;
    if (app.ready && seasons.active) root.dataset.season = seasons.active;
    else delete root.dataset.season;
  });

  let scroller = $state<HTMLElement>();
  let gutter = $state(0);
  $effect.pre(() => {
    void app.page;
    void app.settingsSection;
    scroller?.scrollTo(0, 0);
  });

  function measure() {
    if (scroller) gutter = scroller.offsetWidth - scroller.clientWidth;
  }
  $effect(measure);

  let problemOpen = $state(false);
  $effect(() => {
    problemOpen = app.problem !== null;
  });

  let rememberTray = $state(true);

  async function keepInTray() {
    app.closePrompt = false;
    if (rememberTray) await app.saveSettings({ general: { trayHintShown: true } });
    await api.appHide();
  }

  async function quitInstead() {
    app.closePrompt = false;
    await app.saveSettings({ general: { closeBehavior: 'quit', trayHintShown: true } });
    await api.appQuit();
  }

  function onkeydown(e: KeyboardEvent) {
    if (!(isMac ? e.metaKey : e.ctrlKey) || e.altKey) return;
    if (document.querySelector('[role="dialog"]')) return;
    const order = Object.keys(pages) as (keyof typeof pages)[];
    const n = Number(e.key);
    if (n >= 1 && n <= order.length) {
      e.preventDefault();
      app.go(order[n - 1]);
    }
  }
</script>

<svelte:window {onkeydown} onresize={measure} />

<div class="backdrop" aria-hidden="true"></div>
<SeasonFx />

{#if !app.ready}
  {#if app.splash}
    <Boot reduced={app.splash === 'reduced'} />
  {/if}
{:else if app.bootError}
  <div class="fatal">
    <TitleBar />
    <div class="fatal-body glass">
      <ProblemView problem={app.bootError} onretry={() => location.reload()} />
    </div>
  </div>
{:else if !app.settings.firstRunComplete}
  <FirstRun />
{:else}
  <div class="shell">
    <TopBar />
    <main class="scroll" bind:this={scroller} style:--gutter="{gutter}px">
      {#key app.page}
        {@const Page = pages[app.page]}
        <div class="page" in:fly={{ y: -8, duration: ms(220), easing: cubicOut }}>
          <Page />
        </div>
      {/key}
    </main>
    <StatusBar />
  </div>
  <VersionPicker bind:open={app.versionsOpen} />
{/if}

<Toasts />

{#if app.closingIris}
  <div class="iris" aria-hidden="true" onanimationend={() => emit('launch://closed')}></div>
{/if}

<Dialog
  bind:open={app.closePrompt}
  title="NOCT keeps running in the {trayName}"
  description={isMac
    ? 'Closing the window keeps NOCT in the menu bar, so Discord Rich Presence and kept-applied flags keep working. Quit from the menu bar icon or with ⌘Q.'
    : 'Closing the window keeps NOCT in the notification area, so Discord Rich Presence and kept-applied flags keep working. Right-click the tray icon to quit.'}
>
  <label class="remember">
    <input type="checkbox" bind:checked={rememberTray} />
    Don't show this again
  </label>
  {#snippet actions()}
    <Button variant="ghost" onclick={quitInstead}>Quit when I close</Button>
    <Button variant="primary" onclick={keepInTray}>Keep running in {trayName}</Button>
  {/snippet}
</Dialog>

<Dialog bind:open={problemOpen} title="Something went wrong" width={520} onclose={() => (app.problem = null)}>
  {#if app.problem}
    <ProblemView problem={app.problem} />
  {/if}
  {#snippet actions()}
    <Button variant="primary" onclick={() => (app.problem = null)}>Close</Button>
  {/snippet}
</Dialog>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: -1;
    background: var(--bg-gradient);
  }
  :global(:root[data-transparency='full']) .backdrop {
    background:
      radial-gradient(120% 90% at 85% -10%, var(--glow-a), transparent 55%),
      radial-gradient(90% 70% at -10% 110%, var(--glow-b), transparent 60%),
      color-mix(in srgb, var(--bg) 82%, transparent);
  }
  :global(:root[data-custom-bg='on']) .backdrop {
    background: var(--custom-bg) center / cover no-repeat;
    filter: blur(var(--bg-blur));
    transform: scale(1.06);
  }
  :global(:root[data-custom-bg='on']) .backdrop::after {
    content: '';
    position: absolute;
    inset: 0;
    background: color-mix(in srgb, var(--bg) calc(var(--bg-dim) * 100%), transparent);
  }
  .iris {
    position: fixed;
    top: 50%;
    left: 50%;
    width: 160vmax;
    height: 160vmax;
    pointer-events: none;
    z-index: 9999;
    background: repeating-conic-gradient(from 22.5deg, #446552 0deg, #1d2922 0.25deg, #101512 44deg, #080f0b 45deg);
    animation: close-iris 440ms cubic-bezier(0.58, 0.04, 0.32, 1) both;
  }
  @keyframes close-iris {
    from {
      transform: translate(-50%, -50%) rotate(-38deg);
      clip-path: polygon(
        evenodd,
        0 0,
        100% 0,
        100% 100%,
        0 100%,
        0 0,
        100% 50%,
        85.355% 85.355%,
        50% 100%,
        14.645% 85.355%,
        0% 50%,
        14.645% 14.645%,
        50% 0%,
        85.355% 14.645%,
        100% 50%
      );
    }
    to {
      transform: translate(-50%, -50%) rotate(0deg);
      clip-path: polygon(
        evenodd,
        0 0,
        100% 0,
        100% 100%,
        0 100%,
        0 0,
        50% 50%,
        50% 50%,
        50% 50%,
        50% 50%,
        50% 50%,
        50% 50%,
        50% 50%,
        50% 50%,
        50% 50%
      );
    }
  }
  .shell {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-gutter: stable;
  }
  .page {
    display: flow-root;
    min-height: 100%;
    max-width: 2000px;
    margin: 0 auto;
    padding: var(--page-top) calc(var(--pad) - var(--gutter)) var(--page-bottom) var(--pad);
  }
  .page:has(> :global(.home)) {
    display: flex;
    flex-direction: column;
    max-width: none;
    padding-bottom: 0;
  }
  .fatal {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  .fatal-body {
    margin: auto;
    max-width: 560px;
    padding: var(--space-6);
  }
  .remember {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--text-2);
    font-size: var(--text-sm);
  }
  .remember input {
    accent-color: var(--accent);
  }
</style>
