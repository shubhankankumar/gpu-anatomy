// The one place that knows where the site lives. UPDATED is the date the facts were last checked: change it when content changes, not on every deploy.
export const SITE = 'https://gpuanatomy.pages.dev';
export const NAME = 'GPU Anatomy';
export const REPO = 'https://github.com/shubhankankumar/gpu-anatomy';
export const UPDATED = '2026-12-27';
export const abs = (path) => new URL(path, SITE).href;
