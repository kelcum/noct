<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label: string;
    hint?: string;
    warning?: string;
    stacked?: boolean;
    children: Snippet;
  }
  let { label, hint, warning, stacked = false, children }: Props = $props();
</script>

<div class="field" class:stacked>
  <div class="copy" class:hinted={hint || warning}>
    <div class="label">{label}</div>
    {#if hint}<div class="hint">{hint}</div>{/if}
    {#if warning}<div class="warning">{warning}</div>{/if}
  </div>
  <div class="control">{@render children()}</div>
</div>

<style>
  .field {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-6);
    padding: var(--space-4) 0;
    border-top: 1px solid var(--border);
  }
  .field:first-child {
    border-top: 0;
  }
  .stacked {
    flex-flow: column nowrap;
    align-items: stretch;
    gap: var(--space-3);
  }
  .copy {
    flex: 1 1 auto;
    min-width: 0;
  }
  .hinted {
    flex-basis: 180px;
  }
  .stacked .copy {
    flex: none;
  }
  .label {
    font-weight: 550;
  }
  .hint {
    margin-top: 2px;
    color: var(--text-2);
    font-size: var(--text-sm);
    max-width: 62ch;
    overflow-wrap: anywhere;
  }
  .warning {
    margin-top: 6px;
    color: var(--warn);
    font-size: var(--text-sm);
    max-width: 62ch;
  }
  .control {
    flex: none;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    max-width: 100%;
  }
  .control :global(.select) {
    min-width: 0;
  }
</style>
