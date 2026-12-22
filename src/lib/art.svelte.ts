import { api } from './api';

const RETRIES = 10;

class GameArt {
  urls = $state<Record<string, string>>({});
  #asked = new Set<number>();
  #tries = new Map<number, number>();

  want(ids: (number | null | undefined)[]) {
    const fresh = [...new Set(ids)].filter((id): id is number => !!id && !this.#asked.has(id));
    if (!fresh.length) return;
    for (const id of fresh) this.#asked.add(id);
    api
      .gamesArt(fresh)
      .then((found) => {
        this.urls = { ...this.urls, ...found };
        this.#retry(fresh.filter((id) => !found?.[id]));
      })
      .catch(() => this.#retry(fresh));
  }

  #retry(ids: number[]) {
    if (!ids.length) return;
    setTimeout(() => {
      for (const id of ids) {
        this.#asked.delete(id);
        this.#tries.set(id, (this.#tries.get(id) ?? 0) + 1);
      }
      this.want(ids.filter((id) => (this.#tries.get(id) ?? 0) <= RETRIES));
    }, 60_000);
  }

  of(id: number | null | undefined): string | null {
    return id ? (this.urls[id] ?? null) : null;
  }
}

export const art = new GameArt();
