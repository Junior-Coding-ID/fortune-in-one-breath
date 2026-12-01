// Fortune in One Breath — make.fun entry program.
// Writes one fortune-cookie line (70 chars) to /output/entry.txt.
// Contract (kit RULES.txt): the sealed scorer checks /output/entry.txt
// is UTF-8 text of 1 to 80 characters, not only whitespace. One sentence.
// Runs on Node 22.18+ (grader: Node 22.23.4), TypeScript as-is.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// FINAL LOCK F3-R — single sentence, 70 characters, 70 bytes UTF-8.
// Decided by the parent via a two-AI tie-break (ChatGPT + Gemini):
// beats Fusion-A 2-0 in both AIs and Fusion-R 2-0. Score 21/25.
const FORTUNE: string =
  "Plant something small and brave today; no forecast can do the tending.";

// The grader mounts its output directory at /output; a local run may
// point elsewhere through OUTPUT_DIR. No other environment value is
// read, and nothing is executed from the environment.
function resolveOutputDir(): string {
  const fromEnv = process.env.OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.length > 0) {
    return fromEnv;
  }
  return "/output";
}

function writeEntry(): string {
  const outDir = resolveOutputDir();
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, FORTUNE, "utf8");
  return outPath;
}

// Self-check the same gate the sealed scorer enforces, before writing:
// 1-80 characters, not whitespace only, no trailing newline.
function checkGate(text: string): void {
  const chars = [...text].length;
  if (chars < 1 || chars > 80) {
    throw new Error(`gate: entry is ${chars} chars, must be 1-80`);
  }
  if (text.trim().length === 0) {
    throw new Error("gate: entry is whitespace only");
  }
  if (text.endsWith("\n")) {
    throw new Error("gate: entry must not end with a newline");
  }
}

function main(): void {
  checkGate(FORTUNE);
  const outPath = writeEntry();
  const bytes = Buffer.byteLength(FORTUNE, "utf8");
  console.log(`wrote ${outPath} (${[...FORTUNE].length} chars, ${bytes} bytes)`);
}

main();
