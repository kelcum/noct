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
  import { paintHoliday, type Anchors } from '../../lib/holidayScene';
  import type { Holiday } from '../../lib/holiday';
  import { isMac } from '../../lib/platform';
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
  const CARDS = '.glass, .poster, .book, .notice';
  const CONTROLS = '.join, button, input, select, textarea, img, svg';
  const STRIP = 34;

  let host: HTMLDivElement;
  let backCanvas: HTMLCanvasElement;
  let frontCanvas: HTMLCanvasElement;
  let stripCanvas: HTMLCanvasElement;
  let back: CanvasRenderingContext2D;
  let front: CanvasRenderingContext2D;
  let strip: CanvasRenderingContext2D;

  let scene: Scene | null = null;
  let leaving: { scene: Scene; until: number } | null = null;
  let holiday: { name: Holiday; since: number; elapsed: number } | null = null;
  let anchors: Anchors = { left: 0, right: 0, stage: null, port: null, clear: [] };
  let zones: Zone[] = [];
  let view = { w: 0, h: 0, k: 1 };
  let raf = 0;
  let last = 0;
  let timer = 0;
  let poll = 0;
  let following = 0;
  let settles = 0;
  let layout = '';
  let watching = false;
  const cache = new Map<string, HTMLCanvasElement>();
  const range = document.createRange();
  const observer = new MutationObserver(follow);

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

  function active() {
    return !!(scene || leaving) && seasons.motion !== 'off';
  }

  function size() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const k = Math.min(window.devicePixelRatio || 1, 2);
    view = { w, h, k };
    const lit = active() && holiday?.name === 'christmas';
    for (const [c, cw, ch] of [
      [backCanvas, active() ? w : 0, h],
      [frontCanvas, active() ? w : 0, h],
      [stripCanvas, lit ? w : 0, STRIP],
    ] as [HTMLCanvasElement, number, number][]) {
      const pw = Math.max(1, Math.round(cw * k));
      const ph = cw ? Math.max(1, Math.round(ch * k)) : 1;
      if (c.width !== pw) c.width = pw;
      if (c.height !== ph) c.height = ph;
    }
  }

  function box(r: DOMRect, clip: Zone, bare = false): Zone | null {
    const z = {
      l: Math.max(r.left, clip.l),
      t: Math.max(r.top, clip.t),
      r: Math.min(r.right, clip.r),
      b: Math.min(r.bottom, clip.b),
      bare,
    };
    return z.r - z.l < 2 || z.b - z.t < 2 ? null : z;
  }

  function gather(el: Element, clip: Zone, out: Zone[]) {
    const card = el.matches(CARDS);
    if (card || el.matches(CONTROLS)) {
      const z = box(el.getBoundingClientRect(), clip, !card);
      if (z) out.push(z);
      return;
    }
    if (el.matches('.sr-only')) return;
    if (el.matches('.scroll')) clip = anchors.port ?? clip;
    for (const child of el.childNodes) {
      if (child instanceof Element) {
        gather(child, clip, out);
      } else if (child.nodeType === Node.TEXT_NODE && child.textContent?.trim()) {
        range.selectNode(child);
        const z = box(range.getBoundingClientRect(), clip, true);
        if (z) out.push(z);
      }
    }
  }

  function measure() {
    const full: Zone = { l: 0, t: 0, r: view.w, b: view.h };
    const rect = (e: Element | null) => e?.getBoundingClientRect();
    const zone = (r: DOMRect | undefined): Zone | null =>
      r?.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null;
    const controls = rect(document.querySelector('.controls'));
    anchors = {
      left: isMac ? 84 : 0,
      right: controls?.width ? controls.left - 14 : view.w,
      stage: zone(rect(document.querySelector('.poster.stage'))),
      port: zone(rect(document.querySelector('.scroll'))),
      clear: [...document.querySelectorAll('.poster.stage .panel :is(h2, p, button)')]
        .map((e) => zone(rect(e)))
        .filter((z) => z !== null),
    };
    zones = [];
    gather(document.querySelector('.shell') ?? document.body, full, zones);
    if (!anchors.stage) anchors.clear = zones.filter((z) => z.bare);
    const now = JSON.stringify([zones, anchors]);
    if (now === layout) return;
    layout = now;
    if (!raf) draw();
  }

  function track() {
    measure();
    following = performance.now() < settles ? requestAnimationFrame(track) : 0;
  }

  function onScroll() {
    following ||= requestAnimationFrame(track);
  }

  function follow() {
    settles = performance.now() + (seasons.motion === 'full' ? 560 : 160);
    onScroll();
  }

  function watch(on: boolean) {
    if (on === watching) return;
    watching = on;
    if (on) {
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        attributeFilter: ['class', 'open', 'hidden'],
      });
      window.addEventListener('scroll', onScroll, { capture: true, passive: true });
      poll = window.setInterval(() => raf && measure(), 1200);
      return;
    }
    observer.disconnect();
    window.removeEventListener('scroll', onScroll, { capture: true });
    clearInterval(poll);
    cancelAnimationFrame(following);
    following = 0;
    layout = '';
  }

  function draw() {
    if (!back || !front || !strip) return;
    back.clearRect(0, 0, backCanvas.width, backCanvas.height);
    front.clearRect(0, 0, frontCanvas.width, frontCanvas.height);
    strip.clearRect(0, 0, stripCanvas.width, stripCanvas.height);
    if (seasons.motion === 'off') return;
    const faint = seasons.motion === 'reduced';
    const settled = !raf;
    const now = performance.now();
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
    if (scene && holiday && anchors.right) {
      const alpha = settled ? 1 : Math.min(1, (now - holiday.since) / FADE);
      const over = holiday.name === 'christmas' ? strip : front;
      paintHoliday(holiday.name, back, over, holiday.elapsed, { alpha, faint, zones, ...view }, anchors);
    }
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (now - last < FRAME) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (scene) scene.elapsed += dt;
    if (leaving) leaving.scene.elapsed += dt;
    if (holiday) holiday.elapsed += dt;
    draw();
    if (!active()) sync();
  }

  function sync() {
    if (!back) return;
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    const moving = seasons.motion === 'full' && !seasons.idle;
    if (!moving) leaving = null;
    size();
    watch(active());
    if (!active()) {
      draw();
      return;
    }
    if (moving) {
      raf = requestAnimationFrame(frame);
    } else {
      draw();
    }
  }

  function present(node: HTMLCanvasElement, animate: boolean) {
    host.append(node);
    for (const a of node.getAnimations()) a.cancel();
    node.style.opacity = '1';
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
    clearTimeout(timer);
    if ((scene?.key ?? '') === key) return;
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
        if (watching) follow();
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
    const name = seasons.holiday;
    untrack(() => {
      holiday = name ? { name, since: performance.now(), elapsed: 0 } : null;
      if (!back) return;
      size();
      if (!raf) draw();
    });
  });

  $effect(() => {
    void seasons.motion;
    void seasons.idle;
    untrack(sync);
  });

  onMount(() => {
    back = backCanvas.getContext('2d') as CanvasRenderingContext2D;
    front = frontCanvas.getContext('2d') as CanvasRenderingContext2D;
    strip = stripCanvas.getContext('2d') as CanvasRenderingContext2D;
    size();
    const stop = seasons.watch();
    const onResize = () => {
      size();
      if (!watching) return;
      draw();
      follow();
    };
    window.addEventListener('resize', onResize);
    return () => {
      stop();
      window.removeEventListener('resize', onResize);
      watch(false);
      clearTimeout(timer);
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
  <canvas class="strip" bind:this={stripCanvas}></canvas>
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
  .strip,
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
  .strip {
    z-index: 31;
    height: 34px;
  }
</style>
