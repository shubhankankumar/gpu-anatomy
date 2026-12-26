// Machine-readable output: one flat record per product, and Markdown versions of the pages.
import { gpus } from './gpus.js';
import { sources, kinds } from './sources.js';
import { summary, questions } from './summary.js';
import { UPDATED, abs } from './site.js';

export const LICENSE = 'https://creativecommons.org/licenses/by-sa/4.0/';
export const num = (x) => x.toLocaleString('en-US');

// key, column heading, unit, what it means
export const fields = [
  ['slug', 'Slug', null, 'Identifier used in page addresses'],
  ['name', 'GPU', null, 'Product name'],
  ['url', 'Page', null, 'Product page with photographs, teardown and a source for each figure'],
  ['family', 'Family', null, 'Product family on this site'],
  ['chip', 'Chip', null, 'Name of the GPU chip or superchip'],
  ['architecture', 'Architecture', null, 'NVIDIA GPU architecture'],
  ['year', 'Year', null, 'Year of release or announcement'],
  ['cuda_cores', 'CUDA cores', null, 'Active CUDA cores'],
  ['memory_gb', 'Memory', 'GB', 'Memory capacity. The smaller size where memory_note lists two'],
  ['memory_note', 'Memory note', null, 'Other memory sizes, or whether the memory is shared or belongs to a whole rack'],
  ['memory_type', 'Memory type', null, 'Memory technology'],
  ['memory_bus_bits', 'Bus', 'bit', 'Width of the memory bus'],
  ['memory_bandwidth_gb_s', 'Bandwidth', 'GB/s', 'Peak memory bandwidth'],
  ['fp32_tflops', 'FP32', 'TFLOPS', 'Peak 32-bit floating-point throughput. It is not a measure of gaming performance'],
  ['power_w', 'Power', 'W', 'Rated power. The upper limit where the product has a range'],
  ['transistors_billion', 'Transistors', 'billion', 'Transistors in the GPU, across all its dies'],
  ['die_mm2', 'Die size', 'mm²', 'Area of the full GPU die'],
  ['notes', 'Notes', null, 'What the figures cover, and any limits'],
  ['sources', 'Sources', null, 'Documents the specification comes from'],
];

// Limits that the specification rows state in a heading or in another row.
const extra = {
  'gb200-nvl72': 'Every figure covers the whole rack of 72 GPUs, not one GPU.',
  rubin: 'Press reports give a bandwidth of 19.2 TB/s.',
  h200: 'Core count and throughput are for the SXM module. The NVL card is limited to 600 W.',
  a100: 'Memory and power are for the SXM4 module with 80 GB. PCIe cards are limited to 250 W or 300 W.',
  h100: 'Cores, memory, throughput and power are for the SXM5 module.',
  'dgx-spark': 'Power is for the chip. The power supply is rated at 240 W.',
};

const record = (g) => {
  const rows = new Map(g.specs.flatMap(([, r]) => r).reverse()); // reversed, so the first row with a name wins
  const cell = (...keys) => rows.get(keys.find((k) => rows.has(k))) ?? '';
  const find = (text, re) => text.match(re)?.[1] ?? null;
  const n = (text) => (text === null ? null : Number(text.replaceAll(',', '')));
  // Terabytes become gigabytes at 1,000 to 1, as NVIDIA counts them.
  const giga = (text, unit) => { const m = text.match(new RegExp(`([\\d.,]+) ([GT])${unit}`)); return m && +(n(m[1]) * (m[2] === 'T' ? 1000 : 1)).toFixed(1); };
  const memory = cell('Capacity', 'GPU memory', 'Memory'), bandwidth = cell('Bandwidth', 'GPU memory');
  const power = cell('Board power', 'Graphics power', 'GPU power', 'Maximum power', 'Power', 'Power, SXM', 'Chip power');
  const range = power.match(/^(\d+) to (\d+) W/), sizes = memory.match(/^\d+ GB or \d+ GB/);
  const transistors = cell('Transistors');
  return {
    slug: g.slug, name: g.name, url: abs(`/gpu/${g.slug}/`), family: g.group, chip: g.chip,
    architecture: cell('Architecture') || find(cell('GPU', 'GPUs'), /(Blackwell|Ampere)$/) || g.layers.flatMap((l) => l.facts).find((f) => f.k === 'Architecture').v,
    year: g.year,
    cuda_cores: n(find(cell('CUDA cores'), /^([\d,]+)/) ?? find(cell('GPU'), /^([\d,]+) CUDA cores/)),
    memory_gb: giga(memory, 'B\\b(?!/)'),
    memory_note: sizes ? `Sold with ${sizes[0]}` : /shared/.test(memory) ? 'Shared by the CPU and the GPU' : g.slug === 'gb200-nvl72' ? 'Total for 72 GPUs' : null,
    memory_type: find(memory, /((?:GDDR|HBM|LPDDR)\w+)/),
    memory_bus_bits: n(find(cell('Bus'), /^([\d,]+)-bit/)),
    memory_bandwidth_gb_s: giga(bandwidth, 'B/s'),
    fp32_tflops: n(find(cell('FP32', 'FP32 and FP16'), /^([\d.,]+) TFLOPS/)),
    power_w: n(range?.[2] ?? find(power, /([\d,]+) W/)),
    transistors_billion: n(find(transistors, /^([\d.]+) billion/)),
    die_mm2: n(find(cell('Die size'), /^([\d.]+) mm²/)),
    notes: [
      range && `Power can be set from ${range[1]} to ${range[2]} W.`, /^Up to/.test(power) && 'Power is an upper limit.',
      /^Up to/.test(bandwidth) && 'Bandwidth is an upper limit.', /2 dies/.test(transistors) && 'Transistors are counted across two dies.', extra[g.slug],
    ].filter(Boolean).join(' ') || null,
    sources: [...new Set(g.specs.flatMap(([, r]) => r.map((x) => x[2])))].filter((s) => sources[s]).map((s) => ({ name: sources[s].name, url: sources[s].url })),
  };
};
export const records = gpus.map(record);

export const dataset = {
  name: 'NVIDIA GPU specifications',
  description: `Specifications of ${records.length} NVIDIA products: chip, architecture, year, CUDA cores, memory size, type, bus and bandwidth, FP32 throughput, power, transistors and die size. It covers GeForce RTX 30, 40 and 50, RTX workstation cards, data center GPUs, DGX Spark and Jetson modules.`,
};

export const toJson = () => JSON.stringify({
  ...dataset, url: abs('/specs/'), updated: UPDATED, license: LICENSE, license_name: 'CC BY-SA 4.0',
  attribution: `GPU Anatomy, ${abs('/specs/')}. Some figures come from Wikipedia, “List of Nvidia graphics processing units”.`,
  null_means: 'We have no published figure to list. Estimates on the product pages are left out.',
  fields: Object.fromEntries(fields.map(([k, , unit, text]) => [k, unit ? { unit, description: text } : { description: text }])),
  count: records.length, gpus: records,
}, null, 2);

export const toCsv = () => [fields.map(([k]) => k), ...records.map((r) => fields.map(([k]) => (k === 'sources' ? r.sources.map((s) => s.url).join(' ') : r[k] ?? '')))]
  .map((row) => row.map((v) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v)).join(',')).join('\r\n') + '\r\n';

export const oneLine = (r) => [
  `${r.chip}${r.chip === r.architecture ? '' : `, ${r.architecture}`}, ${r.year}`,
  r.cuda_cores && `${num(r.cuda_cores)} CUDA cores`,
  `${num(r.memory_gb)} GB ${r.memory_type}${r.memory_note ? ` (${r.memory_note[0].toLowerCase()}${r.memory_note.slice(1)})` : ''}`,
  `${num(r.memory_bandwidth_gb_s)} GB/s`, r.fp32_tflops && `${num(r.fp32_tflops)} TFLOPS FP32`, r.power_w && `${num(r.power_w)} W`,
  r.transistors_billion && `${r.transistors_billion} billion transistors`, r.die_mm2 && `${r.die_mm2} mm² die`,
].filter(Boolean).join(', ') + `.${r.notes ? ` ${r.notes}` : ''}`;

export const readmeTable = () => ['| GPU | Chip | Year | Memory | Bandwidth | Power |', '|---|---|---|---|---|---|',
  ...records.map((r) => `| [${r.name}](${r.url}) | ${r.chip} | ${r.year} | ${num(r.memory_gb)} GB ${r.memory_type} | ${num(r.memory_bandwidth_gb_s)} GB/s | ${r.power_w ? `${num(r.power_w)} W` : 'Not listed'} |`)].join('\n');

// Handles only the tags that the page texts use. export.test.js fails if a new one appears.
export const toMarkdown = (html) => html
  .replace(/<ol>(.*?)<\/ol>/gs, (_, list) => { let i = 0; return `\n\n${list.trim().replace(/\s*<li>(.*?)<\/li>/gs, (_m, t) => `${++i}. ${t.trim()}\n`)}\n`; })
  .replace(/<\/?strong>/g, '**').replace(/<\/?em>/g, '*')
  .replace(/<sup>(.*?)<\/sup>/g, (_, t) => (t.length > 1 ? `^(${t})` : `^${t}`)).replace(/<sub>(.*?)<\/sub>/g, '_$1')
  .replace(/<\/?p>/g, '\n\n').replace(/\n{3,}/g, '\n\n').trim();

const label = (src, kind) => sources[src]?.name ?? kinds[kind] ?? '';
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');
const specTables = (g, level) => g.specs.map(([group, rows]) => `${level} ${group}\n\n${table(['Item', 'Value', 'Source'], rows.map(([k, v, s]) => [k, v, label(s, s)]))}`).join('\n\n');
const layerParts = (l) => [toMarkdown(l.lead), ...toMarkdown(l.body).split('\n\n')];

export const gpuMarkdown = (g) => {
  const used = new Set([...g.specs.flatMap(([, r]) => r.map((x) => x[2])), ...g.layers.flatMap((l) => l.facts.map((f) => f.src))]);
  return `${[
    `# ${g.name}`, `> ${g.tagline}`,
    summary(g), `- Canonical page: ${abs(`/gpu/${g.slug}/`)}\n- Publisher: GPU Anatomy, an independent educational project, not affiliated with NVIDIA\n- Facts last checked: ${UPDATED}`,
    '## Specifications', specTables(g, '###'), '## Teardown',
    ...g.layers.flatMap((l) => [
      `### ${l.title}${l.scale ? ` (${l.scale})` : ''}`, ...layerParts(l),
      ...(l.diagram === 'hotspots' ? [g.hotspots.map((h, i) => `${i + 1}. **${h.t}**: ${h.d}`).join('\n')] : []),
      ...(l.facts.length ? [table(['Fact', 'Value', 'Source'], l.facts.map((f) => [f.k, f.v, label(f.src, f.kind)]))] : []),
      ...l.deeper.flatMap((d) => [`#### ${d.q}`, toMarkdown(d.a)]),
    ]),
    '## Common questions', ...questions(g).flatMap(({ q, a }) => [`### ${q}`, a]),
    '## Sources', Object.entries(sources).filter(([k]) => used.has(k)).map(([, s]) => `- [${s.name}](${s.url}) (${kinds[s.kind].toLowerCase()})`).join('\n'),
  ].join('\n\n')}\n`;
};

// Many products share explanations word for word, so each one is printed only the first time.
export const allMarkdown = () => {
  const seen = new Set(), fresh = (parts) => parts.filter((p) => !seen.has(p) && seen.add(p));
  return gpus.map((g) => [
    `## ${g.name}`, `${g.tagline} ${summary(g)}`, `Page: ${abs(`/gpu/${g.slug}/`)}`, specTables(g, '###'),
    ...g.layers.flatMap((l) => {
      const parts = [...fresh(layerParts(l)), ...l.deeper.flatMap((d) => { const a = fresh([toMarkdown(d.a)]); return a.length ? [`#### ${d.q}`, ...a] : []; })];
      return parts.length ? [`### ${l.title}`, ...parts] : [];
    }),
  ].join('\n\n')).join('\n\n');
};
