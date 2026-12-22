<script lang="ts" module>
  import type { Component } from 'svelte';

  export interface ShelfItem {
    id: string;
    label: string;
    note?: string;
    image?: string | null;
    fallback: string;
    position?: string;
    icon?: Component<any>;
    live?: boolean;
  }
</script>

<script lang="ts" generics="T extends ShelfItem">
  import { ArrowUpRight } from '@lucide/svelte';
  import { tick, type Snippet } from 'svelte';

  interface Props {
    items: T[];
    value: string;
    label: string;
    stage?: boolean;
    plain?: boolean;
    onchange?: (id: string) => void;
    cover?: Snippet<[T]>;
    panel: Snippet<[T]>;
  }
  let { items, value = $bindable(), label, stage = false, plain = false, onchange, cover, panel }: Props = $props();

  let root = $state<HTMLDivElement>();
  let broken = $state<Record<string, true>>({});

  async function open(id: string) {
    if (id === value) return;
    value = id;
    onchange?.(id);
    await tick();
    root?.querySelector<HTMLElement>('.poster.open')?.focus({ preventScroll: true });
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const t = e.target as HTMLElement;
    if (!t.classList.contains('spine') && !t.classList.contains('poster')) return;
    e.preventDefault();
    const at = items.findIndex((i) => i.id === value);
    open(items[(at + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length].id);
  }

  const picture = (item: T) => (item.image && !broken[item.image] ? item.image : item.fallback);
</script>

<div
  class="shelf"
  class:plain
  style:--n={items.length}
  bind:this={root}
  role="toolbar"
  tabindex="-1"
  aria-label={label}
  {onkeydown}
>
  {#each items as item (item.id)}
    {@const on = item.id === value}
    {@const Icon = item.icon ?? ArrowUpRight}
    <article class="poster" class:open={on} class:stage={on && stage} tabindex="-1" aria-label={item.label}>
      <div class="art">
        <img
          src={picture(item)}
          alt=""
          draggable="false"
          style:object-position={item.position ?? '50% 50%'}
          onerror={() => item.image && (broken = { ...broken, [item.image]: true })}
        />
        {#if cover}{@render cover(item)}{/if}
        <span class="shade"></span>
      </div>
      {#if on}
        <div class="panel"><div class="room">{@render panel(item)}</div></div>
      {:else}
        <button class="spine" aria-label="Show {item.label}" title={item.label} onclick={() => open(item.id)}>
          <span class="corner"><Icon size={16} strokeWidth={1.9} aria-hidden="true" /></span>
          {#if item.live}<span class="live" aria-hidden="true"></span>{/if}
          <span class="name">{item.label}</span>
          {#if item.note}<small>{item.note}</small>{/if}
        </button>
      {/if}
    </article>
  {/each}
</div>

<style>
  .shelf {
    --closed: clamp(70px, calc(46cqw / (var(--n) - 0.4)), 150px);
    --gap: clamp(7px, 0.8vw, 14px);
    container-type: inline-size;
    display: flex;
    gap: var(--gap);
    min-height: 0;
  }
  .shelf:has(:global([aria-haspopup='menu'][aria-expanded='true'])) {
    position: relative;
    z-index: 30;
  }
  .poster {
    --text: #f2fbf6;
    --text-2: #d3e1d8;
    --text-3: #b3c5b9;
    --surface-2: rgba(16, 27, 22, 0.78);
    --surface-3: rgba(62, 84, 71, 0.92);
    --surface-solid: #1d2922;
    --border: rgba(237, 255, 244, 0.26);
    --border-strong: rgba(237, 255, 244, 0.4);
    --highlight: rgba(255, 255, 255, 0.06);
    --ok: #5fd3a6;
    --round: clamp(15px, 1.7vw, 24px);
    position: relative;
    flex: 0 0 var(--closed);
    min-width: 0;
    border-radius: var(--round);
    color: var(--text);
    transition:
      flex-grow 480ms cubic-bezier(0.2, 0.82, 0.22, 1),
      flex-basis 480ms cubic-bezier(0.2, 0.82, 0.22, 1);
  }
  :global(:root[data-theme='light']) .poster {
    --accent: #a3d9b4;
    --accent-strong: #bdeacc;
    --text-on-accent: #101512;
  }
  .poster.open {
    flex: 100 1 0px;
  }
  .poster:focus-visible {
    border-radius: var(--round);
  }
  .art {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border-radius: inherit;
    background: #1d2922;
    box-shadow: inset 0 0 0 1px rgba(234, 255, 242, 0.13);
  }
  .art img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    user-select: none;
    transition:
      transform 650ms var(--ease-out),
      filter 300ms;
  }
  .poster:not(.open):hover .art img {
    transform: scale(1.06);
    filter: brightness(1.1);
  }
  :global(:root:not([data-motion='full'])) .poster,
  :global(:root:not([data-motion='full'])) .art img {
    transition: none;
  }
  .art::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px rgba(234, 255, 242, 0.14);
    pointer-events: none;
  }
  .shade {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(
      180deg,
      rgba(7, 21, 17, 0.32),
      transparent 26%,
      transparent 42%,
      rgba(8, 19, 15, 0.62) 64%,
      rgba(9, 20, 17, 0.95) 88%
    );
  }
  .open .shade {
    background:
      linear-gradient(0deg, rgba(7, 17, 15, 0.94), rgba(8, 20, 16, 0.62) min(30%, 180px), transparent max(62%, 330px)),
      radial-gradient(ellipse 78% 105% at 0% 80%, rgba(7, 20, 15, 0.95), rgba(8, 21, 17, 0.78) 48%, transparent 92%);
  }
  @media (max-width: 1000px) {
    .open .shade {
      background:
        linear-gradient(
          0deg,
          rgba(7, 17, 15, 0.94),
          rgba(8, 20, 16, 0.62) min(30%, 180px),
          transparent max(62%, 330px)
        ),
        radial-gradient(ellipse 150% 130% at 0% 80%, rgba(7, 20, 15, 0.95), rgba(8, 21, 17, 0.78) 48%, transparent 92%);
    }
  }
  .plain .open .shade {
    background: none;
  }
  .panel {
    position: absolute;
    inset: 0;
    z-index: 1;
    overflow: hidden;
    border-radius: inherit;
    animation: reveal 420ms 90ms var(--ease-out) both;
  }
  .room {
    position: absolute;
    inset: 0 auto 0 0;
    width: calc(100cqw - (var(--n) - 1) * (var(--closed) + var(--gap)));
  }
  .poster:has(:global([aria-haspopup='menu'][aria-expanded='true'])) .panel {
    z-index: 30;
    overflow: visible;
  }
  :global(:root:not([data-motion='full'])) .panel {
    animation: none;
  }
  @keyframes reveal {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  .spine {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-end;
    gap: 7px;
    --edge: clamp(8px, calc(var(--closed) * 0.11), 20px);
    padding: 0 var(--edge) clamp(16px, 3vh, 30px);
    border: 0;
    border-radius: inherit;
    background: transparent;
    color: var(--text);
    text-align: left;
    cursor: pointer;
  }
  .spine:focus-visible {
    border-radius: inherit;
  }
  .corner {
    position: absolute;
    top: 13px;
    right: 12px;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.24);
    background: rgba(11, 20, 18, 0.74);
    transition:
      background var(--dur) var(--ease-out),
      color var(--dur) var(--ease-out);
  }
  .spine:hover .corner {
    background: var(--accent);
    color: #101512;
  }
  .live {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--ok);
    box-shadow: 0 0 0 3px rgba(7, 17, 15, 0.7);
  }
  .name {
    display: -webkit-box;
    width: calc(var(--closed) - 2 * var(--edge));
    margin: -0.24em 0 -0.12em;
    padding: 0.24em 0 0.12em;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    font-size: clamp(12.5px, 1.22vw, 20px);
    font-weight: 650;
    letter-spacing: -0.02em;
    line-height: 1.26;
    overflow-wrap: anywhere;
  }
  small {
    font-size: 12px;
    color: var(--text-2);
  }
</style>
