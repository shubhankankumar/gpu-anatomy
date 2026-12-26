import { UPDATES, NAME, abs } from '../data/site.js';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const GET = () => new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${NAME}</title><link>${abs('/updates/')}</link><description>New GPU pages, comparisons, guides and corrections.</description><language>en</language>
<atom:link href="${abs('/feed.xml')}" rel="self" type="application/rss+xml"/>
${UPDATES.map((u) => `<item><title>${esc(u.title)}</title><link>${abs(`/updates/#${u.id}`)}</link><guid>${abs(`/updates/#${u.id}`)}</guid><pubDate>${new Date(u.date).toUTCString()}</pubDate><description>${esc(u.text)}</description></item>`).join('\n')}
</channel></rss>
`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
