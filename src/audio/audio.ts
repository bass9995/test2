export type SoundChannel = "bgm" | "sfx";
export type SoundId = string;

export interface AudioElementLike {
  play(): Promise<void> | void;
  pause(): void;
  currentTime: number;
  volume: number;
  loop: boolean;
}

export interface AudioManagerOptions {
  /**
   * Map of sound id -> Audio element. If omitted, AudioManager runs in silent mode
   * (every play() is a no-op). This is the dev-fallback path used when the project
   * has no licensed audio assets yet.
   */
  elements?: Record<SoundId, AudioElementLike>;
  /** If true, channel is "bgm" (looped); if false, "sfx" (one-shot). Defaults to "sfx". */
  channelOf?: (id: SoundId) => SoundChannel;
}

export class AudioManager {
  private readonly elements: Record<SoundId, AudioElementLike>;
  private readonly channelOf: (id: SoundId) => SoundChannel;
  private volumes: Record<SoundChannel, number> = { bgm: 1, sfx: 1 };
  private savedVolumes: Record<SoundChannel, number> | null = null;

  constructor(opts?: AudioManagerOptions) {
    this.elements = opts?.elements ?? {};
    this.channelOf = opts?.channelOf ?? (() => "sfx");
  }

  play(id: SoundId): void {
    const el = this.elements[id];
    if (!el) return;
    const channel = this.channelOf(id);
    el.volume = this.volumes[channel];
    el.currentTime = 0;
    const result = el.play();
    if (result instanceof Promise) {
      result.catch(() => {});
    }
  }

  stop(id: SoundId): void {
    const el = this.elements[id];
    if (!el) return;
    el.pause();
    el.currentTime = 0;
  }

  setVolume(channel: SoundChannel, value: number): void {
    const clamped = Math.min(1, Math.max(0, value));
    this.volumes[channel] = clamped;
    for (const [id, el] of Object.entries(this.elements)) {
      if (this.channelOf(id) === channel) {
        el.volume = clamped;
      }
    }
  }

  mute(): void {
    // Only save if not already muted (idempotent: don't double-save zeros)
    if (this.savedVolumes === null) {
      this.savedVolumes = { ...this.volumes };
    }
    this.volumes = { bgm: 0, sfx: 0 };
    for (const [id, el] of Object.entries(this.elements)) {
      const channel = this.channelOf(id);
      el.volume = this.volumes[channel];
    }
  }

  unmute(): void {
    if (this.savedVolumes === null) return;
    this.volumes = { ...this.savedVolumes };
    this.savedVolumes = null;
    for (const [id, el] of Object.entries(this.elements)) {
      const channel = this.channelOf(id);
      el.volume = this.volumes[channel];
    }
  }

  getVolume(channel: SoundChannel): number {
    return this.volumes[channel];
  }
}
