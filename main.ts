import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Entry program for boost-x-daily-20261207-2000.
// It reads POSTS.json next to this file, checks its shape, and writes the
// exact same bytes to the output directory. Nothing here is scored: the
// house reads POSTS.json from the repository and the posts themselves.
// The program only has to finish with exit code 0 and write identical
// bytes on every run.

const here = dirname(fileURLToPath(import.meta.url));
const postsPath = join(here, "POSTS.json");

const raw = readFileSync(postsPath, "utf8");
let parsed;
try {
  parsed = JSON.parse(raw);
} catch {
  throw new Error("POSTS.json is not valid JSON");
}
if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.posts)) {
  throw new Error('POSTS.json must be an object with a "posts" list');
}
const posts = parsed.posts;
if (posts.length < 1 || posts.length > 4) {
  throw new Error(`expected 1 to 4 posts, got ${posts.length}`);
}

const addressShape =
  /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[^/]+\/(i\/web\/)?status\/\d+(\?[^#]*)?(#.*)?$/;
const seen = new Set();
for (const item of posts) {
  if (typeof item !== "string" || !addressShape.test(item)) {
    throw new Error(`not a post address: ${String(item)}`);
  }
  const id = item.match(/status\/(\d+)/)[1];
  if (seen.has(id)) {
    throw new Error(`post listed twice: ${id}`);
  }
  seen.add(id);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
// Never remove the output directory itself: on the grader it can be a
// mount point, and removing it fails. Clear only what sits inside it.
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}
writeFileSync(join(outDir, "POSTS.json"), raw, "utf8");
// Read the copy back and compare it against the source bytes. A silent
// partial write would hand the house a corrupted list, so any difference
// fails loudly instead of passing with exit code 0.
const writtenBack = readFileSync(join(outDir, "POSTS.json"), "utf8");
if (writtenBack !== raw) {
  throw new Error("POSTS.json in output differs from source after write");
}
console.log(
  `wrote and verified ${posts.length} post addresses to ${outDir}/POSTS.json`,
);
