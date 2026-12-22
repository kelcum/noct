<script lang="ts">
  import type { Snippet } from 'svelte';
  import { fade, scale } from 'svelte/transition';
  import { ms } from '../../lib/motion';

  interface Props {
    open: boolean;
    title: string;
    description?: string;
    width?: number;
    onclose?: () => void;
    children?: Snippet;
    actions?: Snippet;
  }
  let { open = $bindable(), title, description, width = 460, onclose, children, actions }: Props = $props();

  const uid = $props.id();
  let panel = $state<HTMLDivElement | null>(null);
  let lastFocus: Element | null = null;

  function close() {
    open = false;
    onclose?.();
  }

  $effect(() => {
    if (open) {
      lastFocus = document.activeElement;
      queueMicrotask(() => {
        const first = panel?.querySelector<HTMLElement>(
          'button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        first?.focus({ preventScroll: true });
      });
    } else if (lastFocus instanceof HTMLElement) {
      lastFocus.focus();
    }
  });

  function onkeydown(e: KeyboardEvent) {
    if (!open || e.defaultPrevented) return;
    if (panel !== [...document.querySelectorAll('[role="dialog"]')].at(-1)) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
    if (e.key === 'Tab' && panel) {
      const items = [...panel.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, textarea')];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!panel.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }
</script>

<svelte:window {onkeydown} />

{#if open}
  <div class="scrim" transition:fade={{ duration: ms(140) }} onclick={close} aria-hidden="true"></div>
  <div class="wrap">
    <div
      bind:this={panel}
      class="panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby={uid}
      style:max-width="{width}px"
      transition:scale={{ duration: ms(180), start: 0.96 }}
    >
      <h2 id={uid}>{title}</h2>
      {#if description}<p class="desc">{description}</p>{/if}
      {#if children}<div class="body">{@render children()}</div>{/if}
      {#if actions}<div class="actions">{@render actions()}</div>{/if}
    </div>
  </div>
{/if}

<style>
  .scrim {
    position: fixed;
    inset: 0;
    background: rgba(5, 4, 12, 0.55);
    backdrop-filter: blur(3px);
    z-index: 50;
  }
  .wrap {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    padding: var(--space-6);
    z-index: 51;
    pointer-events: none;
  }
  .panel {
    pointer-events: auto;
    display: flex;
    flex-direction: column;
    width: 100%;
    max-height: calc(100vh - 48px);
    overflow: hidden;
    padding: var(--space-6);
    border-radius: var(--radius-xl);
    background: var(--surface-solid);
    border: 1px solid var(--border-strong);
    box-shadow: var(--shadow-lg);
  }
  h2 {
    font-size: var(--text-xl);
    overflow-wrap: anywhere;
  }
  .desc {
    margin-top: var(--space-2);
    color: var(--text-2);
  }
  .body {
    flex: 0 1 auto;
    min-height: 0;
    margin: calc(var(--space-4) - 4px) -6px -4px;
    padding: 4px 6px;
    overflow-y: auto;
  }
  .actions {
    display: flex;
    flex: none;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-6);
  }
</style>
