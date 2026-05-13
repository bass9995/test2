import { describe, it, expect } from "vitest";
import { HighScoreStore, SettingsStore } from "../src/persistence/storage.js";
import type { StorageLike } from "../src/persistence/storage.js";

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(k: string) {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

describe("HighScoreStore", () => {
  it("add(100) then add(200) returns entries sorted descending", () => {
    const mem = new MemoryStorage();
    const store = new HighScoreStore(mem);
    store.add(100);
    const result = store.add(200);
    expect(result[0]!.score).toBe(200);
    expect(result[1]!.score).toBe(100);
  });

  it("adding 12 scores returns at most 10 sorted descending", () => {
    const mem = new MemoryStorage();
    const store = new HighScoreStore(mem);
    for (let i = 1; i <= 12; i++) store.add(i * 10);
    const result = store.load();
    expect(result.length).toBe(10);
    // should be sorted desc: 120, 110, 100, ... 30
    expect(result[0]!.score).toBe(120);
    expect(result[9]!.score).toBe(30);
  });

  it("returns [] when storage contains corrupted JSON", () => {
    const mem = new MemoryStorage();
    mem.setItem(HighScoreStore.KEY, "not-json");
    const store = new HighScoreStore(mem);
    expect(store.load()).toEqual([]);
  });

  it("uses namespaced key starting with 'yakgwa-tetris:'", () => {
    expect(HighScoreStore.KEY.startsWith("yakgwa-tetris:")).toBe(true);
  });

  it("add with custom now() records the correct date", () => {
    const mem = new MemoryStorage();
    const store = new HighScoreStore(mem);
    const result = store.add(50, () => new Date("2026-01-01T00:00:00Z"));
    expect(result[0]!.date).toBe("2026-01-01T00:00:00.000Z");
  });
});

describe("SettingsStore", () => {
  it("save then load on a new instance returns saved values", () => {
    const mem = new MemoryStorage();
    const store1 = new SettingsStore(mem);
    store1.save({ bgmVolume: 0.3, sfxVolume: 0.4 });
    const store2 = new SettingsStore(mem);
    const result = store2.load();
    expect(result.bgmVolume).toBe(0.3);
    expect(result.sfxVolume).toBe(0.4);
  });

  it("returns defaults on corrupted JSON (bgmVolume=0.6, sfxVolume=0.8)", () => {
    const mem = new MemoryStorage();
    mem.setItem(SettingsStore.KEY, "{{bad json}}");
    const store = new SettingsStore(mem);
    const result = store.load();
    expect(result.bgmVolume).toBe(0.6);
    expect(result.sfxVolume).toBe(0.8);
  });

  it("uses namespaced key starting with 'yakgwa-tetris:'", () => {
    expect(SettingsStore.KEY.startsWith("yakgwa-tetris:")).toBe(true);
  });
});
