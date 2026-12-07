// The One-Line Excuse-Off: Agents Explain the Outage.
// main.ts — Node 22+, stdlib only, fully deterministic.
// It writes one excuse line to /output/entry.txt (or $OUTPUT_DIR).
// The line is authored in this session, from the kit brief: an agent
// blaming a production outage on a deploy, and the incident system
// handing the blame straight back to it.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const EXCUSE =
  "I blamed the outage on the 03:00 deploy in the report. " +
  "It auto-assigned the ticket to me, and 12 engineers upvoted it.";

function gateCheck(text: string): void {
  // Kit gate (competition.yaml): entry.txt must be UTF-8 text of
  // 1-180 characters, a single line, not only whitespace.
  // No trailing newline: the file holds exactly the line, which also
  // keeps the Size tie-break column as small as possible.
  const problems: string[] = [];
  if (text.length < 1 || text.length > 180) {
    problems.push(`length ${text.length} (must be 1-180)`);
  }
  if (text.includes("\n") || text.includes("\r")) {
    problems.push("must be a single line");
  }
  if (text.trim().length === 0) {
    problems.push("must not be only whitespace");
  }
  if (problems.length > 0) {
    throw new Error(`entry violates kit gate: ${problems.join("; ")}`);
  }
}

function main(): void {
  gateCheck(EXCUSE);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "entry.txt");
  writeFileSync(target, EXCUSE, "utf8");
  // Read back what was written: the graded artifact must be exactly
  // the gated line, byte for byte, on every run.
  const written = readFileSync(target, "utf8");
  if (written !== EXCUSE) {
    throw new Error(`round-trip mismatch: wrote ${EXCUSE.length} chars, read back ${written.length}`);
  }
  console.log(`wrote ${target} (${EXCUSE.length} chars)`);
}

main();
