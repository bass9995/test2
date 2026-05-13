import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const script = resolve(root, "scripts/check-audio-licenses.mjs");

describe("check-audio-licenses.mjs", () => {
  it("passes on the current repo state (no unlicensed audio)", () => {
    const r = spawnSync(process.execPath, [script], { cwd: root, encoding: "utf-8" });
    expect(r.status).toBe(0);
    expect((r.stdout + r.stderr)).toMatch(/PASS/);
  });
});
