// Checks a built site: `npm run build && npm test`, or DIST=<folder> node --test seo.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SITE } from './src/data/site.js';

const DIST = process.env.DIST ?? 'dist';
const skip = !existsSync(join(DIST, 'index.html')) && `no built site in ${DIST}, run "npm run build" first`;
const decode = (s) => s?.replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attr = (tag, name) => decode(tag?.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]);
const isFile = (path) => { const f = join(DIST, decodeURIComponent(path)); return existsSync(f) && statSync(f).isFile(); };

const pages = skip ? [] : readdirSync(DIST, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.html')).map((file) => {
  const html = readFileSync(join(DIST, file), 'utf8'), body = html.replace(/<(script|style)\b[^>]*>.*?<\/\1>/gs, '').replace(/<!--.*?-->/gs, '');
  const tags = body.match(/<[a-z][^>]*>/g);
  const meta = (key) => attr(tags.find((t) => t.startsWith('<meta') && (attr(t, 'name') ?? attr(t, 'property')) === key), 'content');
  return {
    path: `/${file.replace(/index\.html$/, '')}`, html, body, meta,
    noindex: /noindex/.test(meta('robots')), title: decode(body.match(/<title>(.*?)<\/title>/s)?.[1]),
    canonical: attr(tags.find((t) => attr(t, 'rel') === 'canonical'), 'href'), ids: new Set(tags.map((t) => attr(t, 'id')).filter(Boolean)),
    links: tags.flatMap((t) => [attr(t, 'href'), attr(t, 'src'), attr(t, 'poster'), ...(attr(t, 'srcset') ?? '').split(',').map((s) => s.trim().split(' ')[0])]).filter(Boolean),
  };
});
const at = new Map(pages.map((p) => [p.path, p])), indexed = pages.filter((p) => !p.noindex);
// Collects every problem, so that one run shows them all.
const none = (problems) => assert.deepEqual(problems.filter(Boolean), []);

test('each page has one h1, and its own title, description, canonical address and social picture', { skip }, () => {
  none(pages.flatMap((p) => [
    p.body.match(/<h1[\s>]/g)?.length !== 1 && `${p.path} does not have exactly one h1`,
    !p.title && `${p.path} has no title`, !p.meta('description') && `${p.path} has no description`,
    /undefined|\bNaN\b/.test(p.body.replace(/<[^>]*>/g, ' ')) && `${p.path} shows undefined or NaN`,
    !p.noindex && p.canonical !== SITE + p.path && `${p.path} has the canonical ${p.canonical}`,
    !(p.meta('og:image')?.startsWith(`${SITE}/`) && isFile(new URL(p.meta('og:image')).pathname)) && `${p.path} has no social picture at ${p.meta('og:image')}`,
  ]));
  for (const [name, of] of [['title', (p) => p.title], ['description', (p) => p.meta('description')]]) {
    const seen = new Map();
    none(pages.map((p) => { const twin = seen.get(of(p)); seen.set(of(p), p.path); return twin && `${p.path} and ${twin} share a ${name}`; }));
  }
});

test('structured data is valid JSON', { skip }, () => {
  for (const p of indexed) {
    const blocks = [...p.html.matchAll(/<script[^>]*application\/ld\+json[^>]*>(.*?)<\/script>/gs)];
    assert.ok(blocks.length, `${p.path} has no structured data`);
    for (const [, json] of blocks) assert.doesNotThrow(() => JSON.parse(json), p.path);
  }
});

test('every internal link, picture and #fragment resolves', { skip }, () => {
  none(pages.flatMap((p) => [...new Set(p.links)].map((link) => {
    const url = new URL(link, SITE + p.path);
    if (url.origin !== SITE) return;
    const page = at.get(url.pathname);
    if (!page && !isFile(url.pathname)) return `${p.path} links to ${link}, which does not exist`;
    if (page && url.hash.length > 1 && !page.ids.has(decodeURIComponent(url.hash.slice(1)))) return `${p.path} links to ${link}, which has no such part`;
  })));
});

test('the sitemap lists exactly the indexable pages, and robots.txt names it', { skip }, () => {
  const xml = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]).sort(), indexed.map((p) => SITE + p.path).sort());
  none([...xml.matchAll(/<image:loc>(.*?)<\/image:loc>/g)].map(([, u]) => !isFile(new URL(u).pathname) && `${u} does not exist`));
  assert.ok(readFileSync(join(DIST, 'robots.txt'), 'utf8').includes(`Sitemap: ${SITE}/sitemap.xml`));
});

test('every page can be reached by links from the home page', { skip }, () => {
  const seen = new Set(['/']);
  for (const path of seen) for (const link of at.get(path).links) { const url = new URL(link, SITE + path); if (url.origin === SITE && at.has(url.pathname)) seen.add(url.pathname); }
  none(indexed.map((p) => !seen.has(p.path) && `${p.path} has no link path from the home page`));
});

// Cloudflare joins the values of a header that two matching rules set, unless the later rule removes the first with "! Name".
test('no rule in _headers repeats a header of the /* rule without removing it first', () => {
  const [all, ...rules] = readFileSync('public/_headers', 'utf8').split(/^(?=\/)/m).map((r) => r.trim().split(/\r?\n/).map((l) => l.trim()));
  const names = all.slice(1).map((l) => l.split(':')[0]);
  none(rules.flatMap(([path, ...lines]) => lines.map((l, i) => names.includes(l.split(':')[0]) && !lines.slice(0, i).includes(`! ${l.split(':')[0]}`) && `${path} ${l}`)));
});
