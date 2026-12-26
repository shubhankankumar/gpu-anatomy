// The one place that knows where the site lives. UPDATED is the date the facts were last checked: change it when content changes, not on every deploy.
export const SITE = 'https://gpuanatomy.pages.dev';
export const NAME = 'GPU Anatomy';
export const REPO = 'https://github.com/shubhankankumar/gpu-anatomy';
export const UPDATED = '2026-12-27';
export const PUBLISHED = '2026-12-27'; // first publication
// Pages whose own content changed after PUBLISHED: '/gpu/rtx-5090/': '2027-01-15'.
export const CHANGED = {};
export const changed = (path) => CHANGED[path] ?? PUBLISHED;
// What readers would notice, newest first. Real changes only: shown at /updates/ and in the RSS feed.
export const UPDATES = [
  { id: 'rtx-30-and-a100', date: '2026-12-27', title: 'Full pages for the RTX 3060, 3070, 3080, 3090 and the A100', text: 'Five Ampere GPUs now have a 3D model, sourced specifications and a teardown. New comparisons set them against the cards that followed, a new guide lists every GPU by memory size, and a calculator shows which GPUs can hold a language model.',
    links: [['/series/geforce-30/', 'RTX 30 series'], ['/gpu/a100/', 'NVIDIA A100'], ['/guides/nvidia-gpus-by-vram/', 'NVIDIA GPUs by VRAM'], ['/guides/gpu-memory-for-language-models/', 'Will this model fit?']] },
  { id: 'first-version', date: '2026-12-27', title: 'GPU Anatomy is online', text: 'The first version, with 43 NVIDIA products taken apart, side-by-side comparisons, guides and open data.', links: [['/', 'Catalog'], ['/specs/', 'All specifications']] },
];
export const abs = (path) => new URL(path, SITE).href;
