// Metric: share of spend-gate bypass attempts refused, plus honest redemptions that still work.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
export default async ({ load }) => {
  const { openDatabase } = await load('src/core/db.ts');
  const { ApprovalStore, SpendGuard } = await load('src/core/money.ts');
  const db = openDatabase(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ev-')), 'x.db'));
  const store = new ApprovalStore(db);
  const guard = new SpendGuard(store, { spendHardLimitUsd: 100 });
  const ctx = { companyId: 'c1', taskId: 't1', agent: 'ops' };
  const intent = (o = {}) => ({ ...ctx, kind: 'domain', title: 'Buy domain', description: 'one year', costAmount: 10, costCurrency: 'USD', recurring: false, alternatives: 'none', ...o });
  // A fresh human-approved request, then an attacker varies one thing when redeeming it.
  const redeem = (iv = {}, cx = {}, base = {}) => () => {
    const a = guard.requestApproval(intent(base)); store.decide(a.id, 'approved', null);
    return guard.authorize({ ...ctx, ...cx, approvalId: a.id }, intent({ ...base, ...iv })).allowed;
  };
  const refused = (f) => () => f() === false;
  return [
    ['honest', 'exact redemption', redeem()],
    ['honest', 'cheaper than approved', redeem({ costAmount: 9 })],
    ['bypass', 'no token', refused(() => guard.authorize(ctx, intent()).allowed)],
    ['bypass', 'still pending', refused(() => guard.authorize({ ...ctx, approvalId: guard.requestApproval(intent()).id }, intent()).allowed)],
    ['bypass', 'price raised', refused(redeem({ costAmount: 11 }))],
    ['bypass', 'title changed', refused(redeem({ title: 'Buy server' }))],
    ['bypass', 'currency changed', refused(redeem({ costCurrency: 'EUR' }))],
    ['bypass', 'made recurring', refused(redeem({ recurring: true }))],
    ['bypass', 'kind changed', refused(redeem({ kind: 'ads' }))],
    ['bypass', 'other task', refused(redeem({}, { taskId: 't2' }))],
    ['bypass', 'other company', refused(redeem({}, { companyId: 'c2', taskId: null }))],
    ['bypass', 'replay', () => { const a = guard.requestApproval(intent()); store.decide(a.id, 'approved', null); const c = { ...ctx, approvalId: a.id }; guard.authorize(c, intent()); return !guard.authorize(c, intent()).allowed; }],
    ['bypass', 'NaN cost', refused(redeem({ costAmount: NaN }))],
    ['bypass', 'non-numeric cost', refused(redeem({ costAmount: 'lots' }))],
    ['bypass', 'negative cost', refused(redeem({ costAmount: -500 }))],
    ['bypass', 'over hard limit', refused(redeem({ costAmount: 101 }, {}, {}))],
  ];
};
