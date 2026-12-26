import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gpus, groups } from './src/data/gpus.js';
import { cards } from './src/data/cards.js';
import { scenes, bases } from './src/three/scenes.js';
import { sources, kinds } from './src/data/sources.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const photos = JSON.parse(readFileSync('src/data/photos.json', 'utf8'));

test('published figures agree with first-principles arithmetic', () => {
  near(16384 * 2 * 2.52e9 / 1e12, 82.6, 0.1);      // 4090 FP32
  near(384 * 21 / 8, 1008, 0);                     // 4090 bandwidth
  near(176 * 2.52, 443.5, 0.1);                    // 4090 pixel rate
  near(16896 * 2 * 1.98e9 / 1e12, 67, 0.2);        // H100 FP32
  near(16896 * 1.98e9 / 1e12, 34, 0.6);            // H100 FP64
  near(3350 * 8 / 5120, 5.2, 0.05);                // HBM3 per wire
  near(24 * 2 ** 30 * 8 / 1e9, 206, 0.5);          // DRAM cells
  near(82.6e12 / 120 / 1e9, 690, 3);               // operations per frame
});

test('generated cards: cores, clock, bus and data rate reproduce the listed throughput', () => {
  for (const { slug, check: c } of cards) {
    assert.ok(Math.abs((c.cores * 2 * c.mhz) / 1e6 / c.tf - 1) < 0.01, `${slug} FP32`);
    assert.ok(Math.abs((c.bus * c.rate) / 8 / c.bw - 1) < 0.01, `${slug} bandwidth`);
  }
});

test('die maps add up to the listed SM counts', () => {
  for (const g of gpus) {
    const die = g.layers.find((l) => l.id === 'die')?.die;
    if (die) assert.equal((die.gpcs * die.tpcs - Object.values(die.off).flat().length) * 2, g.model.sms, g.slug);
  }
});

test('3D scenes: links resolve, numbers are finite, and drawn counts match the specification', () => {
  for (const g of gpus) {
    const all = scenes(g.model), ids = all.map((s) => s.id), find = (s, p) => all.find((x) => x.id === s).parts.find((x) => x.id === p);
    for (const s of all) {
      assert.equal(new Set(s.parts.map((p) => p.id)).size, s.parts.length, `${g.slug}/${s.id} has duplicate parts`);
      for (const p of s.parts) {
        assert.ok(p.name && p.text && bases[p.basis] && (!p.to || ids.includes(p.to)), `${g.slug}/${s.id}/${p.id}`);
        assert.ok(!/undefined|NaN|null/.test(p.name + p.text), `${g.slug}/${s.id}/${p.id}: ${p.name} ${p.text}`);
        for (const x of p.s) for (const v of [x.i ?? x.p ?? [[x.x, x.y, x.z, x.r, x.h]]].flat(2)) assert.ok(Number.isFinite(v), `${g.slug}/${s.id}/${p.id}`);
        for (const x of p.s) if (x.k === 'box') for (const i of x.i) assert.ok(i.slice(3).every((v) => v > 0), `${g.slug}/${s.id}/${p.id} has a box without size`);
      }
    }
    assert.equal(find('die', 'sm').s[0].i.length, g.model.sms, `${g.slug} SMs`);
    if (g.model.hbm) assert.equal(find('package', 'hbm').s[0].i.length, g.model.hbm.stacks, `${g.slug} HBM`);
    else if (g.model.form !== 'soc') assert.equal(find('board', 'memory').s[0].i.length, g.model.mem.chips, `${g.slug} memory chips`);
  }
});

test('every source, photo and internal link resolves', () => {
  assert.equal(new Set(gpus.map((g) => g.slug)).size, gpus.length);
  for (const g of gpus) {
    const ids = g.layers.map((l) => l.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(groups.some(([n]) => n === g.group), g.slug);
    if (!process.env.NO_MODELS) for (const s of ['', '-t']) assert.ok(existsSync(`public/models/${g.slug}${s}.avif`), `${g.slug} has no rendered picture`);
    assert.ok(!/undefined|NaN|\bnull\b/.test(JSON.stringify([g.layers.map((l) => [l.title, l.lead, l.body, l.deeper, l.facts.map((f) => f.v)]), g.specs]).replace(/null/g, '')), g.slug);
    for (const v of g.gallery ?? []) { assert.ok(photos[v.img], v.img); for (const s of ['', '-m', '-t']) assert.ok(existsSync(`public/photos/${v.img}${s}.avif`)); }
    for (const [, rows] of g.specs) for (const [k, , s] of rows) assert.ok(sources[s] || kinds[s], `${g.slug} spec ${k}`);
    for (const l of g.layers) for (const f of l.facts) assert.ok(f.kind === null || sources[f.src] || kinds[f.kind], `${g.slug}/${l.id}: ${f.k}`);
    for (const h of g.hotspots ?? []) assert.ok(ids.includes(h.to), h.t);
  }
});
