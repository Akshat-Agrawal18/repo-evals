// Metrics: step-reference resolution accuracy and scheduler correctness on seeded random notebooks.
export default async ({ load }) => {
  const { refsIn, deps, order } = await load('lib/engine.js');
  const nb = (asks) => ({ cells: asks.map((ask, i) => ({ id: `c${i + 1}`, md: `m${i + 1}`, ask })), mds: {}, outputs: {} });
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ten = nb(Array(10).fill(''));
  const ref = (text, want) => () => eq(refsIn(text, ten), want);
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const dags = Array.from({ length: 50 }, (_, k) => ['scheduler', `random DAG ${k}`, () => {
    const g = nb(Array.from({ length: 12 }, (_, i) => Array.from({ length: i }, (_, j) => (rnd() < 0.25 ? `@step${j + 1}` : '')).join(' ')));
    g.cells.sort(() => rnd() - 0.5);
    const o = order(g);
    return o.length === 12 && new Set(o).size === 12 && g.cells.every((c) => deps(g, c).every((d) => o.indexOf(d) < o.indexOf(c.id)));
  }]);
  return [
    ['refs', '@step1', ref('use @step1', ['c1'])],
    ['refs', '@c1', ref('use @c1', ['c1'])],
    ['refs', '@step10 is not step1', ref('@step10', ['c10'])],
    ['refs', 'view suffix', ref('@step2.full and @step3.gist', ['c2', 'c3'])],
    ['refs', 'sentence end', ref('read @step1.', ['c1'])],
    ['refs', 'upper case', ref('@Step4', ['c4'])],
    ['refs', 'in brackets', ref('(@step5)', ['c5'])],
    ['refs', 'email is not a ref', ref('mail bob@step1.com', [])],
    ['refs', 'unknown step ignored', ref('@step99', [])],
    ['refs', 'hyphenated is not a ref', ref('@step1-draft', [])],
    ['cycle', 'two-step circle throws', () => { try { order(nb(['@step2', '@step1'])); return false; } catch (e) { return /circle/.test(e.message); } }],
    ['cycle', 'self reference is harmless', () => eq(order(nb(['@step1'])), ['c1'])],
    ...dags,
  ];
};
