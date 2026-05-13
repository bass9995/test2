import { describe, it, expect, vi } from "vitest";
import { AudioManager } from "../src/audio/audio.js";
import type { AudioElementLike, SoundChannel } from "../src/audio/audio.js";

function makeStub(): AudioElementLike & { play: ReturnType<typeof vi.fn> } {
  return {
    play: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
    currentTime: 0,
    volume: 1,
    loop: false,
  };
}

describe("AudioManager", () => {
  it("constructs without throwing in silent mode", () => {
    expect(() => new AudioManager()).not.toThrow();
  });

  it("play on silent manager does not throw", () => {
    const mgr = new AudioManager();
    expect(() => mgr.play("anything")).not.toThrow();
  });

  it("play(id) calls .play() on the correct stub element", () => {
    const stub = makeStub();
    const mgr = new AudioManager({
      elements: { beep: stub },
      channelOf: () => "sfx",
    });
    mgr.play("beep");
    expect(stub.play).toHaveBeenCalledTimes(1);
  });

  it("setVolume affects element volume on next play()", () => {
    const stub = makeStub();
    const mgr = new AudioManager({
      elements: { beep: stub },
      channelOf: (): SoundChannel => "sfx",
    });
    mgr.setVolume("sfx", 0.5);
    mgr.play("beep");
    expect(stub.volume).toBe(0.5);
  });

  it("mute then unmute restores previous volume via getVolume", () => {
    const mgr = new AudioManager();
    mgr.setVolume("bgm", 0.7);
    mgr.setVolume("sfx", 0.9);
    mgr.mute();
    expect(mgr.getVolume("bgm")).toBe(0);
    expect(mgr.getVolume("sfx")).toBe(0);
    mgr.unmute();
    expect(mgr.getVolume("bgm")).toBe(0.7);
    expect(mgr.getVolume("sfx")).toBe(0.9);
  });

  it("mute while already muted does not double-save zeros", () => {
    const mgr = new AudioManager();
    mgr.setVolume("bgm", 0.6);
    mgr.mute();
    mgr.mute(); // second mute should not overwrite the saved non-zero volumes
    mgr.unmute();
    // After a single unmute the restored value must be 0.6, not 0
    expect(mgr.getVolume("bgm")).toBe(0.6);
  });
});
