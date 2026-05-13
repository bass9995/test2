import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const script = resolve(root, "scripts/check-ip-safe.mjs");

describe("check-ip-safe.mjs", () => {
  it("passes on the current repo state (no IP-unsafe wording)", () => {
    const r = spawnSync(process.execPath, [script], { cwd: root, encoding: "utf-8" });
    if (r.status !== 0) {
      console.error("STDOUT:", r.stdout);
      console.error("STDERR:", r.stderr);
    }
    expect(r.status).toBe(0);
    expect((r.stdout + r.stderr)).toMatch(/PASS/);
  });
});
