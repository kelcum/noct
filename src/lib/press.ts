let down = false;

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => (down = true), true);
  window.addEventListener('pointerup', () => (down = false), true);
  window.addEventListener('pointercancel', () => (down = false), true);
}

export function afterPress(run: () => void) {
  if (!down) return run();
  const stop = new AbortController();
  const go = () => {
    if (stop.signal.aborted) return;
    stop.abort();
    run();
  };
  const soon = () => setTimeout(go);
  const listen = { capture: true, signal: stop.signal };
  window.addEventListener('click', go, listen);
  window.addEventListener('pointerup', soon, listen);
  window.addEventListener('pointercancel', soon, listen);
  setTimeout(go, 1000);
}
