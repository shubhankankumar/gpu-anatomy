import { readFileSync } from 'node:fs';
import { defineConfig, fontProviders } from 'astro/config';
import { SITE } from './src/data/site.js';

// Fonts are fetched once, when the site is built, and served from the site itself.
const font = (name, cssVariable, weights, fallbacks) => ({ provider: fontProviders.google(), name, cssVariable, weights, styles: ['normal'], subsets: ['latin'], fallbacks });

// `npm run dev` and `npm run preview` send the same security headers as the real host: the /* block of public/_headers.
const headers = Object.fromEntries(readFileSync(new URL('./public/_headers', import.meta.url), 'utf8').split(/^\//m)[1].split(/\r?\n/).slice(1).filter((l) => l.trim()).map((l) => l.trim().split(/:\s*(.*)/, 2)));

export default defineConfig({
  site: SITE,
  server: { headers },
  devToolbar: { enabled: false },
  build: { assets: 'assets', inlineStylesheets: 'always' },
  fonts: [font('Chakra Petch', '--font-display', [600], ['sans-serif']), font('IBM Plex Sans', '--font-body', [400, 500], ['sans-serif']), font('IBM Plex Mono', '--font-outlier', [500], ['monospace'])],
  // The browser refuses anything that is not listed here. Headers that a page cannot set for itself are in public/_headers.
  security: { csp: { directives: ["default-src 'none'", "img-src 'self'", "font-src 'self'", "connect-src 'self'", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'", "object-src 'none'", "require-trusted-types-for 'script'"] } },
  vite: { environments: { client: { build: { rollupOptions: { output: { entryFileNames: 'assets/[hash].js', chunkFileNames: 'assets/[hash].js' } } } } } },
});
