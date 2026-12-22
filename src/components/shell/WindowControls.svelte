<script lang="ts">
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import { onMount } from 'svelte';

  const win = getCurrentWindow();
  let maximized = $state(false);

  onMount(() => {
    win.isMaximized().then((m) => (maximized = m));
    const un = win.onResized(async () => (maximized = await win.isMaximized()));
    return () => {
      un.then((f) => f());
    };
  });
</script>

<div class="controls">
  <button class="ctl" aria-label="Minimize" title="Minimize" onclick={() => win.minimize()}>
    <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 5h8" /></svg>
  </button>
  <button
    class="ctl"
    aria-label={maximized ? 'Restore' : 'Maximize'}
    title={maximized ? 'Restore' : 'Maximize'}
    onclick={() => win.toggleMaximize()}
  >
    {#if maximized}
      <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1h6v6M1 3h6v6H1z" /></svg>
    {:else}
      <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1h8v8H1z" /></svg>
    {/if}
  </button>
  <button class="ctl close" aria-label="Close" title="Close" onclick={() => win.close()}>
    <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 1l8 8M9 1l-8 8" /></svg>
  </button>
</div>

<style>
  .controls {
    display: flex;
    align-self: stretch;
  }
  .ctl {
    position: relative;
    width: 46px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--text-2);
    display: grid;
    place-items: center;
    cursor: default;
  }
  .ctl::before {
    content: '';
    position: absolute;
    inset: max(0px, 50% - 19px) 0;
    transition: background var(--dur-fast) var(--ease-out);
  }
  .ctl:hover {
    color: var(--text);
  }
  .ctl:hover::before {
    background: var(--surface-3);
  }
  .ctl.close:hover {
    color: #fff;
  }
  .ctl.close:hover::before {
    background: #c42b3a;
  }
  .ctl:focus-visible {
    box-shadow: none;
  }
  .ctl:focus-visible::before {
    box-shadow: inset 0 0 0 2px var(--accent-strong);
  }
  svg {
    position: relative;
    width: 10px;
    height: 10px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1;
    shape-rendering: crispEdges;
  }
</style>
