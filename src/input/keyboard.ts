export type GameAction =
  | "moveLeft"
  | "moveRight"
  | "softDrop"
  | "hardDrop"
  | "rotateCW"
  | "rotateCCW"
  | "hold"
  | "pause";

export type ActionHandler = () => void;

export interface KeyBindings {
  moveLeft: string;
  moveRight: string;
  softDrop: string;
  hardDrop: string;
  rotateCW: string;
  rotateCCW: string;
  hold: string;
  pause: string;
}

export const DEFAULT_BINDINGS: KeyBindings = {
  moveLeft: "ArrowLeft",
  moveRight: "ArrowRight",
  softDrop: "ArrowDown",
  hardDrop: "Space",
  rotateCW: "ArrowUp",
  rotateCCW: "KeyZ",
  hold: "KeyC",
  pause: "Escape",
};

export interface DASConfig {
  /** Initial delay before auto-repeat starts (ms). Default 167. */
  delayMs: number;
  /** Repeat interval after the delay (ms). Default 33. */
  repeatMs: number;
}

export const DEFAULT_DAS: DASConfig = { delayMs: 167, repeatMs: 33 };

export interface KeyboardControllerOptions {
  bindings?: Partial<KeyBindings>;
  das?: Partial<DASConfig>;
  /** Time source in ms — for tests. Default: () => performance.now(). */
  now?: () => number;
}

const DAS_ACTIONS: ReadonlySet<GameAction> = new Set(["moveLeft", "moveRight"]);

export class KeyboardController {
  private readonly bindings: KeyBindings;
  private readonly das: DASConfig;
  private readonly nowFn: () => number;
  private readonly handlers: Map<GameAction, ActionHandler[]> = new Map();
  private readonly keyCodeToAction: Map<string, GameAction> = new Map();

  private heldAction: "moveLeft" | "moveRight" | null = null;
  private pressStart = 0;
  private lastRepeatAt = 0;

  private readonly onKeyDown: (e: Event) => void;
  private readonly onKeyUp: (e: Event) => void;

  constructor(target: EventTarget, opts?: KeyboardControllerOptions) {
    this.bindings = { ...DEFAULT_BINDINGS, ...opts?.bindings };
    this.das = { ...DEFAULT_DAS, ...opts?.das };
    this.nowFn = opts?.now ?? (() => performance.now());

    // Build reverse map: keyCode -> action
    for (const [action, code] of Object.entries(this.bindings) as [GameAction, string][]) {
      this.keyCodeToAction.set(code, action);
    }

    this.onKeyDown = (e: Event) => {
      const ke = e as KeyboardEvent;
      const action = this.keyCodeToAction.get(ke.code);
      if (action === undefined) return;

      ke.preventDefault();

      // Fire all registered handlers
      const list = this.handlers.get(action);
      if (list) {
        for (const h of list) h();
      }

      // Start DAS for left/right
      if (DAS_ACTIONS.has(action)) {
        const dasAction = action as "moveLeft" | "moveRight";
        this.heldAction = dasAction;
        this.pressStart = this.nowFn();
        this.lastRepeatAt = this.pressStart;
      }
    };

    this.onKeyUp = (e: Event) => {
      const ke = e as KeyboardEvent;
      const action = this.keyCodeToAction.get(ke.code);
      if (action !== undefined && action === this.heldAction) {
        this.heldAction = null;
      }
    };

    target.addEventListener("keydown", this.onKeyDown);
    target.addEventListener("keyup", this.onKeyUp);

    // Store target for destroy
    this._target = target;
  }

  private _target: EventTarget;

  on(action: GameAction, handler: ActionHandler): void {
    let list = this.handlers.get(action);
    if (!list) {
      list = [];
      this.handlers.set(action, list);
    }
    list.push(handler);
  }

  off(action: GameAction, handler: ActionHandler): void {
    const list = this.handlers.get(action);
    if (!list) return;
    const idx = list.indexOf(handler);
    if (idx !== -1) list.splice(idx, 1);
  }

  tick(now?: number): void {
    if (this.heldAction === null) return;

    const t = now ?? this.nowFn();
    const elapsed = t - this.pressStart;

    if (elapsed < this.das.delayMs) return;

    const sinceLastRepeat = t - this.lastRepeatAt;

    // Fire if enough time has passed since the last repeat (or the initial delay just crossed)
    if (this.lastRepeatAt === this.pressStart) {
      // First repeat: fire immediately at delayMs boundary
      this.lastRepeatAt = this.pressStart + this.das.delayMs;
      this._fireAction(this.heldAction);
    } else if (sinceLastRepeat >= this.das.repeatMs) {
      // Subsequent repeats: fire for each interval that has elapsed
      const count = Math.floor(sinceLastRepeat / this.das.repeatMs);
      this.lastRepeatAt += count * this.das.repeatMs;
      for (let i = 0; i < count; i++) {
        this._fireAction(this.heldAction);
      }
    }
  }

  private _fireAction(action: GameAction): void {
    const list = this.handlers.get(action);
    if (list) {
      for (const h of list) h();
    }
  }

  destroy(): void {
    this._target.removeEventListener("keydown", this.onKeyDown);
    this._target.removeEventListener("keyup", this.onKeyUp);
  }

  __dispatchKeyDown(code: string): void {
    this._target.dispatchEvent(new KeyboardEvent("keydown", { code }));
  }

  __dispatchKeyUp(code: string): void {
    this._target.dispatchEvent(new KeyboardEvent("keyup", { code }));
  }
}
