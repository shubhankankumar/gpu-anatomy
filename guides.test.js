import test from 'node:test';
import assert from 'node:assert/strict';
import { gpus } from './src/data/gpus.js';
import { sources } from './src/data/sources.js';
import { guides, guidesFor, guideBySlug, ranking, calcBandwidth, calcTflops, modelNeeds } from './src/data/guides.js';

const ids = Object.fromEntries(gpus.map((g) => [g.slug, g.layers.map((l) => l.id)]));
const html = (g) => [g.lead, ...g.sections.flatMap(([h, body, t]) => [h, body, ...(t ? [t.caption, ...t.head, ...t.rows.flat()] : [])])].join('\n');
const words = (s) => s.replace(/<[^>]+>/g, ' ').split(/\s+/).filter((w) => /\w/.test(w)).length;

test('guides: links, sources and related entries resolve', () => {
  for (const k of ['slug', 'title', 'description', 'h1']) assert.equal(new Set(guides.map((g) => g[k])).size, guides.length, k);
  for (const g of guides) {
    for (const [, path] of html(g).matchAll(/href="([^"]+)"/g)) {
      const [, kind, slug, hash] = path.match(/^\/(gpu|guides|legacy)\/(?:([\w-]+)\/)?(?:#([\w-]+))?$/) ?? assert.fail(`${g.slug}: ${path}`);
      if (kind === 'gpu') assert.ok(ids[slug] && (!hash || ids[slug].includes(hash)), `${g.slug}: ${path}`);
      if (kind === 'guides') assert.ok(guideBySlug[slug] && slug !== g.slug, `${g.slug}: ${path}`);
    }
    for (const s of g.sources) assert.ok(sources[s], `${g.slug}: source ${s}`);
    for (const s of g.gpus) assert.ok(ids[s], `${g.slug}: GPU ${s}`);
    for (const s of g.related) assert.ok(guideBySlug[s] && s !== g.slug, `${g.slug}: guide ${s}`);
  }
});

test('guides: text is complete and tables are rectangular', () => {
  for (const g of guides) {
    assert.doesNotMatch(html(g) + g.title + g.description, /undefined|NaN|Infinity|null|\[object|—/, g.slug);
    assert.ok(g.title.length <= 60 && g.description.length <= 150, `${g.slug}: ${g.title.length}, ${g.description.length}`);
    const tables = g.sections.map((s) => s[2]).filter(Boolean), prose = words([g.lead, ...g.sections.flatMap((s) => [s[0], s[1]])].join(' '));
    assert.ok(tables.length, g.slug);
    assert.ok(prose >= 440 && prose <= 1000, `${g.slug} has ${prose} words`);
    for (const t of tables) for (const r of t.rows) { assert.equal(r.length, t.head.length, `${g.slug}: ${t.caption}`); assert.ok(r.every((c) => typeof c === 'string' && c.trim()), `${g.slug}: ${r}`); }
  }
});

test('guides: every sum of the form a × b ÷ c = d in the prose is right', () => {
  let checked = 0;
  for (const g of guides) {
    const text = html(g).replace(/<[^>]+>/g, '').replace(/(\d),(?=\d{3})/g, '$1');
    for (const [all, left, right] of text.matchAll(/(\d[\d.]*(?: [×÷] \d[\d.]*)+)(?: billion)? = (\d[\d.]*)/g)) {
      const parts = left.split(' ');
      let v = +parts[0];
      for (let i = 1; i < parts.length; i += 2) v = parts[i] === '×' ? v * parts[i + 1] : v / parts[i + 1];
      if (/billion = /.test(all)) v /= 1000;
      assert.ok(Math.abs(v / +right - 1) < 0.01, `${g.slug}: ${all} but got ${v}`);
      checked++;
    }
  }
  assert.ok(checked >= 7, `only ${checked} sums found`);
});

test('guides: calculated columns agree with the listed ones', () => {
  const number = (s) => parseFloat(s.replace(/,/g, ''));
  for (const slug of ['gpu-memory-bandwidth', 'gpu-tflops']) for (const [, , t] of guideBySlug[slug].sections) {
    if (!t) continue;
    const a = t.head.indexOf('Calculated'), b = t.head.indexOf('Listed');
    for (const r of t.rows) assert.ok(Math.abs(number(r[a]) / number(r[b]) - 1) < 0.01, `${slug}: ${r}`);
  }
  assert.equal(calcBandwidth(512, 28), 1792);
  assert.ok(Math.abs(calcTflops(16384, 2520) - 82.6) < 0.1);
  assert.deepEqual(modelNeeds(70, 2), { weights: 140, total: 168 });
  assert.deepEqual(ranking.slice(0, 4).map((c) => c.millions), [336000, 208000, 208000, 92200]);
});

test('guides: every product gets up to four, and every guide is reached from a product', () => {
  const reached = new Set();
  for (const g of gpus) {
    const got = guidesFor(g);
    assert.ok(got.length && got.length <= 4 && got.every(Boolean) && new Set(got).size === got.length, g.slug);
    got.forEach((x) => reached.add(x.slug));
  }
  assert.equal(reached.size, guides.length);
});

test('the model calculator lists every GPU once, smallest memory first, and agrees with the guide', async () => {
  const { byMemory } = await import('./src/data/guides.js'), gb = byMemory.map((g) => g.gb);
  assert.equal(new Set(byMemory.map((g) => g.slug)).size, gpus.length - 1); // the rack is not one GPU
  assert.deepEqual(gb, [...gb].sort((a, b) => a - b));
  assert.equal(modelNeeds(70, 0.5).total.toFixed(1), '42.0');
  assert.equal(byMemory.find((g) => g.gb >= 42).gb, 48);
});
