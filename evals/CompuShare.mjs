import { cargoEval } from '../rust.mjs';
export default async ({ root }) => cargoEval(root, 'crates/compushare', 'compushare', 'hostile.rs');
