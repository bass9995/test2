import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";
import { existsSync } from "node:fs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const script = resolve(root, "scripts/check-build-size.mjs");
const dist = resolve(root, "dist");

describe("check-build-size.mjs", () => {
  it("passes for the current dist/ (≤ 20 MB)", () => {
    if (!existsSync(dist)) {
      console.warn("dist/ missing; run `npm run build` first. Skipping.");
      return;
    }
    const r = spawnSync(process.execPath, [script], { cwd: root, encoding: "utf-8" });
    if (r.status !== 0) {
      console.error("STDOUT:", r.stdout);
      console.error("STDERR:", r.stderr);
    }
    expect(r.status).toBe(0);
    expect((r.stdout + r.stderr)).toMatch(/PASS/);
  });
});
