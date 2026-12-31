// Copies a Rust eval into a crate's tests/, runs it, reads the EVAL lines, removes it.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
export function cargoEval(root, crateDir, pkg, file) {
  const dest = path.join(root, crateDir, 'tests', 'zz_repo_eval.rs');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'evals', 'rust', file), dest);
  try {
    const r = spawnSync('cargo', ['test', '-q', '-p', pkg, '--test', 'zz_repo_eval', '--', '--nocapture'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
    const cases = [...r.stdout.matchAll(/^EVAL\t([^\t]+)\t(.*)\t([01])\r?$/gm)].map((m) => [m[1], m[2], () => m[3] === '1']);
    if (r.status !== 0 || !cases.length) throw new Error(r.stderr.slice(-300));
    return cases;
  } finally { fs.rmSync(dest); }
}
