export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

export interface SeasonPalette {
  accent: string;
  sky: string;
  low: string;
  glow: string;
}

export const palettes: Record<Season, SeasonPalette> = {
  winter: { accent: '#ACDBF8', sky: '#699DDA', low: '#61C4BB', glow: '#C3EAFF' },
  spring: { accent: '#F6BFD1', sky: '#DB82A3', low: '#67CD9F', glow: '#FFD6E5' },
  summer: { accent: '#D4EFA0', sky: '#81BB79', low: '#48D7A7', glow: '#FFE576' },
  autumn: { accent: '#F5B882', sky: '#DE7946', low: '#CA5C52', glow: '#FFBB69' },
};

export function seasonForDate(date: Date): Season {
  const m = date.getMonth();
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'autumn';
}

export function parseDay(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}
