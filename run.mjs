// Runner: node run.mjs [repo...]   (REPOS=dir holding the clones, default ..)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const REPOS = path.resolve(process.env.REPOS || path.join(here, '..'));
const SET = process.env.SET || 'evals';
const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(here, SET)).filter((f) => f.endsWith('.mjs')).map((f) => f.slice(0, -4));
const results = {};
for (const name of names) {
  const load = (rel) => import(pathToFileURL(path.join(REPOS, name, rel)).href);
  const rows = [];
  try {
    const cases = await (await import(pathToFileURL(path.join(here, SET, `${name}.mjs`)).href)).default({ load, root: path.join(REPOS, name) });
    for (const [cat, id, fn] of cases) {
      let ok = false, err;
      try { ok = (await fn()) === true; } catch (e) { err = String(e.message).slice(0, 160); }
      rows.push({ cat, id, ok, err });
    }
  } catch (e) { rows.push({ cat: 'harness', id: 'load', ok: false, err: String(e.message).slice(0, 300) }); }
  const cats = {};
  for (const r of rows) { const c = (cats[r.cat] ||= [0, 0]); c[0] += r.ok; c[1] += 1; }
  // Score = mean of category pass rates, so a big category cannot hide a failing small one.
  const score = Math.round((Object.values(cats).reduce((s, [p, t]) => s + p / t, 0) / Object.keys(cats).length) * 1000) / 10;
  results[name] = { score, passed: rows.filter((r) => r.ok).length, total: rows.length, cats, failed: rows.filter((r) => !r.ok) };
  console.log(`\n${name}: ${score}  (${results[name].passed}/${results[name].total})`);
  for (const r of results[name].failed) console.log(`  FAIL ${r.cat}: ${r.id}${r.err ? ` -- ${r.err}` : ''}`);
}
fs.writeFileSync(path.join(here, process.env.OUT || (SET === 'evals' ? 'results.json' : `results-${SET}.json`)), JSON.stringify(results, null, 2));
