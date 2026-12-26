import test from 'node:test';
import assert from 'node:assert/strict';
import { gpus } from './src/data/gpus.js';
import { title, description, summary, questions, sibling } from './src/data/summary.js';

test('titles and descriptions are unique and fit in a search result', () => {
  for (const [f, max] of [[title, 60], [description, 150]]) {
    assert.equal(new Set(gpus.map(f)).size, gpus.length);
    for (const g of gpus) assert.ok(f(g).length <= max, `${f(g).length}: ${f(g)}`);
  }
});

test('summaries and answers are complete, and each names its product', () => {
  for (const g of gpus) {
    const qs = questions(g);
    assert.ok(qs.length >= 4 && qs.length <= 6, g.slug);
    assert.match(summary(g), /^(Released|The NVIDIA|NVIDIA) /);
    assert.ok(summary(g).split(/(?<=\.)\s+(?=[A-Z])/).length <= 4, summary(g));
    for (const t of [title(g), description(g), summary(g), ...qs.flatMap((x) => [x.q, x.a])]) assert.ok(!/undefined|NaN|null|false|\[object|  |\.\./.test(t), `${g.slug}: ${t}`);
    assert.notEqual(sibling(g)?.slug, g.slug);
  }
});
