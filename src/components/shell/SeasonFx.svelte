<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { seasons } from '../../lib/season.svelte';
  import type { Season } from '../../lib/season';
  import {
    buildBackdrop,
    buildFrost,
    createPainter,
    dropSprites,
    type Painter,
    type Zone,
  } from '../../lib/seasonScene';
  import { app } from '../../lib/store.svelte';

  interface Scene {
    key: string;
    painter: Painter;
    nodes: HTMLCanvasElement[];
    since: number;
    elapsed: number;
  }

  const FADE = 600;
  const FRAME = 1000 / 32;
  const ZONES = '.glass, aside.sidebar';

  let host: HTMLDivElement;
  let backCanvas: HTMLCanvasElement;
  let frontCanvas: HTMLCanvasElement;
  let back: CanvasRenderingContext2D;
  let front: CanvasRenderingContext2D;

  let scene: Scene | null = null;
  let leaving: { scene: Scene; until: number } | null = null;
  let zones: Zone[] = [];
  let view = { w: 0, h: 0, k: 1 };
  let raf = 0;
  let last = 0;
  let timer = 0;
  let measureTimer = 0;
  let scrollQueued = false;
  const cache = new Map<string, HTMLCanvasElement>();

  function scale() {
    return Math.min(window.devicePixelRatio || 1, 1.5);
  }

  function remember(key: string, make: () => HTMLCanvasElement): HTMLCanvasElement {
    let node = cache.get(key);
    if (node) {
      cache.delete(key);
    } else {
      node = make();
    }
    cache.set(key, node);
    while (cache.size > 6) {
      const oldest = cache.keys().next().value as string;
      if (cache.get(oldest)?.isConnected) break;
      cache.delete(oldest);
    }
    return node;
  }

  function size() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const k = Math.min(window.devicePixelRatio || 1, 2);
    view = { w, h, k };
    for (const c of [backCanvas, frontCanvas]) {
      c.width = Math.max(1, Math.round(w * k));
      c.height = Math.max(1, Math.round(h * k));
    }
  }

  function measure() {
    const next: Zone[] = [];
    for (const el of document.querySelectorAll(ZONES)) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > view.h) continue;
      next.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
    }
    zones = next;
    if (!raf) draw();
  }

  function queueMeasure(delay = 0) {
    clearTimeout(measureTimer);
    measureTimer = window.setTimeout(measure, delay);
  }

  function onScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      measure();
    });
  }

  function draw() {
    if (!back || !front) return;
    back.clearRect(0, 0, backCanvas.width, backCanvas.height);
    front.clearRect(0, 0, frontCanvas.width, frontCanvas.height);
    if (seasons.motion === 'off') return;
    const faint = seasons.motion === 'reduced';
    const settled = !raf;
    const now = performance.now();
    if (leaving && settled) leaving = null;
    if (leaving) {
      const alpha = 1 - (now - leaving.until + FADE) / FADE;
      if (alpha > 0) {
        leaving.scene.painter.paint(back, front, leaving.scene.elapsed, { alpha, faint, zones, ...view });
      } else {
        leaving = null;
      }
    }
    if (scene) {
      const alpha = settled ? 1 : Math.min(1, (now - scene.since) / FADE);
      scene.painter.paint(back, front, scene.elapsed, { alpha, faint, zones, ...view });
    }
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (now - last < FRAME) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (scene) scene.elapsed += dt;
    if (leaving) leaving.scene.elapsed += dt;
    draw();
  }

  function sync() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    if (!scene && !leaving) {
      draw();
      return;
    }
    if (seasons.motion === 'full' && !seasons.idle) {
      raf = requestAnimationFrame(frame);
    } else {
      draw();
    }
  }

  function present(node: HTMLCanvasElement, animate: boolean) {
    for (const a of node.getAnimations()) a.cancel();
    node.style.opacity = '1';
    host.append(node);
    if (animate) node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: 'cubic-bezier(.33,0,.2,1)' });
  }

  function retire(old: Scene, animate: boolean) {
    for (const node of old.nodes) {
      if (!animate) {
        node.remove();
        continue;
      }
      node.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: FADE,
        easing: 'cubic-bezier(.33,0,.2,1)',
        fill: 'forwards',
      });
    }
    window.setTimeout(() => {
      for (const node of old.nodes) {
        if (!scene?.nodes.includes(node)) node.remove();
      }
    }, FADE + 40);
  }

  function build(season: Season, rich: boolean, scenery: boolean): Scene {
    const k = scale();
    const nodes: HTMLCanvasElement[] = [];
    if (scenery) {
      const bg = remember(`bg|${season}|${rich}|${k}`, () => buildBackdrop(season, rich, true, k));
      bg.className = 'bg';
      nodes.push(bg);
      if (season === 'winter') {
        const rim = remember(`rim|${rich}|${k}`, () => buildFrost(rich, k));
        rim.className = 'rim';
        nodes.push(rim);
      }
    }
    return {
      key: `${season}|${rich}|${scenery}`,
      painter: createPainter(season, rich, view.w, view.h),
      nodes,
      since: performance.now(),
      elapsed: 0,
    };
  }

  function apply(season: Season | null, rich: boolean, scenery: boolean, ready: boolean) {
    const key = ready && season ? `${season}|${rich}|${scenery}` : '';
    if ((scene?.key ?? '') === key) return;
    clearTimeout(timer);
    timer = window.setTimeout(
      () => {
        const animate = seasons.motion === 'full';
        const old = scene;
        if (old) {
          leaving = { scene: old, until: performance.now() + FADE };
          retire(old, animate);
        }
        scene = null;
        if (key && season) {
          scene = build(season, rich, scenery);
          for (const node of scene.nodes) present(node, animate && !!old);
        }
        sync();
        queueMeasure(0);
      },
      scene || !key ? 0 : 120,
    );
  }

  $effect(() => {
    const season = seasons.active;
    const rich = seasons.style === 'woodland';
    const scenery = !seasons.customBg;
    const ready = app.ready;
    untrack(() => apply(season, rich, scenery, ready));
  });

  $effect(() => {
    void seasons.motion;
    void seasons.idle;
    untrack(sync);
  });

  $effect(() => {
    void app.page;
    untrack(() => queueMeasure(320));
  });

  onMount(() => {
    back = backCanvas.getContext('2d') as CanvasRenderingContext2D;
    front = frontCanvas.getContext('2d') as CanvasRenderingContext2D;
    size();
    const stop = seasons.watch();
    const onResize = () => {
      size();
      queueMeasure(80);
      if (!raf) draw();
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    const poll = window.setInterval(() => {
      if (raf) measure();
    }, 1200);
    return () => {
      stop();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, { capture: true });
      clearInterval(poll);
      clearTimeout(timer);
      clearTimeout(measureTimer);
      cancelAnimationFrame(raf);
      dropSprites();
      cache.clear();
    };
  });
</script>

<div class="fx" aria-hidden="true">
  <div class="layers" bind:this={host}></div>
  <canvas class="back" bind:this={backCanvas}></canvas>
  <canvas class="front" bind:this={frontCanvas}></canvas>
</div>

<style>
  .fx {
    display: contents;
  }
  .layers {
    display: contents;
  }
  .back,
  .front,
  .layers :global(canvas) {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .layers :global(.bg) {
    z-index: -1;
    object-fit: cover;
    object-position: 70% top;
  }
  .layers :global(.rim) {
    z-index: -1;
    object-fit: fill;
  }
  .back {
    z-index: -1;
  }
  .front {
    z-index: 25;
  }
</style>
