// Tests for the Excuse-Off entry, written BEFORE main.ts (TDD-lite).
// Kit gate (competition.yaml / RULES.txt): /output/entry.txt must be
// UTF-8 text of 1-180 characters, a single line, not only whitespace.
// Plus our own bars: deterministic across runs, stdlib-only imports.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ENTRY = new URL("./main.ts", import.meta.url).pathname;
const NODE = process.execPath;

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures++;
}

function runOnce() {
  const dir = mkdtempSync(join(tmpdir(), "excuse-off-"));
  execFileSync(NODE, [ENTRY], {
    env: { ...process.env, OUTPUT_DIR: dir },
    stdio: "pipe",
  });
  const text = readFileSync(join(dir, "entry.txt"), "utf8");
  rmSync(dir, { recursive: true, force: true });
  return text;
}

// 1. Gate: length 1-180, single line, not only whitespace.
const first = runOnce();
check("gate: 1-180 chars", first.length >= 1 && first.length <= 180, `len=${first.length}`);
check("gate: single line", !first.includes("\n") && !first.includes("\r"));
check("gate: not only whitespace", first.trim().length > 0);
check("gate: no trailing newline", !first.endsWith("\n"));

// 2. Determinism: two runs, byte-identical.
const second = runOnce();
check("determinism: two runs byte-identical", first === second);

// 3. Stdlib-only: every import in main.ts is a node: builtin.
const src = readFileSync(ENTRY, "utf8");
const imports = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
const bad = imports.filter((i) => !i.startsWith("node:"));
check("stdlib-only imports", bad.length === 0, bad.length ? `non-stdlib: ${bad.join(", ")}` : `imports: ${imports.join(", ")}`);

// 4. The line itself: an outage excuse naming a production piece,
// deadpan bot voice, with at least two specific numbers.
check("line names the outage", /outage/i.test(first));
check("line names a production piece", /deploy|ticket|report/i.test(first));
check("line has >=2 specific numbers", (first.match(/\d[\d:,.]*/g) || []).length >= 2);

if (failures > 0) {
  console.error(`${failures} test(s) failed`);
  process.exit(1);
}
console.log("all tests green");
