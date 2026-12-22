<script lang="ts">
  import {
    Activity,
    ChevronDown,
    Flag,
    History,
    House,
    Info,
    Layers,
    LayoutGrid,
    Palette,
    Settings,
  } from '@lucide/svelte';
  import { tick } from 'svelte';
  import wordUrl from '../../../assets/branding/wordmark.svg?url';
  import darkWordUrl from '../../../assets/branding/wordmark-dark.svg?url';
  import { isMac, modKey } from '../../lib/platform';
  import { app, type PageId } from '../../lib/store.svelte';
  import WindowControls from './WindowControls.svelte';

  interface Item {
    id: PageId;
    label: string;
    icon: typeof House;
    key: number;
  }

  const main: Item[] = [
    { id: 'home', label: 'Home', icon: House, key: 1 },
    { id: 'recent', label: 'Recent', icon: History, key: 2 },
    { id: 'customize', label: 'Customize', icon: Palette, key: 5 },
  ];
  const more: Item[] = [
    { id: 'profiles', label: 'Profiles', icon: Layers, key: 3 },
    { id: 'flags', label: 'Fast Flags', icon: Flag, key: 4 },
    { id: 'performance', label: 'Performance', icon: Activity, key: 6 },
    { id: 'about', label: 'About', icon: Info, key: 8 },
  ];

  let open = $state(false);
  let root = $state<HTMLDivElement>();
  let trigger = $state<HTMLButtonElement>();
  const inMore = $derived(more.find((m) => m.id === app.page) ?? null);
  const MoreIcon = $derived(inMore?.icon ?? LayoutGrid);

  $effect(() => {
    void app.page;
    open = false;
  });

  const entries = () => Array.from(root?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);

  async function toggle() {
    open = !open;
    if (!open) return;
    await tick();
    (entries().find((b) => b.getAttribute('aria-current')) ?? entries()[0])?.focus();
  }

  function choose(id: PageId) {
    open = false;
    app.go(id);
    trigger?.focus();
  }

  function onkeydown(e: KeyboardEvent) {
    if (!open) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        void toggle();
      }
      return;
    }
    const all = entries();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      open = false;
      trigger?.focus();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      all[(at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      all[e.key === 'Home' ? 0 : all.length - 1]?.focus();
    } else if (e.key === 'Tab') {
      open = false;
    }
  }

  function onpointerdown(e: PointerEvent) {
    if (open && !root?.contains(e.target as Node)) open = false;
  }
</script>

<svelte:window {onpointerdown} />

<header class="topbar" data-tauri-drag-region>
  <div class="brand" data-tauri-drag-region>
    <img class="word" src={wordUrl} alt="NOCT" width="116" height="26" />
    <img class="word dark" src={darkWordUrl} alt="NOCT" width="116" height="26" />
  </div>

  <nav aria-label="Main">
    {#each main as item (item.id)}
      {@const Icon = item.icon}
      <button
        class="tab"
        aria-current={app.page === item.id ? 'page' : undefined}
        aria-label={item.label}
        title="{item.label} ({modKey}{item.key})"
        onclick={() => app.go(item.id)}
      >
        <Icon size={17} strokeWidth={1.8} aria-hidden="true" /><span class="name">{item.label}</span>
      </button>
    {/each}
    <div class="more" bind:this={root} {onkeydown} role="presentation">
      <button
        bind:this={trigger}
        class="tab"
        class:on={!!inMore}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={inMore ? `More pages, ${inMore.label} is open` : 'More pages'}
        onclick={toggle}
      >
        <MoreIcon size={16} strokeWidth={1.8} aria-hidden="true" /><span class="name">{inMore?.label ?? 'More'}</span>
        <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
      </button>
      {#if open}
        <div class="list" role="menu" aria-label="More pages" tabindex="-1">
          {#each more as item (item.id)}
            {@const Icon = item.icon}
            <button
              role="menuitem"
              aria-current={app.page === item.id ? 'page' : undefined}
              onclick={() => choose(item.id)}
            >
              <Icon size={16} strokeWidth={1.8} aria-hidden="true" /><span>{item.label}</span><kbd>
                {modKey}{item.key}
              </kbd>
            </button>
          {/each}
        </div>
      {/if}
    </div>
  </nav>

  <div class="end" data-tauri-drag-region>
    <button
      class="tab gear"
      aria-label="Settings"
      title="Settings ({modKey}7)"
      aria-current={app.page === 'settings' ? 'page' : undefined}
      onclick={() => app.go('settings')}
    >
      <Settings size={19} strokeWidth={1.8} aria-hidden="true" />
    </button>
    {#if !isMac}<span class="rule" aria-hidden="true"></span><WindowControls />{/if}
  </div>
</header>

<style>
  .topbar {
    position: relative;
    z-index: 30;
    display: grid;
    grid-template-columns: minmax(max-content, 1fr) auto minmax(max-content, 1fr);
    align-items: center;
    height: var(--topbar);
    flex: none;
    padding-left: var(--pad);
    user-select: none;
  }
  :global(:root[data-season]) .topbar::before,
  :global(:root[data-custom-bg='on']) .topbar::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background: linear-gradient(
      color-mix(in srgb, var(--bg) 84%, transparent) 62%,
      color-mix(in srgb, var(--bg) 44%, transparent) 84%,
      transparent
    );
  }
  :global(:root[data-platform='macos']) .topbar {
    padding-left: 88px;
    padding-right: 10px;
  }
  .brand {
    display: flex;
    align-items: center;
  }
  .brand img {
    pointer-events: none;
  }
  .dark,
  :global(:root[data-theme='light']) .word:not(.dark) {
    display: none;
  }
  :global(:root[data-theme='light']) .dark {
    display: block;
  }
  nav {
    display: flex;
    gap: 5px;
  }
  .tab {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    height: 40px;
    padding: 0 16px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--text-2);
    font-size: 14px;
    font-weight: 560;
    white-space: nowrap;
    cursor: pointer;
    transition:
      background var(--dur-fast) var(--ease-out),
      color var(--dur-fast) var(--ease-out);
  }
  .tab:hover,
  .tab[aria-expanded='true'] {
    background: var(--surface-2);
    color: var(--text);
  }
  .tab:active {
    transform: scale(0.98);
  }
  .tab[aria-current],
  .tab.on {
    background: color-mix(in srgb, var(--accent) 18%, transparent);
    color: var(--accent-strong);
  }
  .more {
    position: relative;
  }
  .more > .tab {
    min-width: 165px;
    justify-content: center;
  }
  .list {
    position: absolute;
    top: calc(100% + 8px);
    left: 50%;
    width: 230px;
    margin-left: -115px;
    padding: 6px;
    border-radius: 16px;
    border: 1px solid var(--border-strong);
    background: var(--surface-solid);
    box-shadow: var(--shadow-lg);
    outline: none;
    animation: drop var(--dur) var(--ease-out);
  }
  @keyframes drop {
    from {
      opacity: 0;
      transform: translateY(-5px);
    }
  }
  .list button {
    display: flex;
    align-items: center;
    gap: 11px;
    width: 100%;
    height: 40px;
    padding: 0 12px;
    border: 0;
    border-radius: 11px;
    background: transparent;
    color: var(--text);
    font-weight: 550;
    text-align: left;
    cursor: pointer;
  }
  .list button:hover,
  .list button:focus-visible {
    background: var(--surface-3);
  }
  .list button[aria-current] {
    color: var(--accent-strong);
  }
  kbd {
    margin-left: auto;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-3);
  }
  .end {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    align-self: stretch;
  }
  .gear {
    width: 40px;
    padding: 0;
    justify-content: center;
  }
  .rule {
    width: 1px;
    height: 18px;
    margin: 0 4px 0 10px;
    background: var(--border-strong);
  }
  @media (max-width: 1060px) {
    .tab {
      padding: 0 12px;
    }
    .more > .tab {
      min-width: 157px;
    }
  }
  @media (max-width: 860px) {
    nav {
      gap: 2px;
    }
    .tab {
      padding: 0 13px;
    }
    .tab .name {
      display: none;
    }
    .more > .tab {
      min-width: 0;
    }
    .gear {
      padding: 0;
    }
    .rule {
      margin: 0 0 0 6px;
    }
  }
</style>
