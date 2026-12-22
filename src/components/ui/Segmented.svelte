<script lang="ts" generics="T extends string">
  import { tick } from 'svelte';
  import { app } from '../../lib/store.svelte';

  interface Option {
    value: T;
    label: string;
    title?: string;
  }
  interface Props {
    options: Option[];
    value: T;
    label: string;
    size?: 'sm' | 'md';
    disabled?: boolean;
    onchange?: (value: T) => void;
  }
  let { options, value = $bindable(), label, size = 'md', disabled = false, onchange }: Props = $props();
  let shown = $derived.by(() => {
    void app.settled;
    return value;
  });

  function pick(v: T) {
    if (disabled || v === shown) return;
    shown = v;
    if (onchange) onchange(v);
    else value = v;
  }

  async function onkeydown(e: KeyboardEvent) {
    if (disabled) return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const group = e.currentTarget as HTMLElement;
    const i = options.findIndex((o) => o.value === shown);
    pick(options[(i + step + options.length) % options.length].value);
    await tick();
    group.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }
</script>

<div
  class="seg {size}"
  class:disabled
  role="radiogroup"
  aria-disabled={disabled}
  aria-label={label}
  tabindex="-1"
  {onkeydown}
>
  {#each options as o (o.value)}
    <button
      type="button"
      role="radio"
      aria-checked={o.value === shown}
      tabindex={o.value === shown ? 0 : -1}
      title={o.title}
      {disabled}
      class:active={o.value === shown}
      onclick={() => pick(o.value)}
    >
      {o.label}
    </button>
  {/each}
</div>

<style>
  .seg {
    display: inline-flex;
    padding: 3px;
    gap: 2px;
    border-radius: var(--radius-md);
    background: var(--surface);
    border: 1px solid var(--border);
  }
  .seg.disabled {
    opacity: 0.5;
  }
  button {
    height: 28px;
    padding: 0 12px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: var(--text-2);
    font-weight: 550;
    font-size: var(--text-sm);
    cursor: pointer;
    transition:
      background var(--dur) var(--ease-out),
      color var(--dur-fast) var(--ease-out);
  }
  .sm button {
    height: 24px;
    padding: 0 9px;
    font-size: var(--text-xs);
  }
  button:hover {
    color: var(--text);
  }
  button.active {
    background: var(--accent);
    color: var(--text-on-accent);
    font-weight: 620;
  }
</style>
