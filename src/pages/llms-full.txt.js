import { allMarkdown, records } from '../data/export.js';
import { UPDATED, abs } from '../data/site.js';
const head = `# GPU Anatomy: full text

> Specifications and teardown text for ${records.length} NVIDIA products, from an independent educational site. Facts last checked: ${UPDATED}.

Text shared by several products appears once, under the first product that uses it. The complete text of one product, with the source of each fact, is at ${abs('/gpu/<slug>.md').replace('%3Cslug%3E', '<slug>')}. The figures as data: ${abs('/gpus.json')}. FP32 TFLOPS is a peak rate, not a measure of gaming performance.

`;
export const GET = () => new Response(`${head}${allMarkdown()}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
