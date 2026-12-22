import type { Holiday } from './holiday';
import type { PaintOptions, Zone } from './seasonScene';

type Ctx = CanvasRenderingContext2D;

export interface Anchors {
  left: number;
  right: number;
  stage: Zone | null;
  port: Zone | null;
  clear: Zone[];
}

export type HolidayPaint = (back: Ctx, front: Ctx, time: number, o: PaintOptions, anchors: Anchors) => void;

const TAU = Math.PI * 2;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function gap(clear: Zone[], x: number, y: number): number {
  let nearest = 999;
  for (const z of clear) nearest = Math.min(nearest, Math.max(z.l - x, x - z.r, z.t - y, y - z.b));
  return nearest;
}

function glow(c: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.globalAlpha = alpha;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

const bulbs = ['#FF8A7A', '#FFD27A', '#9BE3B4', '#8CC8FF', '#F4A8D4'];

const lights: HolidayPaint = (_back, front, time, o, a) => {
  const span = a.right - a.left;
  if (span < 80) return;
  const swags = Math.max(1, Math.round(span / 190));
  const step = span / swags;
  const sag = 8;
  const at = (i: number, t: number) => ({ x: a.left + (i + t) * step, y: 1 + sag * 4 * t * (1 - t) });
  front.lineWidth = 1.2;
  front.strokeStyle = '#5E7A68';
  front.globalAlpha = 0.9 * o.alpha;
  front.beginPath();
  front.moveTo(a.left, 1);
  for (let i = 0; i < swags; i++) {
    front.quadraticCurveTo(a.left + (i + 0.5) * step, 1 + sag * 2, a.left + (i + 1) * step, 1);
  }
  front.stroke();
  let n = 0;
  for (let i = 0; i < swags; i++) {
    for (let j = 0; j < 7; j++, n++) {
      const p = at(i, (j + 0.5) / 7);
      const color = bulbs[n % bulbs.length];
      const lit = 0.72 + 0.28 * Math.sin(time * 0.9 + n * 1.9);
      glow(front, p.x, p.y + 5, 15, color, 0.42 * lit * o.alpha);
      front.globalAlpha = o.alpha;
      front.fillStyle = '#3B5245';
      front.fillRect(p.x - 1.5, p.y - 0.5, 3, 3);
      front.fillStyle = color;
      front.globalAlpha = (0.6 + 0.4 * lit) * o.alpha;
      front.beginPath();
      front.ellipse(p.x, p.y + 5.4, 2.7, 3.9, 0, 0, TAU);
      front.fill();
    }
  }
};

function bat(c: Ctx, x: number, y: number, s: number, flap: number, tilt: number) {
  const w = 1 - 0.35 * Math.abs(flap);
  const lift = flap * 7;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(0, -3);
  c.lineTo(1.4, -6);
  c.lineTo(2.6, -3);
  for (const side of [1, -1]) {
    c.moveTo(0, -3);
    c.quadraticCurveTo(side * 7 * w, -5 - lift, side * 19 * w, -7 - lift);
    c.quadraticCurveTo(side * 15 * w, -2 - lift * 0.6, side * 14 * w, 2 - lift * 0.4);
    c.quadraticCurveTo(side * 10 * w, -1, side * 8 * w, 3);
    c.quadraticCurveTo(side * 4 * w, 0, 0, 6);
  }
  c.moveTo(0, -3);
  c.lineTo(-1.4, -6);
  c.lineTo(-2.6, -3);
  c.fill();
  c.restore();
}

function pumpkin(c: Ctx, x: number, y: number, r: number, light: number, alpha: number) {
  glow(c, x, y - r * 0.7, r * 2.6, '#FF9B45', 0.3 * light * alpha);
  c.globalAlpha = alpha;
  c.fillStyle = '#6B7F4A';
  c.fillRect(x - r * 0.1, y - r * 1.75, r * 0.24, r * 0.4);
  for (const [dx, w, color] of [
    [-0.55, 0.55, '#A94F1F'],
    [0.55, 0.55, '#A94F1F'],
    [-0.27, 0.6, '#C9642A'],
    [0.27, 0.6, '#C9642A'],
    [0, 0.5, '#DD7836'],
  ] as [number, number, string][]) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x + dx * r, y - r * 0.72, w * r, r * 0.74, 0, 0, TAU);
    c.fill();
  }
  c.fillStyle = '#FFD98A';
  c.globalAlpha = (0.75 + 0.25 * light) * alpha;
  c.beginPath();
  for (const side of [-1, 1]) {
    c.moveTo(x + side * r * 0.2, y - r * 0.8);
    c.lineTo(x + side * r * 0.4, y - r * 1.12);
    c.lineTo(x + side * r * 0.58, y - r * 0.8);
    c.closePath();
  }
  c.moveTo(x - r * 0.62, y - r * 0.58);
  c.quadraticCurveTo(x, y - r * 0.34, x + r * 0.62, y - r * 0.58);
  c.lineTo(x + r * 0.36, y - r * 0.26);
  c.lineTo(x + r * 0.2, y - r * 0.38);
  c.lineTo(x, y - r * 0.16);
  c.lineTo(x - r * 0.2, y - r * 0.38);
  c.lineTo(x - r * 0.36, y - r * 0.26);
  c.closePath();
  c.fill();
}

const halloween: HolidayPaint = (back, front, time, o, a) => {
  for (let i = 0; i < 9; i++) {
    const speed = 22 + hash(i) * 26;
    const width = o.w + 160;
    const x = ((hash(i + 20) * width + time * speed) % width) - 80;
    const y = 18 + hash(i + 40) * o.h * 0.72 + Math.sin(time * 0.7 + i * 2.1) * 16;
    const s = 0.75 + hash(i + 60) * 0.85;
    back.globalAlpha = (0.55 + hash(i + 80) * 0.35) * clamp((gap(a.clear, x, y) - 14) / 26) * o.alpha;
    back.fillStyle = '#C08BD6';
    bat(back, x, y, s, Math.sin(time * 8 + i * 1.7), Math.sin(time * 0.7 + i) * 0.16);
  }
  if (!a.stage) return;
  const flicker = (n: number) => 0.8 + 0.2 * Math.sin(time * 3.1 + n) * Math.sin(time * 1.7 + n * 2);
  if (gap(a.clear, o.w - 92, o.h - 40) > 30) pumpkin(front, o.w - 92, o.h - 20, 26, flicker(0), o.alpha);
  if (gap(a.clear, o.w - 45, o.h - 28) > 20) pumpkin(front, o.w - 45, o.h - 16, 16, flicker(2), o.alpha);
};

const shells = [
  ['#FFE3A0', '#FFC46B'],
  ['#BFE6FF', '#7FC4FF'],
  ['#C9F2D5', '#8EE0AC'],
  ['#FFC9DC', '#FF9BC0'],
  ['#E2D2FF', '#B9A0FF'],
];

function launchSite(i: number, o: PaintOptions, a: Anchors) {
  const slot = (((i * 2) % 3) + 3) % 3;
  const across = (slot + 0.15 + 0.7 * hash(i + 5)) / 3;
  if (a.stage) {
    const x = o.w * (0.4 + 0.56 * across);
    const y = o.h * (0.16 + 0.26 * hash(i + 9));
    const size = o.h * (0.17 + 0.11 * hash(i + 13));
    const top = Math.min(...a.clear.map((z) => z.t));
    if (x - size > Math.max(...a.clear.map((z) => z.r))) return { x, y, size };
    const room = Math.max(o.h * 0.1, Math.min(size, top * 0.55));
    return { x, y: Math.max(room * 0.6, Math.min(y, top - room - 12)), size: room };
  }
  return { x: 60 + (o.w - 120) * across, y: 40 + 34 * hash(i + 9), size: 120 + 50 * hash(i + 13) };
}

const fireworks: HolidayPaint = (back, _front, time, o, a) => {
  const every = 0.95;
  const rise = 1.1;
  const life = 2.6;
  back.save();
  back.globalCompositeOperation = 'lighter';
  back.lineCap = 'round';
  const newest = Math.floor(time / every);
  for (let i = Math.max(-2, newest - 4); i <= newest; i++) {
    const age = time - i * every;
    const { x, y, size } = launchSite(i, o, a);
    const [light, deep] = shells[Math.abs(i * 3 + 1) % shells.length];
    if (age < rise) {
      const t = 1 - (1 - age / rise) ** 2;
      const top = o.h + (y - o.h) * t;
      const tail = 26 * (1 - t) + 4;
      const free = clamp((Math.min(gap(a.clear, x, top), gap(a.clear, x, top + tail)) - 4) / 18);
      back.globalAlpha = 0.6 * o.alpha * (1 - t * 0.5) * free;
      back.strokeStyle = light;
      back.lineWidth = 1.6;
      back.beginPath();
      back.moveTo(x, top);
      back.lineTo(x, top + tail);
      back.stroke();
      continue;
    }
    const t = (age - rise) / life;
    if (t >= 1) continue;
    const spread = 1 - (1 - t) ** 3.4;
    const radius = size * spread;
    const fade = clamp(t / 0.06) * (1 - t) ** 1.5;
    glow(back, x, y, Math.max(1, Math.min(radius * 1.5 + 20, gap(a.clear, x, y))), deep, 0.5 * fade * o.alpha);
    const rays = 52;
    for (let j = 0; j < rays; j++) {
      const angle = (j / rays) * TAU + hash(i * 41 + j) * 0.16;
      const reach = radius * (0.62 + 0.38 * hash(i * 17 + j));
      const drop = 46 * t * t;
      const px = x + Math.cos(angle) * reach;
      const py = y + Math.sin(angle) * reach + drop;
      const tail = 0.82;
      const sx = x + Math.cos(angle) * reach * tail;
      const sy = y + Math.sin(angle) * reach * tail + drop * 0.8;
      const free = clamp((Math.min(gap(a.clear, px, py), gap(a.clear, sx, sy)) - 4) / 18);
      back.globalAlpha = fade * (0.65 + 0.35 * hash(j + i)) * o.alpha * free;
      back.strokeStyle = j % 3 ? light : deep;
      back.lineWidth = 2;
      back.beginPath();
      back.moveTo(sx, sy);
      back.lineTo(px, py);
      back.stroke();
    }
  }
  back.restore();
};

const paints: Record<Holiday, HolidayPaint> = { halloween, christmas: lights, newyear: fireworks };

export function paintHoliday(holiday: Holiday, back: Ctx, front: Ctx, time: number, o: PaintOptions, anchors: Anchors) {
  for (const c of [back, front]) {
    c.save();
    c.setTransform(o.k, 0, 0, o.k, 0, 0);
  }
  const at = o.faint ? 2.2 : time + 2.2;
  const { stage, port, clear } = anchors;
  if (stage && holiday !== 'christmas') {
    const w = stage.r - stage.l;
    const h = stage.b - stage.t;
    if (port) {
      front.beginPath();
      front.rect(port.l, port.t, port.r - port.l, port.b - port.t);
      front.clip();
    }
    front.beginPath();
    front.roundRect(stage.l, stage.t, w, h, 22);
    front.clip();
    front.translate(stage.l, stage.t);
    const inside = clear.map((z) => ({
      l: z.l - stage.l,
      t: z.t - stage.t,
      r: z.r - stage.l,
      b: z.b - stage.t,
    }));
    paints[holiday](front, front, at, { ...o, w, h }, { ...anchors, clear: inside });
  } else {
    paints[holiday](back, front, at, o, anchors);
  }
  for (const c of [back, front]) c.restore();
}
