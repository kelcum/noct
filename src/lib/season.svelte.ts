import { holidayForDate, holidays, type Holiday } from './holiday';
import { parseDay, seasonForDate, type Season } from './season';
import { app } from './store.svelte';
import type { SceneryStyle, SeasonMode } from './types';

const MODES: SeasonMode[] = ['auto', 'winter', 'spring', 'summer', 'autumn', 'off'];

function query(name: string): string | null {
  if (!import.meta.env.DEV) return null;
  return new URLSearchParams(location.search).get(name);
}

function forcedMode(): SeasonMode | null {
  const v = query('season') as SeasonMode | null;
  return v && MODES.includes(v) ? v : null;
}

function forcedStyle(): SceneryStyle | null {
  const v = query('style');
  return v === 'glass' || v === 'woodland' ? v : null;
}

function forcedHoliday(): Holiday | null {
  const v = query('holiday') as Holiday | null;
  return v && holidays.includes(v) ? v : null;
}

class SeasonState {
  today = $state<Date>(parseDay(query('date')) ?? new Date());
  pinned = query('date') !== null;
  dark = $state(true);
  motion = $state('full');
  customBg = $state(false);
  hidden = $state(false);
  focused = $state(true);
  idle = $derived(this.hidden || (app.robloxRunning && !this.focused));

  mode = $derived<SeasonMode>(forcedMode() ?? app.settings?.appearance.season ?? 'auto');
  style = $derived<SceneryStyle>(forcedStyle() ?? app.settings?.appearance.scenery ?? 'glass');
  active = $derived<Season | null>(
    !this.dark || this.mode === 'off' ? null : this.mode === 'auto' ? seasonForDate(this.today) : this.mode,
  );

  holiday = $derived<Holiday | null>(
    this.active && (app.settings?.appearance.holidays ?? true) ? (forcedHoliday() ?? holidayForDate(this.today)) : null,
  );

  watch() {
    const root = document.documentElement;
    const read = () => {
      this.dark = root.dataset.theme !== 'light';
      this.motion = root.dataset.motion ?? 'full';
      this.customBg = root.dataset.customBg === 'on';
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-motion', 'data-custom-bg'] });
    const visibility = () => (this.hidden = document.hidden);
    visibility();
    document.addEventListener('visibilitychange', visibility);
    const focus = () => (this.focused = true);
    const blur = () => (this.focused = false);
    this.focused = document.hasFocus();
    window.addEventListener('focus', focus);
    window.addEventListener('blur', blur);
    const timer = this.pinned
      ? 0
      : window.setInterval(() => {
          const now = new Date();
          if (now.getDate() !== this.today.getDate() || now.getMonth() !== this.today.getMonth()) this.today = now;
        }, 60_000);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('focus', focus);
      window.removeEventListener('blur', blur);
      if (timer) clearInterval(timer);
    };
  }
}

export const seasons = new SeasonState();
