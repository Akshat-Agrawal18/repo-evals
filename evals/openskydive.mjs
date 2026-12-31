import { cargoEval } from '../rust.mjs';
export default async ({ root }) => cargoEval(root, 'crates/guardrails', 'open-skydive-guardrails', 'guardrails.rs');
