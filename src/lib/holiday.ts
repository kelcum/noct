export type Holiday = 'halloween' | 'christmas' | 'newyear';

export const holidays: Holiday[] = ['halloween', 'christmas', 'newyear'];

export function holidayForDate(date: Date): Holiday | null {
  const m = date.getMonth();
  const d = date.getDate();
  if (m === 9 && d >= 25) return 'halloween';
  if (m === 11 && d >= 18 && d <= 26) return 'christmas';
  if ((m === 11 && d === 31) || (m === 0 && d === 1)) return 'newyear';
  return null;
}
