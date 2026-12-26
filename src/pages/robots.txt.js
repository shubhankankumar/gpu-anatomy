import { abs } from '../data/site.js';
// Everyone is welcome, search engines and AI crawlers alike.
export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
