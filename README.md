# 약과 7형제 — Korean Honey Cookie Puzzle

A light-orthodox falling block puzzle game with 7 yakgwa (Korean traditional honey
cookie) characters. Built as a 1-person 3-week MVP; targets desktop browsers via
itch.io static deployment.

## What is yakgwa?

> 약과 — Korean traditional honey cookie. Distinguished by its lattice-pattern
> surface and warm honey glaze. The game uses 7 flavor variants (honey, sesame,
> jujube, pine, cinnamon, yuja, and plain) as character motifs in place of
> generic block colors.

## Concept

Familiar drop-the-block-and-clear-lines mechanics, but with:

- **Honey-yakgwa combo bonus** — chaining 4+ consecutive line clears with the
  honey-yakgwa signature character grants a 1.5× score multiplier.
- **Light-orthodox rule set** — modern rotation system (with wall kicks),
  7-bag piece distribution, lock delay, hold queue, ghost projection, hard/soft
  drop, B2B and perfect-clear bonuses. Excludes twist-spin scoring and infinite
  spin to keep the difficulty curve approachable.
- **Yakgwa-themed palette** — brown, honey, and parchment tones replace the
  classic 7-color block scheme. Lattice pattern on every block surface.

## Build & Run

Prerequisites: Node.js v20+ and npm.

```sh
npm install
npm run dev       # local dev server (Vite)
npm run build     # production build to dist/
npm run preview   # preview the production build
npm test          # run the unit test suite (Vitest)
npm run check     # full check: tests + IP-safe grep + audio license + build + size
```

## Controls

| Key            | Action                  |
|----------------|-------------------------|
| ← / →          | Move left / right       |
| ↓              | Soft drop (faster fall) |
| `Space`        | Hard drop (instant)     |
| ↑ or `Z`       | Rotate CW / CCW         |
| `C`            | Hold (보관)             |
| `Esc`          | Pause / resume          |
| `Enter`        | Restart (after game over) |

## Score formula

```
total = round((base + comboBonus) × levelMultiplier × honeyYakgwaMultiplier × b2bMultiplier)
        + perfectClearBonus

base                  = { single: 100, double: 300, triple: 500, quad: 800 }[lines]
comboBonus            = 50 × (comboCount − 1)            (0 when no clear or comboCount < 1)
levelMultiplier       = max(1, level)
honeyYakgwaMultiplier = 1.5  if comboCount ≥ 4 AND active_character == "honey-yakgwa"
                        1.0  otherwise
b2bMultiplier         = 1.5  if back-to-back quad (4-line clear), else 1.0
perfectClearBonus     = +800 (flat) when board is empty after a clear
```

### `active_character` operational definition

> `active_character` := the character that triggered the **4th** action in the
> current combo chain. In v1.0 (single-character mode), the active character
> is fixed to honey-yakgwa, so the combo-4+ bonus auto-applies whenever the
> chain length condition is met. When characters are swapped mid-chain, the
> combo counter is **preserved**; the multiplier is determined at the moment
> the 4th clear lands.

## Architecture

```
src/
  game/         — pure-data logic (tetromino, randomizer, rotation,
                  score, gameState, hold, ghost, playfield, constants)
  render/       — Canvas 2D renderer + yakgwa palette
  input/        — keyboard controller with DAS auto-shift
  audio/        — silent-fallback audio manager (no assets shipped yet)
  persistence/  — localStorage adapters (high-score, settings)
  main.ts       — wires everything into a requestAnimationFrame loop

tests/          — Vitest suite (unit + integration)
scripts/        — CI-safety scripts (IP wording, audio license, build size)
assets/audio/   — placeholder LICENSE.md index (no media files yet)
```

## Quality gates

The repo enforces three IP / supply-chain checks via `npm run check`:

| Script                          | Check                                                  |
|---------------------------------|--------------------------------------------------------|
| `scripts/check-ip-safe.mjs`     | Forbidden marketing wordlist absent from user-facing text |
| `scripts/check-audio-licenses.mjs` | Every audio file under `assets/audio/` is indexed in `LICENSE.md` (CC0 / CC-BY / Self-authored) |
| `scripts/check-build-size.mjs`  | `dist/` total ≤ 20 MB (AC-7)                            |

## Roadmap

- v1.0 (current): desktop web, single character, marathon mode, local high score
- v1.1 (planned): mobile builds, character roster expansion, daily challenge,
  online leaderboard

## License

This project ships under the MIT license for source code. All bundled audio
assets must be CC0, CC-BY (with attribution in `assets/audio/LICENSE.md`), or
self-authored. See `assets/audio/LICENSE.md` for the active asset index.

## Disclaimer

Inspired by the genre of falling-block puzzle games. Not affiliated with any
third-party rights holder. The yakgwa theme and palette are original.
