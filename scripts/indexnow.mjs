// Tells Bing, Yandex and the other IndexNow search engines about every page in the live sitemap. Run after a deploy that changed content: `npm run indexnow`.
import { readdirSync } from 'node:fs';
import { SITE } from '../src/data/site.js';

// The key is public by design: serving the file proves that we own the site.
const key = readdirSync('public').find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, -4);
const read = async (path) => {
  const r = await fetch(`${SITE}${path}`);
  if (!r.ok) throw new Error(`${path} answered ${r.status}. Is the site deployed?`);
  return r.text();
};
if ((await read(`/${key}.txt`)).trim() !== key) throw new Error('The live key file is wrong.');
const urlList = [...(await read('/sitemap.xml')).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
if (!urlList.length) throw new Error('The live sitemap is empty.');
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList }),
});
console.log(`${urlList.length} pages sent: ${res.status} ${await res.text()}`);
if (!res.ok) process.exitCode = 1;
