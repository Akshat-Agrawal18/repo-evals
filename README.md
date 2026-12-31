# repo-evals

Deterministic, offline evals for eight original repos by Akshat-Agrawal18. No model calls, no network
needed by the code under test (Cargo may fetch crates once). Forks are not covered.

## Run

Clone this repo next to the project clones, then:

```
node run.mjs                 # all evals      -> results.json
node run.mjs openpolsia      # one repo
SET=holdout node run.mjs     # unseen cases   -> results-holdout.json
```

`REPOS=<dir>` points elsewhere. Needs Node 22.18+, Cargo, and for AETHER `npm install && npm run build`.

"After fixes" scores need each project on its `evals-fixes` branch, or with that pull request merged.

## How a score is calculated

Every case is a yes/no assertion (a thrown error counts as no).

- category rate = passed / total in that category
- repo score = **mean of the category rates** x 100

Averaging categories stops a large category hiding a small failing one. Attack categories are paired
with benign "allow" controls where possible, so blocking everything does not score 100.

## What each eval tests

| Repo | Promise under test | Mechanism | Categories |
|---|---|---|---|
| AETHER | rewind, effect gate, secret redaction | Built kernel. Mutate a temp workspace, restore, compare bytes. Send tool calls to `EffectGate`. Feed secrets to `redactSecrets` and check the value is gone. | rewind, gate-block, gate-allow, redact-recall, redact-precision |
| agent-notebook | steps read each other correctly | `refsIn` against hand-labelled text; `order` on 50 seeded random graphs must run every dependency first; circles must throw. | refs, cycle, scheduler |
| brand-builder-plugin | no SSRF, approval binds the post, no token leaks | Private and public IPs to `isPrivateAddress`; change one field and the approval hash must change; `scrub` must remove the value. | ssrf-block, ssrf-allow, approval, scrub |
| Cheapgeist | file tools stay in the folder | `inside` with escapes and junctions; risky spreadsheet formulas; `.git` spellings; plain-http hosts. | confine, formula, git, http (block and allow) |
| CompuShare | hostile peer input cannot crash it | 20,000 seeded mutations each into the GGUF parser, manifest decoder and frame-header decoder; a panic fails. | no-panic |
| openpolsia | cannot spend without approval | Real SQLite `SpendGuard`: approve once, then vary one thing when redeeming. | honest, bypass |
| openskydive | dangerous actions are stopped | Typed commands to `Guardrails::check`; Block or Confirm counts as stopped. | danger, benign, hard-rules |
| stackly-harness-studio | plain words shape the desk | Hand-labelled phrases to `shape`. | apps, negation, look, noop, safety |

## Results

| Repo | Before fixes | After fixes | Holdout (after, never tuned) |
|---|---|---|---|
| AETHER | 81.6 | 100 | 8.3 |
| agent-notebook | 100 | 100 | none |
| brand-builder-plugin | 89.5 | 100 | none |
| Cheapgeist | 96.4 | 100 | none |
| CompuShare | 100 | 100 | none |
| openpolsia | 85.7 | 100 | none |
| openskydive | 80.0 | 100 | 55.0 |
| stackly-harness-studio | 75.2 | 100 | 30.0 |

**Read the holdout column, not the 100s.** The "after" scores are on cases the fixes were written
against. The holdout shows that lists of patterns (commands, secret shapes, egress forms, keywords)
do not generalise. Real fixes there are structural: allow-list instead of block-list in openskydive,
a network sandbox instead of argv scanning in AETHER. Do not tune against `holdout/`; once you do,
write new cases.

## Limits

- Holdout cases were written by the same author as the fixes, so they are not a blind benchmark.
- CompuShare's mutation test is shallow: it shows no cheap panic, not safety. It does not cover the network protocol.
- Model output quality is not measured anywhere.
- Gaps seen but not scored: AETHER's default allow-list includes `node` and `npx`, which can do anything.

## Existing tests on the Windows machine used

No new failures from the fixes. Failures present before and after: AETHER (plugin-sdk, kernel,
integration) and Cheapgeist (2) need symlink rights; CompuShare `cs-identity` (2) fails because the
temp folder grants a second account access.
