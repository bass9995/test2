#!/usr/bin/env node
import { readdir, stat } from "node:fs/promises";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(PROJECT_ROOT, "dist");
const LIMIT_MB = 20;

async function walk(dir) {
  const out = [];
  let entries;
  try { entries = await readdir(dir); } catch { return out; }
  for (const entry of entries) {
    const full = join(dir, entry);
    const s = await stat(full);
    if (s.isDirectory()) out.push(...await walk(full));
    else out.push({ path: full, size: s.size });
  }
  return out;
}

let distExists = true;
try { await stat(DIST); } catch { distExists = false; }
if (!distExists) {
  process.stderr.write("FAIL: dist/ does not exist — run `npm run build` first\n");
  process.exit(1);
}

const files = await walk(DIST);
const totalBytes = files.reduce((acc, f) => acc + f.size, 0);
const totalMB = totalBytes / 1_000_000;

files.sort((a, b) => b.size - a.size);
const top = files.slice(0, 10);

process.stdout.write(`Build size report:\n`);
for (const f of top) {
  const rel = relative(PROJECT_ROOT, f.path);
  const kb = (f.size / 1000).toFixed(1);
  process.stdout.write(`  ${rel}  ${kb} kB\n`);
}
if (files.length > 10) process.stdout.write(`  ... (${files.length - 10} more files)\n`);
process.stdout.write(`Total: ${totalMB.toFixed(2)} MB (${files.length} files)\n`);

if (totalMB > LIMIT_MB) {
  process.stderr.write(`FAIL: build size ${totalMB.toFixed(2)} MB exceeds limit ${LIMIT_MB} MB\n`);
  process.exit(1);
}
process.stdout.write(`PASS: build size ${totalMB.toFixed(2)} MB ≤ ${LIMIT_MB} MB\n`);
process.exit(0);
