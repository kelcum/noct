<script lang="ts">
  import { isMac } from '../../lib/platform';
  import WindowControls from './WindowControls.svelte';
</script>

<div class="bar" data-tauri-drag-region>
  <div class="spacer" data-tauri-drag-region></div>
  {#if !isMac}<WindowControls />{/if}
</div>

<style>
  .bar {
    display: flex;
    align-items: stretch;
    height: 38px;
    flex: none;
    user-select: none;
  }
  .spacer {
    flex: 1;
  }
</style>
