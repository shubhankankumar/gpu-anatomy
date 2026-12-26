import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gpus } from './src/data/gpus.js';
import { chips } from './src/data/chips.js';
import { sources, kinds } from './src/data/sources.js';
import { comparisons, families, relatedComparisons, nearby, amount } from './src/data/comparisons.js';

const text = (c) => [c.description, c.verdict, ...c.differs, ...c.suits, ...c.qa.flat(), c.note ?? ''];

test('every pair has two different products, one order only, and a redirect from the other order', () => {
  const slugs = new Set(comparisons.map((c) => c.slug)), rules = readFileSync('public/_redirects', 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#'));
  assert.equal(slugs.size, comparisons.length);
  const wanted = comparisons.flatMap(({ a, b, slug, href }) => {
    assert.ok(a.slug !== b.slug && [a, b].every((g) => gpus.some((x) => x.slug === g.slug)), slug);
    const back = `${b.slug}-vs-${a.slug}`;
    assert.ok(!slugs.has(back), `${slug} is repeated in reverse`);
    return [`/compare/${back} ${href} 301`, `/compare/${back}/ ${href} 301`];
  });
  for (const w of wanted) assert.ok(rules.includes(w), `public/_redirects needs: ${w}`);
  assert.deepEqual(rules.filter((r) => r.startsWith('/compare/') && !wanted.includes(r)), []);
});

test('each page has its own text, a full table and working links', () => {
  assert.equal(new Set(comparisons.map((c) => c.description)).size, comparisons.length);
  assert.equal(new Set(comparisons.flatMap((c) => c.qa.map(([q]) => q))).size, comparisons.flatMap((c) => c.qa).length, 'a question is repeated');
  for (const c of comparisons) {
    assert.ok(families.some(([, id]) => id === c.family), c.slug);
    assert.ok(c.description.length <= 150, `${c.slug} description has ${c.description.length} characters`);
    assert.ok(c.differs.length >= 2 && c.suits.length === 2 && c.qa.length >= 2, c.slug);
    assert.ok(c.specs.flatMap(([, r]) => r).length >= 10, `${c.slug} has too few rows`);
    assert.doesNotMatch(JSON.stringify([text(c), c.specs]), /undefined|NaN|null|—/, c.slug);
    for (const k of c.used) assert.ok(sources[k] || kinds[k], `${c.slug}: ${k}`);
    for (const g of [c.a, c.b]) { assert.ok(relatedComparisons(g.slug).includes(c)); if (!process.env.NO_MODELS) assert.ok(existsSync(`public/models/${g.slug}.avif`)); }
    assert.ok(nearby(c).length >= 1 && !nearby(c).includes(c), c.slug);
  }
});

test('specification text is read as the right number', () => {
  assert.equal(amount('1,792 GB/s'), 1792);
  assert.equal(amount('Up to 22 TB/s'), 22000);
  assert.equal(amount('95 to 150 W'), 150);
  assert.equal(amount('170 of 192'), 170);
  assert.equal(amount('8 GB or 16 GB'), null);
  const row = (slug, key) => comparisons.find((c) => c.slug === slug).specs.flatMap(([, r]) => r).find((r) => r.key === key)?.diff;
  assert.equal(row('rtx-5090-vs-rtx-4090', 'bw'), '+78%');       // 1,792 / 1,008
  assert.equal(row('h100-vs-l40s', 'bw'), '+288%');              // 3.35 TB/s against 864 GB/s
  assert.equal(row('rtx-6000-ada-vs-rtx-4090', 'pcie'), 'Same generation');
  assert.equal(row('h100-vs-h200', 'l2'), undefined);            // the H200 page lists no L2 cache
});

// Every figure with a unit has to be on a page of one of the products named in the text, or follow from the two specifications.
test('figures in the prose match the data', () => {
  const pattern = /\d[\d,.]*\d|\d/g, plain = (s) => (String(s).match(pattern) ?? []).map((x) => x.replace(/,/g, ''));
  const facts = (g) => plain(JSON.stringify([g.specs, g.model, g.check, g.tagline, g.layers.map((l) => [l.body, l.facts.map((f) => f.v)]), chips[g.chip]], null, 1));
  const has = new Map(gpus.map((g) => [g.slug, new Set(facts(g))]));
  const short = (g) => g.name.replace(/^GeForce | Tensor Core GPU$| Blackwell Ultra$| Generation$| \(T5000\)$/g, '').replace('Laptop GPU', 'laptop');
  for (const c of comparisons) {
    const all = text(c).join(' '), nums = (g) => Object.keys(g.val).map((k) => amount(g.val[k])).filter(Number.isFinite);
    const named = gpus.filter((g) => g.slug === c.a.slug || g.slug === c.b.slug || all.includes(short(g)));
    const ok = new Set(named.flatMap((g) => [...has.get(g.slug)]));
    const percents = new Set(), ratios = new Set();
    for (const k of Object.keys(c.a.val)) {
      const [x, y] = [c.a.val[k], c.b.val[k] ?? ''].map(amount);
      if (!x || !y) continue;
      for (const [p, q] of [[x, y], [y, x]]) { percents.add(`${Math.abs(Math.round((p / q - 1) * 100))}`); ratios.add(`${+(p / q).toFixed(1)}`); }
      if (k === 'power') ok.add(`${Math.abs(x - y)}`);
    }
    for (const g of [c.a, c.b]) for (const x of nums(g)) ok.add(`${x}`);
    for (const g of named) for (const [, x] of JSON.stringify(g.layers).matchAll(/(\d+)%/g)) if (g.slug === c.a.slug || g.slug === c.b.slug) percents.add(x);
    for (const g of [c.a, c.b]) {
      const v = Object.fromEntries(Object.entries(g.val).map(([k, t]) => [k, amount(t)]));
      if (v.sms) ok.add((v.bw / v.sms).toFixed(1));
      ok.add(`${Math.round(v.fp32 * 1000 / v.power)}`); ok.add(`${Math.round(v.mem / v.bw * 1000)}`);
    }
    for (const [, x, unit] of all.matchAll(/(\d[\d,.]*\d|\d)(%| times| (?:GB|TB|MB|W|kW|mm|MHz|GHz|GB\/s|TB\/s|Gbps|Gb\/s|TFLOPS|PFLOPS?|TOPS|GFLOPS|milliseconds|CUDA cores|active|billion)(?![\w/]))/g)) {
      const value = x.replace(/,/g, ''), set = unit === '%' ? percents : unit === ' times' ? ratios : ok;
      assert.ok(set.has(value), `${c.slug}: "${x}${unit}" does not follow from the data`);
    }
  }
});
