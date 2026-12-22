import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const assets = join(root, 'website/noct/assets');

const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const n1 = (n) => Math.round(n * 10) / 10;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

function terrain(seed, w, base, amp, step = 40) {
  const r = random(seed);
  const a = r() * 6;
  const b = r() * 6;
  const at = (x) =>
    base -
    amp * (0.5 * Math.sin((x / w) * 5.2 + a) + 0.32 * Math.sin((x / w) * 11 + b) + 0.12 * Math.sin((x / w) * 29 + a));
  let d = '';
  for (let x = -step; x <= w + step; x += step) d += `${d ? 'L' : 'M'}${x} ${n1(at(x))}`;
  return { at, d };
}

function fir(x, y, h, r) {
  const tiers = 5 + Math.floor(r() * 2);
  const half = h * (0.19 + r() * 0.05);
  let left = '';
  let right = '';
  for (let i = 0; i < tiers; i++) {
    const t = (i + 1) / tiers;
    const yy = y - h + h * 0.94 * t;
    const outer = half * (0.24 + 0.76 * t) * (0.9 + r() * 0.2);
    const inner = outer * 0.52;
    left += `L${n1(x - outer)} ${n1(yy + h * 0.012)}L${n1(x - inner)} ${n1(yy - h * 0.022)}`;
    right = `L${n1(x + inner)} ${n1(yy - h * 0.022)}L${n1(x + outer)} ${n1(yy + h * 0.012)}` + right;
  }
  return `M${n1(x)} ${n1(y - h)}${left}L${n1(x - h * 0.02)} ${n1(y + h * 0.05)}L${n1(x + h * 0.02)} ${n1(y + h * 0.05)}${right}Z`;
}

function forest({ seed, h = 900, base, amp, n, min, max, gap = null, fill }) {
  const w = 1600;
  const r = random(seed);
  const t = terrain(seed + 7, w, base, amp);
  let d = `${t.d}L${w + 40} ${h + 4}L-40 ${h + 4}Z`;
  for (let i = 0; i < n; i++) {
    const x = (i + r() * 0.9) * (w / n);
    if (gap && x > gap[0] && x < gap[1]) continue;
    const big = r();
    d += fir(x, t.at(x) + 6, min + (max - min) * big * big, r);
  }
  return `<path d="${d}" fill="var(--${fill})"/>`;
}

function peak(x, y, w, h) {
  const base = `${n1(x - w * 0.5)} ${n1(y)}`;
  const q = (dx, dy) => `${n1(x + dx * w)} ${n1(y - h + dy * h)}`;
  const ridge = `M${q(0, 0)}L${q(-0.12, 0.2)}L${q(-0.2, 0.26)}L${q(-0.34, 0.6)}L${base}`;
  return (
    `<path d="${ridge}L${n1(x + w * 0.5)} ${n1(y)}L${q(0.36, 0.66)}L${q(0.24, 0.42)}L${q(0.17, 0.36)}Z" fill="var(--shade)"/>` +
    `<path d="${ridge}L${q(-0.2, 1)}L${q(-0.12, 0.66)}L${q(-0.04, 0.5)}L${q(-0.07, 0.3)}Z" fill="var(--lit)"/>` +
    `<path d="M${q(0, 0)}L${q(-0.07, 0.3)}L${q(-0.01, 0.22)}L${q(0.05, 0.4)}L${q(0.08, 0.27)}L${q(0.17, 0.36)}Z" fill="var(--snow)"/>`
  );
}

function stars(seed, w, h, n) {
  const r = random(seed);
  return (
    repeat(
      n,
      () =>
        `<circle cx="${n1(r() * w)}" cy="${n1(r() * r() * h * 1.15)}" r="${n1(0.5 + r() * 1.2)}" fill="var(--star)" opacity="${n1(0.3 + r() * 0.7)}"/>`,
    ) +
    repeat(9, () => {
      const x = r() * w;
      const y = 80 + r() * h * 0.7;
      const s = 0.5 + r() * 1.1;
      const arm = (dx, dy) => `${n1(x + dx * s)} ${n1(y + dy * s)}`;
      return `<path d="M${arm(0, -13)}Q${arm(1, -1)} ${arm(9, 0)}Q${arm(1, 1)} ${arm(0, 13)}Q${arm(-1, 1)} ${arm(-9, 0)}Q${arm(-1, -1)} ${arm(0, -13)}Z" fill="var(--glow)"/>`;
    })
  );
}

function streaks(seed, y0, y1, n) {
  const w = 1600;
  const r = random(seed);
  return repeat(n, () => {
    const x = r() * w * 1.1 - w * 0.05;
    const y = y0 + r() * (y1 - y0);
    const l = 130 + r() * 330;
    const k = 5 + r() * 9;
    const p = (dx, dy) => `${n1(x + dx * l)} ${n1(y - dx * l * 0.09 + dy * k)}`;
    return `<path d="M${p(-0.5, 0.4)}L${p(-0.22, -0.5)}L${p(-0.05, -0.35)}L${p(0.06, -1.1)}L${p(0.5, -0.2)}L${p(0.2, 0.4)}L${p(0.1, 1.1)}L${p(-0.2, 0.5)}Z" fill="var(--cloud)" opacity="${n1(0.2 + r() * 0.45)}"/>`;
  });
}

const tower = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><g fill="var(--h4)"><path d="M-46 0L-26 -170H26L46 0H37L29 -62L-24 -8L-37 0ZM-19 -160L-25 -112L20 -118L15 -160ZM-26 -104L-30 -66L22 -108ZM28 -72L23 -104L-20 -66ZM-32 -56L-36 -22L24 -58Z" fill-rule="evenodd"/><path d="M-64 -172H64V-180H-64ZM-64 -206H64V-202H-64ZM-64 -206V-172H-60V-206ZM60 -206V-172H64V-206ZM-32 -206V-172H-29V-206ZM29 -206V-172H32V-206Z"/><path d="M-43 -236H43V-178H-43ZM-66 -234L-34 -262Q0 -270 34 -264L66 -234ZM-2 -264H2V-318H-2ZM-9 -296H9V-293H-9Z"/></g><path d="M-37 -228H-4V-196H-37ZM2 -228H37V-196H2Z" fill="var(--window)"/><circle cy="-320" r="4" fill="var(--glow)"/></g>`;

const birds = (list) =>
  list
    .map(
      ([x, y, s]) =>
        `<path transform="translate(${x} ${y}) scale(${s})" d="M-18 -5Q-8 -6 0 1Q6 -8 18 -10Q6 -4 1 6Q-8 -2 -18 -5Z" fill="var(--h3)"/>`,
    )
    .join('');

function water(seed, y0, y1, n, fill, cx = null) {
  const r = random(seed);
  return repeat(n, () => {
    const k = r();
    const y = y0 + k * (y1 - y0);
    const l = 14 + r() * 80;
    const x = cx === null ? r() * 1600 : cx + (r() - 0.5) * (40 + k * 190);
    return `<rect x="${n1(x - l / 2)}" y="${n1(y)}" width="${n1(l)}" height="${n1(1.4 + k * 2)}" rx="1" fill="var(--${fill})" opacity="${n1(0.2 + r() * 0.6)}"/>`;
  });
}

const moon =
  '<g transform="translate(150 8)"><circle cx="1105" cy="262" r="74" fill="var(--moon)"/><path d="M1080 226a13 13 0 1 0 1 0ZM1118 262a19 17 0 1 0 1 0ZM1092 290a9 9 0 1 0 1 0ZM1142 232a8 8 0 1 0 1 0Z" fill="var(--glow)" opacity=".55"/></g>';

const scenes = {
  sky:
    stars(11, 1600, 430, 150) +
    streaks(5, 250, 470, 17) +
    moon +
    birds([
      [1005, 380, 0.9],
      [1055, 410, 0.7],
      [972, 416, 0.55],
      [1090, 376, 0.45],
      [1030, 452, 0.6],
    ]),
  far:
    peak(1410, 690, 560, 300) +
    peak(90, 700, 520, 170) +
    peak(560, 700, 380, 120) +
    peak(930, 695, 420, 190) +
    peak(1190, 700, 330, 170),
  hills:
    forest({ seed: 21, base: 668, amp: 34, n: 110, min: 16, max: 44, fill: 'h1' }) +
    forest({ seed: 34, base: 722, amp: 34, n: 95, min: 22, max: 66, fill: 'h2' }),
  mid:
    tower(1290, 762, 1.06) +
    forest({ seed: 52, base: 770, amp: 30, n: 70, min: 36, max: 128, gap: [1205, 1375], fill: 'h3' }),
  near:
    forest({ seed: 77, base: 846, amp: 30, n: 40, min: 60, max: 210, gap: [330, 1330], fill: 'h4' }) +
    forest({ seed: 92, base: 884, amp: 12, n: 44, min: 40, max: 120, gap: [260, 1390], fill: 'near' }),
  woods:
    forest({ seed: 31, base: 330, amp: 40, n: 70, min: 60, max: 190, fill: 'w1' }) +
    forest({ seed: 63, base: 500, amp: 40, n: 46, min: 120, max: 330, fill: 'w2' }) +
    forest({ seed: 88, base: 700, amp: 40, n: 30, min: 200, max: 470, fill: 'w3' }) +
    forest({ seed: 108, base: 868, amp: 20, n: 15, min: 260, max: 560, fill: 'w4' }),
  shore:
    peak(300, 330, 460, 210) +
    peak(1240, 330, 520, 240) +
    peak(820, 330, 330, 130) +
    forest({ seed: 41, h: 360, base: 300, amp: 22, n: 120, min: 14, max: 48, fill: 'h2' }) +
    forest({ seed: 59, h: 372, base: 338, amp: 16, n: 80, min: 24, max: 84, fill: 'h3' }) +
    '<rect x="-10" y="366" width="1620" height="540" fill="var(--water)"/>' +
    water(9, 372, 890, 170, 'cloud') +
    water(17, 372, 800, 90, 'moon', 1105),
  banks: forest({ seed: 141, h: 400, base: 330, amp: 26, n: 34, min: 60, max: 230, gap: [330, 1250], fill: 'near' }),
  'dawn-sky':
    '<circle cx="800" cy="470" r="120" fill="var(--moon)"/>' +
    streaks(12, 120, 420, 20) +
    birds([
      [330, 330, 1],
      [385, 360, 0.7],
      [290, 372, 0.6],
      [1250, 330, 0.8],
      [1300, 356, 0.5],
    ]) +
    peak(260, 640, 640, 320) +
    peak(1380, 640, 700, 350) +
    peak(1010, 640, 380, 170) +
    peak(600, 640, 340, 150),
  'dawn-hills':
    forest({ seed: 23, base: 600, amp: 30, n: 120, min: 14, max: 42, fill: 'h1' }) +
    forest({ seed: 37, base: 668, amp: 34, n: 90, min: 22, max: 74, fill: 'h2' }) +
    forest({ seed: 51, base: 752, amp: 30, n: 60, min: 40, max: 130, fill: 'h3' }) +
    forest({ seed: 71, base: 836, amp: 24, n: 34, min: 70, max: 200, fill: 'h4' }),
};

export function writeScenery() {
  const groups = Object.entries(scenes).map(([id, art]) => `<g id="${id}">${art}</g>`);
  writeFileSync(
    join(assets, 'scenery.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">\n${groups.join('\n')}\n</svg>\n`,
  );
}

export function socialSvg(wordmark) {
  const css = readFileSync(join(assets, 'site.css'), 'utf8');
  const night = css.match(/:root \{([\s\S]*?)\n\}/)?.[1] ?? '';
  const colors = Object.fromEntries([...night.matchAll(/--([\w-]+): (#[0-9a-f]{3,8});/g)].map((m) => [m[1], m[2]]));
  const art = ['sky', 'far', 'hills', 'mid', 'near'].map((id) => scenes[id]).join('');
  const stop = (at, name) => `<stop offset="${at}" stop-color="${colors[name]}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640">
<defs>
<linearGradient id="dusk" x2="0" y2="1">${stop(0, 's1')}${stop(0.34, 's2')}${stop(0.6, 's3')}${stop(0.8, 's4')}</linearGradient>
<linearGradient id="ink"><stop offset="0" stop-color="${colors.s1}" stop-opacity=".78"/><stop offset=".72" stop-color="${colors.s1}" stop-opacity="0"/></linearGradient>
<radialGradient id="halo" cx="1004" cy="180" r="340" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${colors.moon}" stop-opacity=".42"/><stop offset=".62" stop-color="${colors.moon}" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1280" height="640" fill="url(#dusk)"/><rect width="1280" height="640" fill="url(#halo)"/>
<g transform="translate(0 -36) scale(.8)">${art.replace(/var\(--([\w-]+)\)/g, (_, name) => colors[name] ?? '#000')}</g>
<rect width="1280" height="640" fill="url(#ink)"/>
${wordmark}
<g font-family="Geist" font-weight="700" font-size="84" letter-spacing="-3.4" fill="#f0f8f2"><text x="76" y="272">Launch Roblox</text><text x="76" y="360">from somewhere nicer.</text></g>
<text x="80" y="424" font-family="Geist" font-weight="500" font-size="28" fill="#f0f8f2">Free for Windows and Mac · xan.gripe/noct</text>
</svg>`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  writeScenery();
  console.log('Wrote website/noct/assets/scenery.svg.');
}
