import { gpus } from '../data/gpus.js';
import { changed, abs } from '../data/site.js';

// Every page file is found here and asked for its own paths, so a new page cannot be forgotten.
const files = import.meta.glob(['./**/*.astro', '!./404.astro'], { eager: true });
const route = (file) => file.slice(1).replace(/(index)?\.astro$/, '').replace(/([^/])$/, '$1/');
const paths = Object.entries(files).flatMap(([file, page]) => (page.getStaticPaths ? page.getStaticPaths().map(({ params }) => route(file).replace(/\[(\w+)\]/g, (_, k) => params[k])) : route(file)));
const pictures = new Map(gpus.map((g) => [`/gpu/${g.slug}/`, [...(g.gallery ?? []).map((p) => `/photos/${p.img}.avif`), `/models/${g.slug}.avif`]]));
const entry = (path) => `<url><loc>${abs(path)}</loc><lastmod>${changed(path)}</lastmod>${(pictures.get(path) ?? []).map((p) => `<image:image><image:loc>${abs(p)}</image:loc></image:image>`).join('')}</url>`;

export const GET = () => new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${paths.sort().map(entry).join('\n')}
</urlset>
`);
