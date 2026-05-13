#!/usr/bin/env node
// check-ip-safe.mjs
// Scans user-facing / shippable files for IP-unsafe marketing words.
// Run: node scripts/check-ip-safe.mjs

import { readFile, readdir, stat } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// ---------------------------------------------------------------------------
// Forbidden tokens (case-insensitive).  Internal code identifiers (variable
// names, type names like tetromino, Rotation, SRS) are allowed — only these
// user-facing marketing / trademarked terms are forbidden.
// ---------------------------------------------------------------------------
const FORBIDDEN_TOKENS = [
  "Tetris",
  "Tetrimino",
  "T-spin",
  "Tspin",
  "Hold piece",
  "Ghost piece",
  "Oreo",
  "Mondelez",
];

/** Build a case-insensitive regex for a token (handles multi-word phrases). */
function buildRegex(token) {
  // Escape special regex chars in the token itself
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // For multi-word tokens (contains space or hyphen), match across space/hyphen
  // e.g. "Hold piece" → \bHold[\s-]piece\b, "T-spin" → \bT[\s-]spin\b
  const pattern = escaped.replace(/[ -]/g, "[\\s\\-]");
  return new RegExp(`\\b${pattern}\\b`, "gi");
}

const TOKEN_REGEXES = FORBIDDEN_TOKENS.map((t) => ({
  token: t,
  re: buildRegex(t),
}));

// ---------------------------------------------------------------------------
// Recursive directory walker — yields file paths matching predicate
// ---------------------------------------------------------------------------
/** @param {string} dir @param {(f: string) => boolean} predicate @returns {Promise<string[]>} */
async function walk(dir, predicate) {
  /** @type {string[]} */
  const results = [];
  let entries;
  try {
    entries = await readdir(dir);
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    let s;
    try {
      s = await stat(full);
    } catch {
      continue;
    }
    if (s.isDirectory()) {
      results.push(...(await walk(full, predicate)));
    } else if (predicate(full)) {
      results.push(full);
    }
  }
  return results;
}

// ---------------------------------------------------------------------------
// Scan a blob of text and collect violations
// ---------------------------------------------------------------------------
/** @param {string} filePath @param {string} text @returns {{ file: string, line: number, lineText: string, token: string }[]} */
function scanText(filePath, text) {
  const violations = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i];
    for (const { token, re } of TOKEN_REGEXES) {
      re.lastIndex = 0;
      if (re.test(lineText)) {
        violations.push({ file: filePath, line: i + 1, lineText: lineText.trim(), token });
      }
    }
  }
  return violations;
}

// ---------------------------------------------------------------------------
// Main scan logic
// ---------------------------------------------------------------------------
/** @type {{ file: string, line: number, lineText: string, token: string }[]} */
const violations = [];

// 1. index.html
const indexHtml = join(PROJECT_ROOT, "index.html");
try {
  const content = await readFile(indexHtml, "utf8");
  violations.push(...scanText(indexHtml, content));
} catch {
  // file doesn't exist — skip
}

// 2. README.md
const readmeMd = join(PROJECT_ROOT, "README.md");
try {
  const content = await readFile(readmeMd, "utf8");
  violations.push(...scanText(readmeMd, content));
} catch {
  // file doesn't exist — skip
}

// 3. package.json — name, description, keywords fields (all user-visible on npm registry / GitHub)
const pkgJsonPath = join(PROJECT_ROOT, "package.json");
try {
  const raw = await readFile(pkgJsonPath, "utf8");
  const pkg = JSON.parse(raw);
  const parts = [
    pkg.name ?? "",
    pkg.description ?? "",
    ...(Array.isArray(pkg.keywords) ? pkg.keywords : []),
  ];
  const blob = parts.join("\n");
  violations.push(...scanText(pkgJsonPath + " [name/description/keywords]", blob));
} catch {
  // skip
}

// 4. assets/**/*.md, assets/**/*.json, assets/**/*.txt
const assetsDir = join(PROJECT_ROOT, "assets");
const assetFiles = await walk(assetsDir, (f) => {
  const ext = extname(f).toLowerCase();
  return ext === ".md" || ext === ".json" || ext === ".txt";
});
for (const f of assetFiles) {
  try {
    const content = await readFile(f, "utf8");
    violations.push(...scanText(f, content));
  } catch {
    // skip unreadable
  }
}

// 5. dist/**/*.html and dist/**/*.txt (if dist/ exists)
const distDir = join(PROJECT_ROOT, "dist");
const distFiles = await walk(distDir, (f) => {
  const ext = extname(f).toLowerCase();
  return ext === ".html" || ext === ".txt";
});
for (const f of distFiles) {
  try {
    const content = await readFile(f, "utf8");
    violations.push(...scanText(f, content));
  } catch {
    // skip unreadable
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
if (violations.length === 0) {
  process.stdout.write("PASS: no IP-unsafe wording found\n");
  process.exit(0);
} else {
  for (const v of violations) {
    process.stderr.write(`${v.file}:${v.line}: ${v.token} in: ${v.lineText}\n`);
  }
  process.exit(1);
}
