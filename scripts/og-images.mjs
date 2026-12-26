// Draws the social pictures (public/og) and the icons. Run by hand with `npm run og` (all) or `npm run og -- rtx-3090 legacy` (only these files) after a product, its figures or its model picture change, then commit the result. Needs the network for the fonts.
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { gpus } from '../src/data/gpus.js';
import { comparisons } from '../src/data/comparisons.js';
import { guides } from '../src/data/guides.js';
import { legacy } from '../src/data/legacy.js';
import { NAME, SITE } from '../src/data/site.js';

const W = 1200, H = 630, PAD = 48, LEFT = 500, TEXT = LEFT - PAD - 28;
// tokens.css in hex, because the SVG and text renderers cannot read oklch(): paper, ink, muted, the two stage colours, stage-ink.
const PAPER = '#0d3970', INK = '#eef6fd', MUTED = '#a6c2d9', STAGE = ['#f2f6f9', '#c5cfd9'], STAGE_INK = '#142946';
const photos = JSON.parse(await readFile('src/data/photos.json', 'utf8'));
const bySlug = (slug) => gpus.find((g) => g.slug === slug);

const dir = await mkdtemp(join(tmpdir(), 'og-fonts-'));
const font = async (family, weight, style) => {
  const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} for ${url}`); return r; };
  const css = await (await get(`https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}:wght@${weight}`)).text();
  const file = join(dir, `${family}.ttf`);
  await writeFile(file, Buffer.from(await (await get(css.match(/url\((.*?)\)/)[1])).arrayBuffer()));
  return { file, name: `${family} ${style}` };
};
const [DISPLAY, BODY] = await Promise.all([font('Chakra Petch', 600, 'SemiBold'), font('IBM Plex Sans', 500, 'Medium')]);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// The largest size, from `size` down, at which the text fits the box.
const text = async (value, { font: f, size, color, width, height = Infinity }) => {
  for (; size >= 14; size -= 2) {
    const { data, info } = await sharp({ text: { text: `<span foreground="${color}">${esc(value)}</span>`, font: `${f.name} ${size}`, fontfile: f.file, rgba: true, width } }).png().toBuffer({ resolveWithObject: true });
    if (info.width <= width && info.height <= height) return { input: data, w: info.width, h: info.height };
  }
  throw new Error(`"${value}" does not fit`);
};
const at = (t, left, top) => ({ input: t.input, left: Math.round(left), top: Math.round(top) });

const grid = Array.from({ length: Math.ceil(W / 30) }, (_, i) => `M${i * 30} 0V${H}M0 ${i * 30}H${W}`).join('');
const back = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="s" cy="0.38" r="0.7"><stop stop-color="${STAGE[0]}"/><stop offset="1" stop-color="${STAGE[1]}"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="${PAPER}"/><path d="${grid}" stroke="${INK}" stroke-opacity="0.09"/><rect x="${LEFT}" width="${W - LEFT}" height="${H}" fill="url(#s)"/></svg>`);
const mark = await sharp('public/favicon.svg', { density: 144 }).resize(40).png().toBuffer();

const model = async (slug, box) => {
  const cut = await sharp(`public/models/${slug}.avif`).trim().toBuffer(); // the pictures have wide empty edges
  const { data, info } = await sharp(cut).resize(box.w, box.h, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
  return { input: data, left: Math.round(box.x + (box.w - info.width) / 2), top: Math.round(box.y + (box.h - info.height) / 2) };
};

const draw = async (file, title, figures, right) => {
  const layers = [{ input: mark, left: PAD, top: 40 }, at(await text(NAME, { font: DISPLAY, size: 28, color: INK, width: 300 }), PAD + 54, 50)];
  layers.push(at(await text(title, { font: DISPLAY, size: 64, color: INK, width: TEXT, height: 190 }), PAD, 118));
  let y = H - PAD - figures.length * 78 + 14;
  for (const [label, value] of figures) {
    layers.push(at(await text(label, { font: BODY, size: 20, color: MUTED, width: TEXT }), PAD, y), at(await text(value, { font: DISPLAY, size: 34, color: INK, width: TEXT, height: 34 }), PAD, y + 26));
    y += 78;
  }
  await sharp(back).composite([...layers, ...right]).jpeg({ quality: 82, mozjpeg: true }).toFile(`public/og/${file}.jpg`);
};

const KEYS = [
  ['Memory', ['Capacity', 'Memory', 'GPU memory']],
  ['CUDA cores', ['CUDA cores']], ['GPUs in one rack', ['GPUs']], ['GPU', ['GPU']], ['Transistors', ['Transistors']],
  ['Power', ['Board power', 'Graphics power', 'GPU power', 'Power', 'Maximum power', 'Power, SXM', 'Chip power']], ['Bandwidth', ['Bandwidth']], ['NVLink bandwidth', ['NVLink bandwidth']],
];
const figures = (gpu) => {
  const spec = new Map(gpu.specs.flatMap(([, rows]) => rows).reverse()); // reversed, so that the first of two rows with one name wins
  const found = KEYS.map(([label, names]) => [label, spec.get(names.find((n) => spec.has(n)))?.split(', ')[0]]).filter(([, v]) => v);
  const pick = [found[0], found.find(([l]) => l === 'CUDA cores') ?? found[1], found.find(([l]) => l === 'Power') ?? found.at(-1)];
  if (new Set(pick.map(([l]) => l)).size < 3) throw new Error(`${gpu.slug} needs three figures`);
  return pick;
};
const list = async (rows) => (await Promise.all(rows.map(async ([a, b], i) => {
  const y = 62 + i * (H - 124) / rows.length;
  return [at(await text(a, { font: DISPLAY, size: 40, color: STAGE_INK, width: 600 }), LEFT + 50, y), at(await text(b, { font: BODY, size: 26, color: STAGE_INK, width: 600 }), LEFT + 50, y + 48)];
}))).flat();
const full = { x: LEFT + 20, y: 35, w: W - LEFT - 40, h: H - 70 };

await mkdir('public/og', { recursive: true });
const only = process.argv.slice(2), jobs = [];
const job = (file, run) => { if (!only.length || only.includes(file)) jobs.push(run); };
for (const g of gpus) job(g.slug, async () => {
  const right = [await model(g.slug, full)];
  if (g.slug === 'rtx-4090') { // its board is adapted from a CC BY photo
    const p = photos['4090-board'], t = await text(`Board image adapted from a photo by ${p.author}, ${p.license}`, { font: BODY, size: 16, color: STAGE_INK, width: 660 });
    right.push(at(t, W - 20 - t.w, H - 16 - t.h));
  }
  await draw(g.slug, g.name, figures(g), right);
});
const old = legacy.flatMap(([, , rows]) => rows).sort((a, b) => a[1] - b[1]);
const site = ['Website', new URL(SITE).host];
job('home', async () => draw('home', 'NVIDIA GPUs, taken apart', [['3D teardowns', `${gpus.length} products`], ['Down to', 'One transistor'], site], [await model('rtx-5090', full)]));
job('compare', async () => draw('compare', 'Compare NVIDIA GPUs', [['Side by side', 'Full specifications'], site], [
  await model('rtx-5090', { ...full, h: 275 }), await model('rtx-5080', { ...full, y: 320, h: 275 })]));
// The RTX 4090 board is adapted from a CC BY photo, so every picture that shows it needs the credit.
const credit = async (slugs) => {
  if (!slugs.includes('rtx-4090')) return [];
  const p = photos['4090-board'], t = await text(`Board image adapted from a photo by ${p.author}, ${p.license}`, { font: BODY, size: 16, color: STAGE_INK, width: 660 });
  return [at(t, W - 20 - t.w, H - 16 - t.h)];
};
for (const c of comparisons) job(`compare-${c.slug}`, async () => draw(`compare-${c.slug}`, c.name, [[`${c.a.name} memory`, c.a.mem], [`${c.b.name} memory`, c.b.mem], site], [
  await model(c.a.slug, { ...full, h: 275 }), await model(c.b.slug, { ...full, y: 320, h: 275 }), ...await credit([c.a.slug, c.b.slug])]));
for (const g of guides) job(`guide-${g.slug}`, async () => draw(`guide-${g.slug}`, g.h1, [site], [await model(g.gpus[0], full), ...await credit([g.gpus[0]])]));
job('specs', async () => draw('specs', 'NVIDIA GPU specifications', [['In one table', `${gpus.length} products`], site], await list(['rtx-5090', 'rtx-5070-ti', 'rtx-pro-6000-blackwell', 'b300', 'jetson-thor'].map((s) => [bySlug(s).name, bySlug(s).cardLine]))));
job('guides', async () => draw('guides', 'NVIDIA GPU guides', [['Explained from', 'First principles'], site], [await model('h100', full)]));
job('legacy', async () => draw('legacy', 'Older NVIDIA GPUs', [['Key facts', `${old.length} products`], ['Years', `${old[0][1]} to ${old.at(-1)[1]}`], site], await list([0, 1, 2, 3, 4].map((i) => old[Math.round(i * (old.length - 1) / 4)]).map(([name, year, , transistors, memory]) => [name, [year, transistors && `${transistors} transistors`, memory].filter(Boolean).join(', ')]))));

const missing = only.length - jobs.length;
if (missing > 0) throw new Error(`${missing} of these names have no picture: ${only.join(', ')}`);
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.shift()(); }));

if (!only.length) for (const [name, size] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180]]) await sharp('public/favicon.svg', { density: 72 * size / 32 }).resize(size).png({ palette: true }).toFile(`public/${name}.png`);
await rm(dir, { recursive: true });
