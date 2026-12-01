// Local test machine for the Fortune in One Breath entry.
// Runs main.ts twice into separate output dirs and checks:
//  - byte-identical output across runs (determinism)
//  - gate: 70 chars, 70 bytes, UTF-8, one sentence, no trailing newline
//  - output byte-identical to the FINAL LOCK F3-R text
//  - no forbidden patterns in main.ts (cwd writes, argv, rmSync)
//  - runs clean with a read-only working directory
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const MAIN = join(HERE, "main.ts");
const EXPECTED =
  "Plant something small and brave today; no forecast can do the tending.";

const failures = [];
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures.push(name);
}

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function runMain(outDir, cwd) {
  execFileSync("node", [MAIN], {
    cwd,
    env: { ...process.env, OUTPUT_DIR: outDir },
    stdio: "pipe",
  });
  return readFileSync(join(outDir, "entry.txt"));
}

// --- Run 1 and run 2: determinism ---
const outA = join(HERE, ".test-out-a");
const outB = join(HERE, ".test-out-b");
for (const d of [outA, outB]) {
  if (existsSync(d)) rmSync(d, { recursive: true, force: true });
}
const bytesA = runMain(outA, HERE);
const bytesB = runMain(outB, HERE);
check("run-1 writes entry.txt", existsSync(join(outA, "entry.txt")));
check("run-2 writes entry.txt", existsSync(join(outB, "entry.txt")));
check("byte-identical across 2 runs", bytesA.equals(bytesB));
check("sha256 stable", sha256(bytesA) === sha256(bytesB), sha256(bytesA));

// --- Gate checks on the produced entry ---
const text = bytesA.toString("utf8");
check("70 chars", [...text].length === 70, `${[...text].length} chars`);
check("70 bytes", bytesA.length === 70, `${bytesA.length} bytes`);
check("one sentence", text.trim().split(/[.!?]/).filter(Boolean).length === 1);
check("no trailing newline", !text.endsWith("\n"));
check("not whitespace only", text.trim().length > 0);
check("byte-identical to FINAL LOCK F3-R", text === EXPECTED);
check("sha256 matches EXPECTED", sha256(bytesA) === sha256(Buffer.from(EXPECTED, "utf8")));

// --- Forbidden patterns in main.ts (grader-safety) ---
const src = readFileSync(MAIN, "utf8");
for (const pat of ["process.cwd", "__dirname", "argv[2]", "rmSync", "Deno.", "eval(", "Function("]) {
  check(`no forbidden pattern: ${pat}`, !src.includes(pat));
}
check("uses node:fs only", src.includes('from "node:fs"') && !src.includes("Deno"));
check("no network use", !/fetch\(|https?\.|net\.|socket/i.test(src));

// --- Read-only cwd simulation ---
const roDir = join(HERE, ".test-ro-cwd");
const outC = join(HERE, ".test-out-c");
if (existsSync(roDir)) rmSync(roDir, { recursive: true, force: true });
mkdirSync(roDir, { recursive: true });
if (existsSync(outC)) rmSync(outC, { recursive: true, force: true });
chmodSync(roDir, 0o555);
let roOk = false;
try {
  const bytesC = runMain(outC, roDir);
  roOk = bytesC.equals(bytesA);
} catch (e) {
  console.log("read-only cwd run error:", String(e).slice(0, 200));
}
chmodSync(roDir, 0o755);
check("runs clean from read-only cwd", roOk);

// --- Cleanup ---
for (const d of [outA, outB, outC, roDir]) {
  if (existsSync(d)) rmSync(d, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`\n${failures.length} CHECK(S) FAILED: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("\nALL CHECKS PASSED");
