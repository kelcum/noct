import dusk from '../assets/scenes/dusk.webp';
import frost from '../assets/scenes/frost.webp';
import lake from '../assets/scenes/lake.webp';
import valley from '../assets/scenes/valley.webp';
import type { Season } from './season';

export const scenes = { lake, dusk, frost, valley };

const bySeason: Record<Season, string> = { winter: frost, spring: valley, summer: valley, autumn: dusk };

export const sceneFor = (season: Season | null): string => (season ? bySeason[season] : lake);

const order = [lake, dusk, frost, valley];

export const sceneForGame = (id: number): string => order[Math.abs(Math.trunc(id)) % order.length];
