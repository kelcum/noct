<script lang="ts">
  interface Props {
    values: (number | null)[];
    times?: number[];
    max?: number;
    height?: number;
    color?: string;
    label: string;
    grid?: boolean;
  }
  let { values, times, max, height = 44, color = 'var(--accent-strong)', label, grid = false }: Props = $props();

  const W = 240;
  const PAUSE = 6500;
  const top = $derived(max ?? Math.max(1, ...values.filter((v): v is number => v != null)) * 1.15);
  const lines = $derived.by(() => {
    const n = values.length;
    const out: { points: string; area: string }[] = [];
    let run: string[] = [];
    let from = 0;
    const span = times && n > 1 ? times[n - 1] - times[0] : 0;
    const x = (i: number) => ((times && span ? (times[i] - times[0]) / span : i / (n - 1)) * W).toFixed(1);
    const end = (i: number) => {
      if (run.length > 1) {
        const points = run.join(' ');
        out.push({ points, area: `${x(from)},${height} ${points} ${x(i)},${height}` });
      }
      run = [];
    };
    for (let i = 0; i < n; i++) {
      const v = values[i];
      if (times && i && times[i] - times[i - 1] > PAUSE) end(i - 1);
      if (v == null) end(i - 1);
      else {
        if (!run.length) from = i;
        run.push(`${x(i)},${(height - (Math.min(v, top) / top) * (height - 2) - 1).toFixed(1)}`);
      }
    }
    end(n - 1);
    return out;
  });
  const id = `spark-${Math.random().toString(36).slice(2, 8)}`;
</script>

<svg viewBox="0 0 {W} {height}" preserveAspectRatio="none" role="img" aria-label={label} style:height="{height}px">
  <defs>
    <linearGradient {id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color={color} stop-opacity="0.28" />
      <stop offset="1" stop-color={color} stop-opacity="0" />
    </linearGradient>
  </defs>
  {#if grid}
    {#each [0.5, 1] as f (f)}
      <line
        x1="0"
        x2={W}
        y1={height - f * (height - 2) - 1}
        y2={height - f * (height - 2) - 1}
        class="grid"
        vector-effect="non-scaling-stroke"
      />
    {/each}
    <line x1="0" x2={W} y1={height - 0.5} y2={height - 0.5} class="base" vector-effect="non-scaling-stroke" />
  {/if}
  {#each lines as line, i (i)}
    <polygon points={line.area} fill="url(#{id})" />
    <polyline
      points={line.points}
      fill="none"
      stroke={color}
      stroke-width="1.6"
      vector-effect="non-scaling-stroke"
      stroke-linejoin="round"
    />
  {/each}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    overflow: visible;
  }
  .grid {
    stroke: var(--border);
    stroke-dasharray: 3 4;
  }
  .base {
    stroke: var(--border-strong);
  }
</style>
