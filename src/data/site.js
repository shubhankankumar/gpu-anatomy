// The one place that knows where the site lives. UPDATED is the date the facts were last checked: change it when content changes, not on every deploy.
export const SITE = 'https://gpuanatomy.pages.dev';
export const NAME = 'GPU Anatomy';
export const REPO = 'https://github.com/shubhankankumar/gpu-anatomy';
export const UPDATED = '2026-12-27';
export const PUBLISHED = '2026-12-27'; // first publication
// Pages whose own content changed after PUBLISHED: '/gpu/rtx-5090/': '2027-01-15'.
export const CHANGED = {};
export const changed = (path) => CHANGED[path] ?? PUBLISHED;
export const abs = (path) => new URL(path, SITE).href;
