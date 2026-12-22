export function ms(duration: number): number {
  const motion = document.documentElement.dataset.motion;
  if (motion === 'off') return 0;
  return motion === 'reduced' ? Math.min(duration, 90) : duration;
}
