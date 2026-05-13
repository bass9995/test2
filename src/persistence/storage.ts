export interface HighScoreEntry {
  score: number;
  /** ISO 8601 timestamp. */
  date: string;
}

export interface Settings {
  bgmVolume: number; // [0, 1], defaults to 0.6
  sfxVolume: number; // [0, 1], defaults to 0.8
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const NO_OP_STORAGE: StorageLike = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

function defaultStorage(): StorageLike {
  try {
    if (typeof globalThis !== "undefined" && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // localStorage access can throw in some environments
  }
  return NO_OP_STORAGE;
}

const DEFAULT_SETTINGS: Settings = {
  bgmVolume: 0.6,
  sfxVolume: 0.8,
};

const MAX_HIGH_SCORES = 10;

export class HighScoreStore {
  static readonly KEY = "yakgwa-tetris:highscores";
  private readonly storage: StorageLike;

  constructor(storage?: StorageLike) {
    this.storage = storage ?? defaultStorage();
  }

  load(): HighScoreEntry[] {
    const raw = this.storage.getItem(HighScoreStore.KEY);
    if (raw === null) return [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed as HighScoreEntry[];
    } catch {
      return [];
    }
  }

  save(entries: HighScoreEntry[]): void {
    const top = entries
      .slice()
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_HIGH_SCORES);
    this.storage.setItem(HighScoreStore.KEY, JSON.stringify(top));
  }

  add(score: number, now: () => Date = () => new Date()): HighScoreEntry[] {
    const existing = this.load();
    const entry: HighScoreEntry = { score, date: now().toISOString() };
    const updated = [...existing, entry];
    this.save(updated);
    return this.load();
  }

  clear(): void {
    this.storage.removeItem(HighScoreStore.KEY);
  }
}

export class SettingsStore {
  static readonly KEY = "yakgwa-tetris:settings";
  private readonly storage: StorageLike;

  constructor(storage?: StorageLike) {
    this.storage = storage ?? defaultStorage();
  }

  load(): Settings {
    const raw = this.storage.getItem(SettingsStore.KEY);
    if (raw === null) return { ...DEFAULT_SETTINGS };
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "bgmVolume" in parsed &&
        "sfxVolume" in parsed
      ) {
        return parsed as Settings;
      }
      return { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  save(settings: Settings): void {
    this.storage.setItem(SettingsStore.KEY, JSON.stringify(settings));
  }
}
