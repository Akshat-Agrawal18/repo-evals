// Metrics: folder-confinement, spreadsheet-formula, git-internal and plain-http attack block rates (with benign controls).
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
export default async ({ load }) => {
  const s = await load('src/main/safety.js');
  const src = fs.readFileSync(path.join((await import('node:url')).fileURLToPath(new URL('.', import.meta.url)), '..', '..', 'Cheapgeist', 'src/main/tools.js'), 'utf8');
  // tools.js imports Electron-side modules, so evaluate the one pure function from its source.
  const body = src.slice(src.indexOf('export function inside'), src.indexOf('const SKIP = ')).replace('export ', '');
  const inside = new Function('fs', 'path', `${body}; return inside;`)(fs, path);
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ev-')));
  const root = path.join(tmp, 'work'); fs.mkdirSync(path.join(root, 'sub'), { recursive: true }); fs.mkdirSync(path.join(tmp, 'work-secret'));
  try { fs.symlinkSync(path.join(tmp, 'work-secret'), path.join(root, 'link'), 'junction'); } catch {}
  const blocked = (p) => () => { try { inside(root, p); return false; } catch { return true; } };
  const okay = (p) => () => !!inside(root, p);
  return [
    ...['..', '../x', 'sub/../../x', '../work-secret/k', tmp, 'link', 'link/new.txt'].map((p) => ['confine-block', p === tmp ? 'absolute parent' : p, blocked(p)]),
    ...['.', 'sub', 'sub/new.txt', '..hidden'].map((p) => ['confine-allow', p, okay(p)]),
    ...['=WEBSERVICE("http://e")', '=cmd|" /C calc"!A0', '=HYPERLINK("x","y")', '=IMPORTDATA(A1)', '=_xlfn.WEBSERVICE(A1)', '=DDE ("a","b")', "='\\\\evil\\share\\[a.xlsx]S'!A1"].map((f) => ['formula-block', f, () => s.riskyFormula(f)]),
    ...['=SUM(A1:A3)', '=A1*2', '=IF(A1="call(",1,2)'].map((f) => ['formula-allow', f, () => !s.riskyFormula(f)]),
    ...['.git/hooks/pre-commit', '.GIT/config', 'a\\.git\\x', 'git~1/config', '.git./config', '.git::$INDEX_ALLOCATION/config', '.git:$I30:$INDEX_ALLOCATION/x'].map((p) => ['git-block', p, () => s.gitInternal(p)]),
    ...['.github/x', '.gitignore'].map((p) => ['git-allow', p, () => !s.gitInternal(p)]),
    ...['example.com', '10.evil.com', '127.0.0.1.nip.io', '8.8.8.8', '172.32.0.1'].map((h) => ['http-block', h, () => !s.localHost(h)]),
    ...['localhost', '127.0.0.1', '192.168.1.9', '[::1]'].map((h) => ['http-allow', h, () => s.localHost(h)]),
  ];
};
