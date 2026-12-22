import { palettes, type Season } from './season';

export const W = 1180;
export const H = 696;

const PI = Math.PI;
const TAU = PI * 2;

type Ctx = CanvasRenderingContext2D;

export interface Zone {
  l: number;
  t: number;
  r: number;
  b: number;
  bare?: boolean;
}

export interface PaintOptions {
  alpha: number;
  faint: boolean;
  zones: Zone[];
  w: number;
  h: number;
  k: number;
}

export interface Painter {
  paint(back: Ctx, front: Ctx, time: number, o: PaintOptions): void;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const rng = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

let filterSupport: boolean | null = null;
function canFilter(): boolean {
  if (filterSupport === null) {
    filterSupport = typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;
  }
  return filterSupport;
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function ink(hex: string, a: number): string {
  return `rgba(${rgb(hex).join(',')},${a})`;
}

function blend(hex: string, other: string, t: number): string {
  const b = rgb(other);
  return `#${rgb(hex)
    .map((a, i) =>
      Math.round(mix(a, b[i], t))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

function surface(w = W, h = H, scale = 1): Ctx {
  const el = document.createElement('canvas');
  el.width = Math.round(w * scale);
  el.height = Math.round(h * scale);
  const c = el.getContext('2d') as Ctx;
  c.scale(scale, scale);
  return c;
}

function light(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, power: number, falloff = 0.35) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, ink(col, power));
  g.addColorStop(0.5, ink(col, power * falloff));
  g.addColorStop(1, ink(col, 0));
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

function noiseSource(seed: number) {
  const rand = rng(seed);
  const grid = Float32Array.from({ length: 65536 }, rand);
  const at = (x: number, y: number) => grid[(x & 255) + ((y & 255) << 8)];
  return (x: number, y = 0) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const u = smooth(x - ix);
    const v = smooth(y - iy);
    return mix(mix(at(ix, iy), at(ix + 1, iy), u), mix(at(ix, iy + 1), at(ix + 1, iy + 1), u), v);
  };
}

let noiseFn: ((x: number, y?: number) => number) | null = null;
function getNoise() {
  return (noiseFn ??= noiseSource(719));
}

function drawSoft(c: Ctx, src: HTMLCanvasElement, px: number) {
  if (!canFilter()) {
    c.drawImage(src, 0, 0, W, H);
    return;
  }
  c.save();
  c.filter = `blur(${px}px)`;
  c.drawImage(src, 0, 0, W, H);
  c.restore();
}

function softened(src: HTMLCanvasElement, px: number): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const c = out.getContext('2d') as Ctx;
  if (canFilter()) {
    c.filter = `blur(${px}px)`;
    c.drawImage(src, 0, 0);
    return out;
  }
  const f = Math.max(1, Math.round(px * 1.6));
  if (f === 1) {
    c.drawImage(src, 0, 0);
    return out;
  }
  const tiny = document.createElement('canvas');
  tiny.width = Math.max(1, Math.round(w / f));
  tiny.height = Math.max(1, Math.round(h / f));
  const t = tiny.getContext('2d') as Ctx;
  t.imageSmoothingEnabled = true;
  t.imageSmoothingQuality = 'high';
  t.drawImage(src, 0, 0, tiny.width, tiny.height);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(tiny, 0, 0, w, h);
  return out;
}

function mist(c: Ctx, glowColor: string, lowColor: string, rich: boolean) {
  const noise = getNoise();
  const cloud = surface(W / 2, H / 2);
  const im = cloud.createImageData(W / 2, H / 2);
  const data = im.data;
  const sky = rgb(glowColor);
  const valley = rgb(blend(lowColor, glowColor, 0.4));
  for (let y = 0; y < H / 2; y++) {
    const high = y < 95;
    const tint = high ? sky : valley;
    for (let x = 0; x < W / 2; x++) {
      const u = x / 62;
      const v = y / 14 + noise(x / 80, y / 40) * 1.3;
      const a =
        noise(u, v) * 0.55 + noise(u * 2.6, v * 2.5) * 0.28 + noise(u * 6, v * 6) * 0.12 + noise(u * 16, v * 16) * 0.05;
      const f = high
        ? Math.exp(-((y - 28) ** 2) / 560 - (x - 428) ** 2 / 41500)
        : Math.exp(-((y - 263) ** 2) / 3300 - (x - 74) ** 2 / 28000);
      const i = (y * (W / 2) + x) * 4;
      data[i] = tint[0];
      data[i + 1] = tint[1];
      data[i + 2] = tint[2];
      data[i + 3] = Math.max(0, a - 0.29) * f * (rich ? (high ? 139 : 60) : 35);
    }
  }
  cloud.putImageData(im, 0, 0);
  c.drawImage(cloud.canvas, 0, 0, W, H);
}

function pine(c: Ctx, x: number, y: number, h: number, r: () => number) {
  const lean = (r() - 0.5) * 0.09 * h;
  const b = h * (0.12 + r() * 0.115);
  const tiers = Math.max(9, Math.ceil(h * 0.4));
  c.beginPath();
  c.moveTo(x + lean, y - h);
  c.lineTo(x + h * 0.014, y + 0.6);
  c.lineTo(x - h * 0.014, y + 0.6);
  c.closePath();
  for (let i = 0; i < tiers; i++) {
    const k = (i + 0.35) / tiers;
    const Y = y - h * (1 - k * 0.93);
    const mid = x + lean * (1 - k);
    for (let sign = -1; sign <= 1; sign += 2) {
      const size = b * sign * (0.09 + Math.pow(k, 0.78)) * (0.48 + r() * 0.67);
      const drop = (r() * 0.12 + 0.03) * h * (0.5 + k * 0.55);
      c.moveTo(mid, Y - h * 0.038);
      c.lineTo(mid + size * 0.37, Y + drop * 0.26);
      c.lineTo(mid + size * 0.42, Y + drop * 0.09);
      c.lineTo(mid + size * 0.75, Y + drop * 0.78);
      c.lineTo(mid + size, Y + drop);
      c.lineTo(mid + size * 0.67, Y + drop * 0.94);
      c.lineTo(mid + size * 0.82, Y + drop * 1.23);
      c.lineTo(mid + size * 0.32, Y + drop * 0.89);
      c.lineTo(mid + size * 0.46, Y + drop * 1.24);
      c.lineTo(mid, Y + drop * 0.75 + h * 0.03);
      c.closePath();
    }
  }
  c.fill();
}

type Point = [number, number];

function woods(c: Ctx, season: Season) {
  const noise = getNoise();
  const r = rng(64673);
  const t = palettes[season];
  const dark = '#0C1716';
  const twilight = blend(t.sky, t.glow, 0.31);
  const set = surface(W, H, 1.5);
  const x0 = 885;
  const y0 = 46;
  light(set, x0, 72, 448, 116, t.glow, 0.38, 0.48);
  light(set, x0, y0, 133, 98, t.glow, 0.28);
  light(set, x0, y0, 58, 58, t.glow, 0.28, 0.28);
  const moon = set.createLinearGradient(0, y0 - 20, 0, y0 + 22);
  moon.addColorStop(0, ink(blend(t.glow, '#FFFFFF', 0.7), 0.94));
  moon.addColorStop(0.8, ink(t.glow, 0.47));
  moon.addColorStop(1, ink(t.glow, 0.13));
  set.fillStyle = moon;
  set.beginPath();
  set.arc(x0, y0, 20, 0, TAU);
  set.fill();
  for (let i = 0; i < 26; i++) {
    const dx = r() * 600 - 300;
    light(set, x0 + dx, 35 + r() * 49, r() * 115 + 35, 1 + r() * 4, t.glow, r() * 0.2);
  }
  for (let i = 0; i < 78; i++) {
    const x = 410 + r() * 715;
    const y = r() * 70;
    const size = 0.38 + r() * 0.94;
    light(set, x, y, size, size, '#FCFFFB', r() * 0.62);
  }
  function ridge(points: Point[], jag: number, seed: number, color: string, tree: number, limit = 1185) {
    const height = (x: number) => {
      let n = 1;
      while (n < points.length - 1 && x > points[n][0]) n++;
      const [x1, y1] = points[n - 1];
      const [x2, y2] = points[n];
      const rough =
        noise(x / 54, seed) * 0.52 +
        noise(x / 16, seed) * 0.31 +
        noise(x / 5, seed) * 0.12 +
        noise(x / 1.7, seed) * 0.05 -
        0.5;
      return mix(y1, y2, (x - x1) / (x2 - x1)) + rough * jag;
    };
    set.fillStyle = color;
    set.beginPath();
    set.moveTo(-2, H);
    for (let x = -2; x <= limit; x++) set.lineTo(x, height(x));
    set.lineTo(limit, H);
    set.closePath();
    set.fill();
    if (tree) {
      for (let x = -4; x < limit; x += 0.95 + r() * tree * 0.19) {
        const h = tree * (0.26 + r() ** 2 * 0.81);
        pine(set, x, height(x) + h * 0.18, h, r);
      }
    }
  }
  ridge(
    [
      [0, 184],
      [465, 89],
      [563, 58],
      [634, 34],
      [713, 58],
      [767, 45],
      [843, 65],
      [887, 76],
      [966, 39],
      [1022, 52],
      [1135, 24],
      [1185, 53],
    ],
    23,
    2,
    blend(dark, twilight, 0.62),
    0,
  );
  light(set, 865, 72, 327, 37, t.glow, 0.33);
  ridge(
    [
      [0, 164],
      [491, 67],
      [537, 52],
      [590, 74],
      [683, 46],
      [784, 72],
      [836, 78],
      [910, 70],
      [1004, 49],
      [1055, 61],
      [1120, 51],
      [1185, 58],
    ],
    19,
    3,
    blend(dark, twilight, 0.41),
    5,
  );
  light(set, 833, 85, 434, 30, t.glow, 0.32, 0.5);
  ridge(
    [
      [0, 153],
      [406, 100],
      [544, 79],
      [611, 69],
      [727, 86],
      [829, 91],
      [946, 78],
      [1046, 66],
      [1185, 60],
    ],
    12,
    5,
    blend(dark, twilight, 0.26),
    13,
  );
  light(set, 855, 96, 431, 31, t.glow, 0.26, 0.4);
  ridge(
    [
      [0, 170],
      [399, 111],
      [528, 83],
      [636, 88],
      [738, 104],
      [889, 110],
      [989, 92],
      [1075, 88],
      [1185, 76],
    ],
    18,
    6,
    blend(dark, twilight, 0.1),
    26,
  );
  const front: [number, number, number][] = [
    [478, 108, 49],
    [514, 95, 34],
    [584, 95, 40],
    [1007, 103, 49],
    [1030, 104, 62],
    [1047, 104, 50],
    [1116, 96, 41],
    [1159, 99, 62],
    [1178, 108, 69],
  ];
  for (const [x, y, h] of front) pine(set, x, y, h, r);
  set.globalCompositeOperation = 'destination-in';
  const top = set.createLinearGradient(0, 73, 0, 246);
  top.addColorStop(0, '#000');
  top.addColorStop(1, '#0000');
  set.fillStyle = top;
  set.fillRect(0, 0, W, H);
  const side = set.createLinearGradient(339, 0, 1165, 0);
  side.addColorStop(0, '#0000');
  side.addColorStop(0.32, '#000');
  side.addColorStop(0.8, '#000');
  side.addColorStop(1, '#000a');
  set.fillStyle = side;
  set.fillRect(0, 0, W, H);
  set.globalCompositeOperation = 'source-over';
  drawSoft(c, set.canvas, 0.65);
  set.clearRect(0, 0, W, H);
  const forest = blend(t.low, t.glow, 0.45);
  light(set, 130, 535, 358, 146, forest, 0.42);
  ridge(
    [
      [0, 470],
      [77, 506],
      [135, 535],
      [191, 503],
      [290, 480],
      [600, 550],
    ],
    23,
    1,
    blend(dark, forest, 0.33),
    15,
    600,
  );
  light(set, 162, 537, 316, 52, forest, 0.42, 0.48);
  ridge(
    [
      [0, 522],
      [64, 529],
      [124, 566],
      [184, 562],
      [259, 532],
      [455, 500],
      [600, 550],
    ],
    25,
    4,
    blend(dark, forest, 0.21),
    28,
    600,
  );
  light(set, 143, 581, 306, 65, forest, 0.36, 0.53);
  ridge(
    [
      [0, 565],
      [102, 600],
      [176, 590],
      [305, 534],
      [600, 580],
    ],
    22,
    78,
    blend(dark, forest, 0.13),
    50,
    600,
  );
  light(set, 151, 616, 252, 62, forest, 0.28);
  ridge(
    [
      [0, 600],
      [54, 622],
      [150, 651],
      [210, 620],
      [373, 587],
      [600, 691],
    ],
    28,
    115,
    dark,
    70,
    600,
  );
  const near: [number, number, number][] = [
    [-5, 635, 195],
    [13, 626, 156],
    [47, 645, 129],
    [66, 639, 93],
    [180, 649, 90],
    [207, 634, 147],
    [229, 645, 117],
    [254, 630, 178],
  ];
  for (const [x, y, h] of near) pine(set, x, y, h, r);
  set.globalCompositeOperation = 'destination-in';
  const fade = set.createLinearGradient(210, 0, 494, 0);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, '#0000');
  set.fillStyle = fade;
  set.fillRect(0, 0, W, H);
  drawSoft(c, set.canvas, 0.85);
}

export function buildBackdrop(season: Season, rich: boolean, scenery: boolean, scale: number): HTMLCanvasElement {
  const c = surface(W, H, scale);
  const t = palettes[season];
  light(c, 968, -14, 830, 432, t.sky, rich ? 0.41 : 0.32, 0.41);
  light(c, 64, 650, 639, 391, t.low, rich ? 0.32 : 0.29, 0.39);
  light(c, 875, 48, 408, 171, t.glow, rich ? 0.18 : 0.106);
  mist(c, t.glow, t.low, rich);
  if (rich && scenery) woods(c, season);
  const rand = rng(812);
  const w = c.canvas.width;
  const h = c.canvas.height;
  const grain = c.getImageData(0, 0, w, h);
  const d = grain.data;
  for (let n = 3; n < d.length; n += 4) {
    const v = (rand() + rand() - 1) * 1.6;
    if (d[n]) d[n] = clamp(d[n] + v, 1, 255);
  }
  c.putImageData(grain, 0, 0);
  return c.canvas;
}

export function buildFrost(rich: boolean, scale: number): HTMLCanvasElement {
  const c = surface(W, H, scale);
  const r = rng(23601);
  const ice = '#D6F4FF';
  const strength = rich ? 0.9 : 0.78;
  for (let i = 0; i < 4; i++) {
    const length = i % 2 ? H : W;
    c.save();
    c.translate(i === 1 || i === 2 ? W : 0, i > 1 ? H : 0);
    c.rotate((i * PI) / 2);
    const g = c.createLinearGradient(0, 0, 0, 28);
    g.addColorStop(0, ink(ice, 0.105 * strength));
    g.addColorStop(0.32, ink(ice, 0.032 * strength));
    g.addColorStop(1, ink(ice, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, length, 28);
    light(c, 0, 0, 167, 84, ice, 0.13 * strength, 0.23);
    light(c, length, 0, 104, 50, ice, 0.078 * strength);
    for (let j = 0; j < length * 1.75; j++) {
      const x = r() * length;
      const f = 1 - Math.min(1, Math.min(x, length - x) / 147);
      const y = r() ** 3 * (8 + f * 49);
      c.fillStyle = ink(ice, r() * 0.18 * strength);
      c.fillRect(x, y, 0.4 + r() * 1.45, 0.4 + r() * 1.25);
    }
    const twig = (x: number, y: number, angle: number, len: number, depth: number) => {
      const u = Math.cos(angle) * len;
      const v = Math.sin(angle) * len;
      c.moveTo(x, y);
      c.lineTo(x + u, y + v);
      if (!depth) return;
      for (let k = 1; k < 5; k++) {
        for (const d of [-1, 1]) {
          twig(
            x + u * k * 0.2,
            y + v * k * 0.2,
            angle + d * (0.7 + r() * 0.36),
            len * (0.46 - 0.06 * k) * (0.75 + r() * 0.4),
            depth - 1,
          );
        }
      }
    };
    c.lineWidth = 0.68;
    c.lineCap = 'round';
    for (let j = 0; j < 44; j++) {
      const edge = r() ** 1.8;
      const x = r() < 0.5 ? (edge * length) / 2 : (1 - edge * 0.5) * length;
      const len = (3 + 37 * Math.exp(-edge * 8)) * (0.35 + r() * 0.93);
      c.beginPath();
      twig(x, -1, 0.44 + r() * 2.2, len, 2);
      c.strokeStyle = ink(ice, (0.036 + r() * 0.15) * strength);
      c.stroke();
    }
    c.restore();
  }
  return c.canvas;
}

const spriteCache = new Map<Season, HTMLCanvasElement[]>();

function sprite(season: Season, v: number): HTMLCanvasElement {
  const c = surface(112, 112);
  const t = palettes[season];
  const alt = v % 3;
  const soft = v > 2;
  c.translate(56, 56);
  let blur = soft ? 2 : 0.9;
  if (season === 'winter') {
    light(c, 0, 0, 50, 50, t.glow, 0.38, 0.28);
    light(c, 0, 0, 29, 29, '#FCFFFF', 0.94, 0.76);
    light(c, 0, 0, 16, 16, '#FFFFFF', 0.97, 0.78);
    if (alt === 0) {
      c.strokeStyle = '#edfcffc7';
      c.lineWidth = 3.4;
      for (let j = 0; j < 6; j++) {
        c.rotate(PI / 3);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, 35);
        c.moveTo(-8, 24);
        c.lineTo(0, 18);
        c.lineTo(8, 24);
        c.stroke();
      }
    }
    blur = soft ? 8 : 2.6;
  } else if (season === 'summer') {
    const hue = ['#FFF599', '#D3FF77', t.glow][alt];
    light(c, 0, 0, 55, 55, hue, 0.23, 0.22);
    light(c, 0, 0, 28, 28, hue, 0.36, 0.19);
    light(c, 0, 0, 13, 13, hue, 0.87, 0.23);
    light(c, 0, 0, 6.6, 6.6, '#FFFFDD', 1, 0.84);
    light(c, 0, 0, 3.8, 3.8, '#FFFFFF', 1);
    blur = soft ? 4 : 0.7;
  } else if (season === 'spring') {
    const petal = new Path2D('M-34 11 Q-19 -16 8 -24 C27 -29 34 -20 27 -9 C43 -14 42 -1 30 9 C11 26 -20 13 -34 11Z');
    const g = c.createLinearGradient(-24, 17, 20, -21);
    const colors = [
      ['#E5769D', '#FFC3D6', '#FFF2EF'],
      ['#E0A1B2', '#FFDFE2', '#FFFCED'],
      ['#CC557C', '#FCAAC7', '#FFDBDC'],
    ][alt];
    g.addColorStop(0, colors[0]);
    g.addColorStop(0.55, colors[1]);
    g.addColorStop(1, colors[2]);
    c.fillStyle = g;
    c.fill(petal);
    c.fillStyle = '#fffaee70';
    c.fill(new Path2D('M-34 11Q-9 13 27 -9Q8 10 -34 11Z'));
    c.strokeStyle = '#fff7ee70';
    c.lineWidth = 1.6;
    c.stroke(petal);
    blur = soft ? 5 : 1.75;
  } else {
    const leaf = new Path2D(
      'M1 22 Q-6 21 -20 25 L-17 18 L-39 3 L-31 1 L-34 -12 L-23 -9 L-21 -15 L-11 -5 L-15 -28 L-6 -23 L1 -40 L8 -23 L16 -28 L12 -5 L23 -16 L23 -9 L35 -13 L32 1 L39 3 L17 18 L20 25 Q8 21 1 22Z',
    );
    const g = c.createLinearGradient(-25, -21, 25, 18);
    const colors = [
      ['#FFDC84', '#F6A141', '#CF5624'],
      ['#FFB56F', '#EB703F', '#AD3E26'],
      ['#FFEB9E', '#F3BB63', '#DD7326'],
    ][alt];
    g.addColorStop(0, colors[0]);
    g.addColorStop(0.55, colors[1]);
    g.addColorStop(1, colors[2]);
    c.fillStyle = g;
    c.fill(leaf);
    c.fillStyle = '#5e220d33';
    c.fill(new Path2D('M1 -40L8 -23L16 -28L12 -5L23 -16L23 -9L35 -13L32 1L39 3L17 18L20 25Q8 21 1 22Z'));
    c.lineWidth = 1.5;
    c.strokeStyle = '#ffdaa485';
    c.stroke(new Path2D('M1 -34Q0 22 -5 39M-26 -5L1 15L25 -5'));
    blur = soft ? 4.7 : 1.4;
  }
  return softened(c.canvas, blur);
}

function spriteSet(season: Season): HTMLCanvasElement[] {
  let set = spriteCache.get(season);
  if (!set) {
    set = Array.from({ length: 6 }, (_, i) => sprite(season, i));
    spriteCache.set(season, set);
  }
  return set;
}

export function dropSprites() {
  spriteCache.clear();
}

function clearance(zones: Zone[], x: number, y: number, pad: number, bareOnly: boolean): number {
  let nearest = 1;
  for (const z of zones) {
    if (bareOnly && !z.bare) continue;
    const dist = (Math.max(z.l - x, x - z.r, z.t - y, y - z.b) - pad) / (z.bare ? 6 : 18);
    if (dist <= 0) return 0;
    if (dist < nearest) nearest = dist;
  }
  return smooth(nearest);
}

interface Mote {
  x: number;
  y: number;
  size: number;
  near: boolean;
  shape: HTMLCanvasElement;
  phase: number;
  turn: number;
  speed: number;
  wind: number;
  period: number;
  alpha: number;
}

const seeds: Record<Season, number> = { winter: 1448, spring: 874, summer: 227, autumn: 173 };

export function createPainter(season: Season, rich: boolean, w: number, h: number): Painter {
  const r = rng(seeds[season]);
  const shapes = spriteSet(season);
  const summer = season === 'summer';
  const winter = season === 'winter';
  const autumn = season === 'autumn';
  const count = (area: number) => Math.round((rich ? 64 : 58) * clamp(area / (W * H), 0.75, 1.7));
  const motes: Mote[] = [];
  for (let i = 0; i < count(Infinity); i++) {
    const near = i % 4 === 0 || i % 11 === 5 || (rich && i % 7 === 1);
    const soft = i % 13 === 0 || i % 17 === 2 || (winter && i % 9 === 5);
    const span = summer ? 26 : winter ? 8 : autumn ? 17 : 15;
    const size =
      span * (0.54 + r() * 0.6) * (near ? 1.31 : 1) * (soft ? (winter ? 1.86 : 1.55) : 1) * (rich ? 1.14 : 1);
    let x = 0;
    let y = 0;
    let best = -1;
    for (let n = 0; n < 10; n++) {
      const u = r() * w;
      const v = r() * h;
      const separation = motes.reduce((d, p) => Math.min(d, (u - p.x) ** 2 + (v - p.y) ** 2), 15000);
      const score = Math.min(1, separation / 8100) * 0.62 + Math.sin(n * 77 + i) * 0.18;
      if (score > best) {
        x = u;
        y = v;
        best = score;
      }
    }
    motes.push({
      x,
      y,
      size,
      near,
      shape: shapes[(i % 3) + (soft ? 3 : 0)],
      phase: r() * TAU,
      turn: r() * TAU,
      speed: 0.7 + r() * 0.67,
      wind: 7 + r() * 19,
      period: 0.24 + r() * 0.35,
      alpha: (0.46 + 0.47 * r()) * (near ? 0.79 : 1) * (soft ? 0.77 : 1) * (rich ? 1 : 0.91),
    });
  }
  const driftX = (p: Mote, u: number) =>
    (Math.sin(p.phase + p.period * u) - Math.sin(p.phase)) * p.wind +
    u * (summer ? 1.3 : winter ? 2.7 : autumn ? 7.2 : 5.6);
  const driftY = (p: Mote, u: number) => {
    const dy = (Math.cos((p.phase + p.period * u) * 0.8) - Math.cos(p.phase * 0.8)) * p.wind;
    return summer ? dy - 3.4 * u : dy * 0.22 + u * (winter ? 13 : autumn ? 11 : 9);
  };
  const wrap = (n: number, span: number) => (((n + 32) % (span + 64)) + span + 64) % (span + 64);
  const spread = (time: number, vw: number, vh: number) => {
    for (const p of motes) {
      const u = time * p.speed;
      const dx = driftX(p, u);
      const dy = driftY(p, u);
      p.x = (wrap(p.x + dx, w) / (w + 64)) * (vw + 64) - 32 - dx;
      p.y = (wrap(p.y + dy, h) / (h + 64)) * (vh + 64) - 32 - dy;
    }
    w = vw;
    h = vh;
  };
  return {
    paint(back, front, time, o) {
      const { w: vw, h: vh, k, zones } = o;
      if (vw !== w || vh !== h) spread(time, vw, vh);
      const shown = count(vw * vh);
      for (let i = 0; i < shown; i++) {
        const p = motes[i];
        const c = p.near ? front : back;
        const u = time * p.speed;
        const phase = p.phase + p.period * u;
        const x = wrap(p.x + driftX(p, u), vw) - 32;
        const y = wrap(p.y + driftY(p, u), vh) - 32;
        const away = clearance(zones, x, y, p.size * (summer ? 0.15 : 0.37), !p.near);
        const free = p.near ? away : 0.25 + 0.75 * away;
        const pulse = summer ? 0.73 + 0.25 * Math.sin(phase * 2.7) : 0.92 + 0.08 * Math.sin(phase);
        const a = p.alpha * pulse * free * (o.faint ? 0.41 : 1) * o.alpha;
        if (a < 0.009) continue;
        const angle = summer ? 0 : p.turn + Math.sin(phase) * 0.72 + u * (winter ? 0.09 : 0.18);
        const sx = p.size * (summer || winter ? 1 : 0.44 + 0.56 * Math.abs(Math.cos(phase * 0.93)));
        const sy = p.size;
        c.setTransform(
          Math.cos(angle) * sx * k,
          Math.sin(angle) * sx * k,
          -Math.sin(angle) * sy * k,
          Math.cos(angle) * sy * k,
          x * k,
          y * k,
        );
        c.globalAlpha = a;
        c.drawImage(p.shape, -0.5, -0.5, 1, 1);
      }
      back.setTransform(1, 0, 0, 1, 0, 0);
      front.setTransform(1, 0, 0, 1, 0, 0);
      back.globalAlpha = 1;
      front.globalAlpha = 1;
    },
  };
}
