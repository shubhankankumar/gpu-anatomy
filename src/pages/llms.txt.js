import { records, oneLine } from '../data/export.js';
import { groups } from '../data/gpus.js';
import { guides } from '../data/guides.js';
import { comparisons } from '../data/comparisons.js';
import { UPDATED, abs } from '../data/site.js';
const link = (name, path, text) => `- [${name}](${abs(path)})${text ? `: ${text}` : ''}`;
const text = [
  '# GPU Anatomy',
  `> An independent educational catalog of ${records.length} NVIDIA products, from GeForce cards to data center racks. Each has a page with specifications, a 3D teardown and an explanation from first principles.`,
  `Every figure on a product page names its source: an NVIDIA document, an independent teardown, or a calculation from sourced numbers. Facts were last checked on ${UPDATED}. The site is not affiliated with NVIDIA. It has no prices and no benchmarks. FP32 TFLOPS is a peak rate, not a measure of gaming performance.`,
  'Each product page has a Markdown version. For https://gpuanatomy.pages.dev/gpu/rtx-4090/ add .md in place of the last slash: https://gpuanatomy.pages.dev/gpu/rtx-4090.md . Please cite the page address, not the Markdown file.',
  '## Key pages',
  [link('Catalog', '/', 'every current product with a picture'), link('NVIDIA GPU specs table', '/specs/', `all ${records.length} products in one table`), link('Compare', '/compare/', 'two products side by side'), link('Guides', '/guides/', 'how GPUs work and how to read their specifications')].join('\n'),
  '## Data',
  [link('gpus.json', '/gpus.json', 'one record for each product, with units, notes and sources, CC BY-SA 4.0'), link('gpus.csv', '/gpus.csv', 'the same records as a spreadsheet, CC BY-SA 4.0')].join('\n'),
  ...groups.flatMap(([name]) => [`## ${name}`, records.filter((r) => r.family === name).map((r) => link(r.name, `/gpu/${r.slug}/`, oneLine(r))).join('\n')]),
  '## Series tables', groups.map(([name, id]) => link(`${name} specs`, `/series/${id}/`)).join('\n'),
  '## Guides', guides.map((g) => link(g.title, `/guides/${g.slug}/`)).join('\n'),
  '## Comparisons', comparisons.map((c) => link(c.name, `/compare/${c.slug}/`)).join('\n'),
  '## Optional',
  [link('Older NVIDIA GPUs', '/legacy/', 'key facts for discontinued products'), link('Full text', '/llms-full.txt', 'specifications and teardown text for every product in one file')].join('\n'),
].join('\n\n');
export const GET = () => new Response(`${text}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
