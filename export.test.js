import test from 'node:test';
import assert from 'node:assert/strict';
import { gpus } from './src/data/gpus.js';
import { cards } from './src/data/cards.js';
import { records, fields, toCsv, toJson, toMarkdown, gpuMarkdown, allMarkdown, oneLine } from './src/data/export.js';

const get = (slug) => records.find((r) => r.slug === slug);

test('every record has every field, with the right type', () => {
  const text = ['slug', 'name', 'url', 'family', 'chip', 'architecture', 'memory_type'], required = ['year', 'memory_gb', 'memory_bandwidth_gb_s'];
  const optional = ['power_w', 'cuda_cores', 'memory_bus_bits', 'fp32_tflops', 'transistors_billion', 'die_mm2'];
  assert.equal(records.length, gpus.length);
  for (const r of records) {
    assert.deepEqual(Object.keys(r), fields.map(([k]) => k), r.slug);
    for (const k of text) assert.ok(typeof r[k] === 'string' && r[k], `${r.slug} ${k}`);
    for (const k of [...required, ...optional]) assert.ok((r[k] === null && optional.includes(k)) || (Number.isFinite(r[k]) && r[k] > 0), `${r.slug} ${k}: ${r[k]}`);
    for (const k of ['memory_note', 'notes']) assert.ok(r[k] === null || (typeof r[k] === 'string' && r[k]), `${r.slug} ${k}`);
    assert.ok(r.sources.length && r.sources.every((s) => s.name && s.url.startsWith('https://')), r.slug);
    assert.ok(!/undefined|NaN|null/.test(oneLine(r)), r.slug);
  }
});

test('a figure is missing only when the page does not list it', () => {
  const missing = Object.fromEntries(records.map((r) => [r.slug, Object.keys(r).filter((k) => r[k] === null && !k.endsWith('note') && k !== 'notes')]).filter(([, m]) => m.length));
  assert.deepEqual(missing, {
    rubin: ['cuda_cores', 'memory_bus_bits', 'power_w', 'die_mm2'],
    'gb200-nvl72': ['cuda_cores', 'memory_bus_bits', 'power_w', 'transistors_billion', 'die_mm2'],
    b300: ['die_mm2'], b200: ['die_mm2'], h200: ['memory_bus_bits'],
    'dgx-spark': ['fp32_tflops', 'transistors_billion', 'die_mm2'], 'jetson-thor': ['fp32_tflops', 'transistors_billion', 'die_mm2'], 'jetson-orin': ['fp32_tflops', 'transistors_billion', 'die_mm2'],
  });
});

test('records keep the numbers the cards were built from', () => {
  for (const { slug, check: c, model: m } of cards) {
    const r = get(slug);
    assert.deepEqual([r.cuda_cores, r.fp32_tflops, r.memory_bus_bits, r.memory_bandwidth_gb_s, r.memory_gb, r.power_w, r.transistors_billion, r.die_mm2], [c.cores, c.tf, c.bus, c.bw, m.mem.gb, m.watts, m.transistors, m.area], slug);
  }
});

test('hand-written products: units, ranges and variants', () => {
  const pick = (slug, ...keys) => keys.map((k) => get(slug)[k]);
  assert.deepEqual(pick('rtx-4090', 'cuda_cores', 'memory_gb', 'memory_bandwidth_gb_s', 'fp32_tflops', 'power_w'), [16384, 24, 1008, 82.6, 450]);
  assert.deepEqual(pick('h100', 'memory_bus_bits', 'memory_bandwidth_gb_s', 'fp32_tflops', 'power_w'), [5120, 3350, 67, 700]);
  assert.deepEqual(pick('gb200-nvl72', 'architecture', 'memory_gb', 'memory_bandwidth_gb_s', 'fp32_tflops'), ['Blackwell', 13400, 576000, 5760]);
  assert.deepEqual(pick('rubin', 'memory_bandwidth_gb_s', 'transistors_billion'), [22000, 336]);
  assert.deepEqual(pick('dgx-spark', 'architecture', 'cuda_cores', 'power_w'), ['Blackwell', 6144, 140]);
  assert.deepEqual(pick('jetson-orin', 'architecture', 'cuda_cores', 'memory_bandwidth_gb_s', 'power_w'), ['Ampere', 2048, 204.8, 60]);
  assert.equal(get('rtx-5060-ti').memory_note, 'Sold with 8 GB or 16 GB');
  assert.match(get('rtx-5090-laptop').notes, /95 to 150 W/);
});

test('CSV and JSON hold the same records', () => {
  const lines = toCsv().trimEnd().split('\r\n');
  assert.equal(lines.length, records.length + 1);
  for (const line of lines) assert.equal(line.replace(/"(?:[^"]|"")*"/g, '').split(',').length, fields.length, line);
  assert.deepEqual(JSON.parse(toJson()).gpus, records);
});

test('Markdown has no tags or entities left over', () => {
  assert.equal(toMarkdown('<p>A <strong>b</strong> e<sup>−AD</sup></p><ol>\n<li>x</li>\n<li>y</li>\n</ol><p>z</p>'), 'A **b** e^(−AD)\n\n1. x\n2. y\n\nz');
  for (const text of [...gpus.map(gpuMarkdown), allMarkdown()]) {
    assert.ok(!/<[^>]*>|&#?\w+;|undefined|\bNaN\b|\bnull\b/.test(text), text.match(/.{40}(<[^>]*>|&#?\w+;|undefined|\bNaN\b|\bnull\b).{0,40}/s)?.[0]);
    for (const row of text.match(/^\|.*$/gm)) assert.equal(row.split('|').length, 5, row);
  }
});

test('llms.txt and llms-full.txt have no gaps in their text', async () => {
  for (const file of ['llms.txt', 'llms-full.txt']) {
    const { GET } = await import(`./src/pages/${file}.js`), text = await GET().text();
    assert.match(text, /^# GPU Anatomy/);
    for (const g of gpus) assert.ok(text.includes(`/gpu/${g.slug}/`), `${file} ${g.slug}`);
    assert.ok(!/undefined|\bNaN\b|\bnull\b|\[\]\(/.test(text), file);
  }
});

test('the README table is up to date: npm run readme', async () => {
  const { readFileSync } = await import('node:fs'), { readmeTable } = await import('./src/data/export.js');
  assert.ok(readFileSync('README.md', 'utf8').replaceAll('\r', '').includes(readmeTable()));
});

test('updates are newest first, and the feed is escaped and complete', async () => {
  const { UPDATES } = await import('./src/data/site.js'), { GET } = await import('./src/pages/feed.xml.js'), xml = await GET().text();
  assert.deepEqual(UPDATES.map((u) => u.date), UPDATES.map((u) => u.date).sort().reverse());
  assert.equal(new Set(UPDATES.map((u) => u.id)).size, UPDATES.length);
  assert.equal(xml.match(/<item>/g).length, UPDATES.length);
  assert.doesNotMatch(xml, /&(?!amp;|lt;|gt;)|Invalid Date|undefined/);
});
