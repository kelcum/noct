<script lang="ts" module>
  import type { Component } from 'svelte';

  export interface MenuItem {
    label: string;
    icon?: Component<any>;
    danger?: boolean;
    disabled?: boolean;
    onselect: () => void;
  }
</script>

<script lang="ts">
  import { Ellipsis } from '@lucide/svelte';
  import { tick } from 'svelte';
  import { app } from '../../lib/store.svelte';

  interface Props {
    items: MenuItem[];
    label?: string;
    size?: 'sm' | 'md';
    align?: 'start' | 'end';
  }

  let { items, label = 'More actions', size = 'sm', align = 'end' }: Props = $props();

  let open = $state(false);
  let root: HTMLDivElement | undefined = $state();
  let trigger: HTMLButtonElement | undefined = $state();
  let list: HTMLDivElement | undefined = $state();
  let up = $state(false);
  let flip = $state(false);

  const buttons = () => Array.from(list?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);

  async function show() {
    const r = trigger?.getBoundingClientRect();
    const floor = trigger?.closest('.scroll')?.getBoundingClientRect().bottom ?? window.innerHeight;
    up = !!r && floor - r.bottom < 28 + items.length * 32;
    flip = false;
    open = true;
    await tick();
    if (align === 'end' && list && (r?.right ?? 0) - list.offsetWidth < 8) {
      flip = true;
      await tick();
    }
    buttons()[0]?.focus();
  }

  function hide(refocus = false) {
    open = false;
    if (refocus) trigger?.focus();
  }

  $effect(() => {
    void app.page;
    open = false;
  });

  function pick(item: MenuItem) {
    hide(true);
    item.onselect();
  }

  function onkeydown(e: KeyboardEvent) {
    if (!open) return;
    const all = buttons();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      hide(true);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      all[(at + step + all.length) % all.length]?.focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      all[e.key === 'Home' ? 0 : all.length - 1]?.focus();
    } else if (e.key === 'Tab') {
      hide();
    }
  }

  function onpointerdown(e: PointerEvent) {
    if (open && root && !root.contains(e.target as Node)) hide();
  }
</script>

<svelte:window {onpointerdown} />

<div class="menu" bind:this={root} {onkeydown} role="presentation">
  <button
    bind:this={trigger}
    type="button"
    class="trigger {size}"
    aria-label={label}
    title={label}
    aria-haspopup="menu"
    aria-expanded={open}
    onclick={() => (open ? hide() : show())}
  >
    <Ellipsis size={size === 'sm' ? 15 : 17} strokeWidth={2} aria-hidden="true" />
  </button>
  {#if open}
    <div class="list" class:up class:start={align === 'start' || flip} bind:this={list} role="menu" aria-label={label}>
      {#each items as item (item.label)}
        {@const Icon = item.icon}
        <button
          type="button"
          role="menuitem"
          class:danger={item.danger}
          disabled={item.disabled}
          onclick={() => pick(item)}
        >
          {#if Icon}<Icon size={14} strokeWidth={1.9} aria-hidden="true" />{/if}
          <span>{item.label}</span>
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .menu {
    position: relative;
    display: inline-flex;
  }
  .trigger {
    --h: 28px;
    display: inline-grid;
    place-items: center;
    width: var(--h);
    height: var(--h);
    border-radius: var(--radius-sm);
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-2);
    cursor: pointer;
    transition:
      background var(--dur-fast) var(--ease-out),
      color var(--dur-fast) var(--ease-out);
  }
  .trigger.md {
    --h: 34px;
    border-radius: var(--radius-md);
  }
  .trigger:hover,
  .trigger[aria-expanded='true'] {
    color: var(--text);
    background: var(--surface-2);
  }
  .trigger:focus-visible {
    box-shadow: var(--focus);
  }
  .list {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 40;
    min-width: 200px;
    padding: 5px;
    display: flex;
    flex-direction: column;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-strong);
    background: var(--surface-solid);
    box-shadow: var(--shadow-lg);
    transform-origin: top right;
    animation: pop var(--dur) var(--ease-out);
  }
  .list.up {
    top: auto;
    bottom: calc(100% + 6px);
    transform-origin: bottom right;
  }
  .list.start {
    right: auto;
    left: 0;
    transform-origin: top left;
  }
  .list.start.up {
    transform-origin: bottom left;
  }
  .list button {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 32px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text);
    font: inherit;
    font-size: var(--text-sm);
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
  }
  .list button :global(svg) {
    color: var(--text-3);
  }
  .list button:hover:not(:disabled),
  .list button:focus-visible {
    background: var(--surface-3);
    outline: none;
  }
  .list button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .list button.danger,
  .list button.danger :global(svg) {
    color: var(--bad);
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.96);
    }
  }
</style>
