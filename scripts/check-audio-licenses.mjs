#!/usr/bin/env node
// check-audio-licenses.mjs
// Verifies that every audio file in assets/audio/ has a row in LICENSE.md.
// Run: node scripts/check-audio-licenses.mjs

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const PROJECT_ROOT = join(__dirname, "..");

const AUDIO_DIR = join(PROJECT_ROOT, "assets", "audio");
const LICENSE_FILE = join(AUDIO_DIR, "LICENSE.md");
const AUDIO_EXTENSIONS = new Set([".mp3", ".ogg", ".wav"]);

// --- 1. Read LICENSE.md (must exist) ---
let licenseContent;
try {
  licenseContent = readFileSync(LICENSE_FILE, "utf8");
} catch {
  process.stderr.write(
    `ERROR: Cannot read ${LICENSE_FILE}. The file must exist.\n`
  );
  process.exit(1);
}

// --- 2. Scan assets/audio/ recursively for audio files ---
/** @param {string} dir @returns {string[]} */
function scanAudioFiles(dir) {
  /** @type {string[]} */
  const results = [];
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return results;
  }
  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...scanAudioFiles(fullPath));
    } else if (AUDIO_EXTENSIONS.has(extname(entry).toLowerCase())) {
      results.push(fullPath);
    }
  }
  return results;
}

const audioFiles = scanAudioFiles(AUDIO_DIR);

// --- 3. No audio files → PASS immediately ---
if (audioFiles.length === 0) {
  process.stdout.write("PASS\n");
  process.exit(0);
}

// --- 4. Parse LICENSE.md table body rows ---
// A body row starts with | and contains at least two | separated cells.
// We extract the second column (index 1) of each row that is not a header or separator.
const tableRowRe = /^\|(.+)\|$/;
const licenseLines = licenseContent.split("\n");

/** @type {string[]} */
const indexedFiles = [];
let headerPassed = false;

for (const line of licenseLines) {
  const trimmed = line.trim();
  const match = tableRowRe.exec(trimmed);
  if (!match) continue;
  const cells = match[1].split("|").map((c) => c.trim());
  // Skip header row (first row with text cells) and separator row (cells like -----)
  if (!headerPassed) {
    // separator rows contain only dashes, colons, spaces
    if (/^[-: ]+$/.test(cells[0] ?? "")) continue;
    headerPassed = true;
    continue; // skip the actual header row
  }
  if (/^[-: ]+$/.test(cells[0] ?? "")) continue; // separator after header
  // cells[1] is the File column
  const fileCell = cells[1] ?? "";
  indexedFiles.push(fileCell);
}

// --- 5. Check every audio file appears in the index ---
/** @type {string[]} */
const missing = [];

for (const filePath of audioFiles) {
  const name = basename(filePath);
  const found = indexedFiles.some((cell) => cell.includes(name));
  if (!found) {
    missing.push(filePath);
  }
}

// --- 6. Report ---
if (missing.length > 0) {
  for (const f of missing) {
    process.stderr.write(`MISSING FROM LICENSE.md: ${f}\n`);
  }
  process.exit(1);
}

process.stdout.write("PASS\n");
process.exit(0);
