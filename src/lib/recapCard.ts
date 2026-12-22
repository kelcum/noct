import iconUrl from '../../assets/branding/icon.svg?url';
import { duration } from './format';
import { hoursLabel, type Recap } from './recap';

export const CARD_W = 1200;
export const CARD_H = 675;

const SANS = "'Geist', 'Segoe UI', system-ui, sans-serif";

function loadMark(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = iconUrl;
  });
}

function fit(c: CanvasRenderingContext2D, text: string, max: number): string {
  if (c.measureText(text).width <= max) return text;
  const chars = [...text];
  while (chars.length && c.measureText(`${chars.join('')}…`).width > max) chars.pop();
  return `${chars.join('').trimEnd()}…`;
}

function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

export async function drawCard(canvas: HTMLCanvasElement, r: Recap, accent: string) {
  await Promise.all([document.fonts.load(`700 40px 'Geist'`), document.fonts.load(`500 24px 'Geist'`)]).catch(() => []);
  const mark = await loadMark();
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  c.fillStyle = '#101512';
  c.fillRect(0, 0, CARD_W, CARD_H);
  for (const [x, y, size, alpha] of [
    [1010, -40, 640, 0.26],
    [60, 720, 520, 0.14],
  ]) {
    const g = c.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, accent);
    g.addColorStop(1, 'rgba(16, 21, 18, 0)');
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(0, 0, CARD_W, CARD_H);
  }
  c.globalAlpha = 1;
  c.textBaseline = 'alphabetic';

  c.font = `600 30px ${SANS}`;
  c.fillStyle = '#D8E5D9';
  c.fillText(r.title, 64, 92);

  const total = hoursLabel(r.totalMs);
  c.font = `700 190px ${SANS}`;
  c.fillStyle = accent;
  c.fillText(total.value, 56, 290);
  c.font = `600 34px ${SANS}`;
  c.fillStyle = '#D8E5D9';
  c.fillText(`${total.unit} played`, 64, 342);

  const facts = [
    [`${r.daysPlayed} of ${r.daysInRange}`, 'days played'],
    [`${r.bestStreak} day${r.bestStreak === 1 ? '' : 's'}`, 'best streak'],
    [String(r.gameCount), r.gameCount === 1 ? 'game' : 'games'],
  ];
  facts.forEach(([value, label], i) => {
    const x = 64 + i * 172;
    c.font = `650 28px ${SANS}`;
    c.fillStyle = '#D8E5D9';
    c.fillText(value, x, 420);
    c.font = `500 20px ${SANS}`;
    c.fillStyle = '#93A99A';
    c.fillText(label, x, 448);
  });

  const peak = Math.max(1, ...r.bars.map((b) => b.ms));
  const slot = 500 / r.bars.length;
  r.bars.forEach((b, i) => {
    const h = b.ms ? Math.max(5, (b.ms / peak) * 84) : 3;
    c.fillStyle = b.ms ? accent : '#3B5245';
    c.globalAlpha = b.ms ? (b.now ? 1 : 0.62) : 1;
    rounded(c, 64 + i * slot, 590 - h, Math.max(4, slot * 0.68), h, 4);
    c.fill();
  });
  c.globalAlpha = 1;

  const left = 660;
  const right = CARD_W - 64;
  c.font = `600 24px ${SANS}`;
  c.fillStyle = '#B6C8BA';
  c.fillText('Most played', left, 92);
  const top = Math.max(1, r.games[0]?.ms ?? 1);
  r.games.forEach((g, i) => {
    const y = 148 + i * 86;
    const time = duration(g.ms);
    c.font = `600 24px ${SANS}`;
    c.textAlign = 'right';
    c.fillStyle = '#B6C8BA';
    c.fillText(time, right, y);
    const room = right - left - c.measureText(time).width - 24;
    c.textAlign = 'left';
    c.font = `650 28px ${SANS}`;
    c.fillStyle = '#D8E5D9';
    c.fillText(fit(c, g.name ?? `Place ${g.placeId}`, room), left, y);
    c.fillStyle = '#26352D';
    rounded(c, left, y + 16, right - left, 10, 5);
    c.fill();
    c.fillStyle = accent;
    c.globalAlpha = i ? 0.7 : 1;
    rounded(c, left, y + 16, Math.max(10, ((right - left) * g.ms) / top), 10, 5);
    c.fill();
    c.globalAlpha = 1;
  });

  if (mark) c.drawImage(mark, right - 214, 580, 40, 40);
  c.font = `600 22px ${SANS}`;
  c.textAlign = 'right';
  c.fillStyle = '#D8E5D9';
  c.fillText('xan.gripe/noct', right, 608);
  c.textAlign = 'left';
}

export function cardBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/png'),
  );
}
