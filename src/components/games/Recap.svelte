<script lang="ts">
  import { save } from '@tauri-apps/plugin-dialog';
  import { ChartColumn, Copy, Download, Flame, Share2 } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import Button from '../ui/Button.svelte';
  import Card from '../ui/Card.svelte';
  import Dialog from '../ui/Dialog.svelte';
  import Segmented from '../ui/Segmented.svelte';
  import GameIcon from './GameIcon.svelte';
  import { api } from '../../lib/api';
  import { duration } from '../../lib/format';
  import { computer } from '../../lib/platform';
  import { buildRecap, hoursLabel, withCurrent, type RecapRange } from '../../lib/recap';
  import { CARD_H, CARD_W, cardBlob, drawCard } from '../../lib/recapCard';
  import { app } from '../../lib/store.svelte';

  let range = $state<RecapRange>('week');
  let at = $state(new Date());
  let sharing = $state(false);
  let canvas = $state<HTMLCanvasElement>();

  onMount(() => {
    const t = setInterval(() => (at = new Date()), 60_000);
    return () => clearInterval(t);
  });

  const counted = $derived(withCurrent(app.playtime, app.settings.games.history ? app.nowPlaying : null, at));
  const r = $derived(buildRecap(counted, range, at));
  const enough = $derived(r.totalMs >= 60_000);
  const total = $derived(hoursLabel(r.totalMs));
  const peak = $derived(Math.max(1, ...r.bars.map((b) => b.ms)));
  const change = $derived.by(() => {
    if (r.previousMs == null) return null;
    const diff = r.totalMs - r.previousMs;
    const span = range === 'week' ? 'the 7 days before' : 'the 30 days before';
    if (Math.abs(diff) < 60_000) return `Same as ${span}`;
    return `${duration(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than ${span}`;
  });

  const accent = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#A3D9B4';
  const cardAccent = () =>
    document.documentElement.dataset.theme === 'light' || !accent().startsWith('#') ? '#A3D9B4' : accent();

  $effect(() => {
    if (sharing && canvas) void drawCard(canvas, r, cardAccent());
  });

  async function copyCard() {
    if (!canvas) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': cardBlob(canvas) })]);
      app.toast('Recap copied. Paste it anywhere.', 'ok');
    } catch {
      app.toast("Couldn't copy the image. Save it instead.", 'warn');
    }
  }

  async function saveCard() {
    if (!canvas) return;
    const path = await save({
      defaultPath: `noct-recap-${range}.png`,
      filters: [{ name: 'PNG image', extensions: ['png'] }],
    });
    if (!path) return;
    const png = canvas.toDataURL('image/png').split(',')[1];
    await app.attempt(() => api.playtimeSaveCard(path, png), 'Recap saved');
  }
</script>

<div class="bar">
  <Segmented
    label="Recap range"
    bind:value={range}
    options={[
      { value: 'week', label: '7 days' },
      { value: 'month', label: '30 days' },
      { value: 'year', label: String(at.getFullYear()) },
    ]}
  />
  {#if enough}
    <Button variant="primary" icon={Share2} onclick={() => (sharing = true)}>Share</Button>
  {/if}
</div>

{#if !enough}
  <Card>
    <div class="empty">
      <ChartColumn size={28} strokeWidth={1.5} aria-hidden="true" />
      <h3>{app.settings.games.history ? 'No play time yet' : 'History is off'}</h3>
      <p>
        {app.settings.games.history
          ? 'Play something with NOCT open and your hours, top games and streak show up here.'
          : `Turn on Keep a history to count your play time, on this ${computer} only.`}
      </p>
    </div>
  </Card>
{:else}
  <div class="grid">
    <Card>
      <p class="total"><strong>{total.value}</strong> {total.unit}</p>
      {#if change}<p class="change">{change}</p>{/if}
      <ol class="bars" class:dense={r.bars.length > 12}>
        {#each r.bars as b (b.title)}
          <li title="{b.title}: {b.ms ? duration(b.ms) : 'nothing'}">
            <span class="track">
              <span class="fill" class:now={b.now} style:height="{(b.ms / peak) * 100}%"></span>
            </span>
            <span class="tick" aria-hidden="true">{b.label}</span>
            <span class="sr">{b.title}: {b.ms ? duration(b.ms) : 'nothing'}</span>
          </li>
        {/each}
      </ol>
      <dl class="facts">
        <div>
          <dt>Days played</dt>
          <dd>{r.daysPlayed} of {r.daysInRange}</dd>
        </div>
        <div>
          <dt>Current streak</dt>
          <dd>
            {#if r.streak > 1}<Flame size={14} aria-hidden="true" />{/if}
            {r.streak} day{r.streak === 1 ? '' : 's'}
          </dd>
        </div>
        {#if r.busiest}
          <div>
            <dt>Longest day</dt>
            <dd>{duration(r.busiest.ms)} <span class="when">{r.busiest.title}</span></dd>
          </div>
        {/if}
      </dl>
    </Card>

    <Card title="Most played">
      <ol class="games">
        {#each r.games as g (g.key)}
          <li>
            <GameIcon url={g.iconUrl} size={40} />
            <div class="game">
              <div class="line">
                <span class="name" title={g.name ?? ''}>{g.name ?? `Place ${g.placeId}`}</span>
                <span class="time">{duration(g.ms)}</span>
              </div>
              <span class="meter"><span style:width="{(g.ms / r.games[0].ms) * 100}%"></span></span>
            </div>
          </li>
        {/each}
      </ol>
      {#if r.gameCount > r.games.length}
        <p class="more">and {r.gameCount - r.games.length} more game{r.gameCount - r.games.length === 1 ? '' : 's'}</p>
      {/if}
    </Card>
  </div>
  <p class="note">
    Counted while NOCT is open, and kept on this {computer} only. Clearing your history clears this too.
  </p>
{/if}

<Dialog
  bind:open={sharing}
  title="Share your recap"
  description="This picture is made on your {computer}. It goes nowhere until you send it."
  width={680}
>
  <canvas
    class="card"
    bind:this={canvas}
    width={CARD_W}
    height={CARD_H}
    aria-label="{r.title}: {total.value} {total.unit}"
  ></canvas>
  {#snippet actions()}
    <Button variant="ghost" icon={Download} onclick={saveCard}>Save image</Button>
    <Button variant="primary" icon={Copy} onclick={copyCard}>Copy image</Button>
  {/snippet}
</Dialog>

<style>
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--space-4);
    min-height: 36px;
  }
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    gap: var(--space-4);
    align-items: stretch;
  }
  @media (max-width: 860px) {
    .grid {
      grid-template-columns: 1fr;
    }
  }
  .total {
    margin: 0;
    font-size: var(--text-xl);
    font-weight: 600;
    color: var(--text-2);
  }
  .total strong {
    font-size: 64px;
    line-height: 1;
    font-weight: 700;
    letter-spacing: -0.03em;
    color: var(--accent-strong);
    font-variant-numeric: tabular-nums;
    margin-right: 0.08em;
  }
  .change {
    margin: 6px 0 0;
    font-size: var(--text-sm);
    color: var(--text-3);
  }
  .bars {
    display: flex;
    gap: 8px;
    margin: var(--space-5) 0 var(--space-4);
    padding: 0;
    list-style: none;
  }
  .bars.dense {
    gap: 3px;
  }
  .bars li {
    position: relative;
    flex: 1;
    min-width: 0;
  }
  .track {
    display: flex;
    align-items: flex-end;
    height: 120px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--text) 9%, transparent);
    overflow: hidden;
  }
  .fill {
    width: 100%;
    border-radius: 6px 6px 0 0;
    background: color-mix(in srgb, var(--accent) 58%, transparent);
    transition: height var(--dur-slow) var(--ease-out);
  }
  .fill.now,
  li:hover .fill {
    background: var(--accent);
  }
  .tick {
    display: block;
    height: 18px;
    margin-top: 6px;
    font-size: var(--text-xs);
    text-align: center;
    color: var(--text-3);
    white-space: nowrap;
  }
  .dense .tick {
    display: flex;
    justify-content: flex-end;
  }
  .dense li:nth-child(-n + 3) .tick {
    justify-content: flex-start;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-8);
    margin: 0;
  }
  dt {
    font-size: var(--text-sm);
    color: var(--text-3);
  }
  dd {
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 2px 0 0;
    font-weight: 600;
  }
  dd :global(svg) {
    color: var(--accent-strong);
  }
  .when {
    font-weight: 400;
    color: var(--text-3);
  }
  .games {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .games li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .game {
    flex: 1;
    min-width: 0;
  }
  .line {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .name {
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .time {
    flex: none;
    font-size: var(--text-sm);
    color: var(--text-2);
  }
  .meter {
    display: block;
    height: 5px;
    margin-top: 7px;
    border-radius: 3px;
    background: color-mix(in srgb, var(--text) 11%, transparent);
    overflow: hidden;
  }
  .meter span {
    display: block;
    height: 100%;
    border-radius: 3px;
    background: var(--accent);
  }
  .more,
  .note {
    margin: var(--space-4) 0 0;
    font-size: var(--text-sm);
    color: var(--text-2);
  }
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-6) var(--space-4);
    text-align: center;
    color: var(--text-3);
  }
  .empty h3 {
    margin: var(--space-2) 0 0;
    color: var(--text);
  }
  .empty p {
    max-width: 420px;
    margin: 0;
  }
  .card {
    display: block;
    width: 100%;
    height: auto;
    border-radius: var(--radius-md);
    border: 1px solid var(--border);
  }
</style>
