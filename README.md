# GPU Anatomy

**[gpuanatomy.pages.dev](https://gpuanatomy.pages.dev)**: NVIDIA GPUs, taken apart.

![RTX 5090 pulled apart, with its memory, CUDA cores and power](public/og/rtx-5090.jpg)

A static catalog of 43 NVIDIA products, from GeForce cards to data center racks. Each page has the
specifications with a source for every figure, a 3D model that comes apart, and a teardown from the whole machine to one
transistor. An independent educational project, not affiliated with NVIDIA.

| Page | What it is |
|---|---|
| [`/gpu/<slug>/`](https://gpuanatomy.pages.dev/gpu/rtx-5090/) | One product: summary, 3D model, specifications, teardown, common questions |
| [`/compare/`](https://gpuanatomy.pages.dev/compare/) | 49 chosen pairs, with what actually differs |
| [`/guides/`](https://gpuanatomy.pages.dev/guides/) | How GPUs work, with tables calculated from the data |
| [`/series/<id>/`](https://gpuanatomy.pages.dev/series/geforce-50/) | One product family in a table, with its comparisons |
| [`/specs/`](https://gpuanatomy.pages.dev/specs/) | Everything in one table |
| [`/legacy/`](https://gpuanatomy.pages.dev/legacy/) | Older and niche GPUs, key facts only |

## Open data

[`gpus.json`](https://gpuanatomy.pages.dev/gpus.json) and [`gpus.csv`](https://gpuanatomy.pages.dev/gpus.csv) hold one record for each
product, under CC BY-SA 4.0 because some figures come from Wikipedia tables. Any product page is also Markdown: `/gpu/rtx-5090.md`.
[`llms.txt`](https://gpuanatomy.pages.dev/llms.txt) lists it all for AI tools.

## Run it

    npm ci
    npm run dev      # http://localhost:4321
    npm run build    # writes dist/
    npm test         # build first: seo.test.js checks the pages in dist/

## Add or change a GPU

To add a graphics card, add a row to `src/data/cards.js` (chips are in `chips.js`). For a server or module, add an entry to
`src/data/systems.js`. An older GPU is one row in `src/data/legacy.js`. List photos in `src/data/galleries.js` and put them in
`public/photos/` (`name.avif` up to 1600 px wide, `name-m.avif` at 900 and `name-t.avif` at 480) with author, licence and page in `src/data/photos.json`.
Every fact needs a `src` key from `src/data/sources.js`, or a `kind` when it is calculated, seen in a photo or an estimate.
The 3D models are plain data in `src/three/scenes.js`, drawn by `src/three/viewer.js`. Each product also needs a picture of its
model at `public/models/<slug>.avif` (960 x 600, pulled apart) and `<slug>-t.avif` (600 x 375, put together), both with a
transparent background; a screenshot of the viewer is enough. Set `modelCover` when a photo should not be the catalog picture.
Layers that are the same on every chip live in `src/data/shared-layers.js`.

A new product, comparison or guide also needs a social picture: `npm run og`. When you change one page, add its path and the date to `CHANGED` in the same file as `UPDATED`: the sitemap reads it. When facts change, update `UPDATED` in `src/data/site.js`: it is the date shown
to readers and search engines. A comparison is an entry in `src/data/comparisons.js`, a guide one in `src/data/guides.js`. Keep comparisons
to pairs people ask about, with something to say about each: bulk pages count as spam to search engines.

## Publish

    npm run build && npm test
    npx wrangler@4.176.0 pages deploy dist --project-name gpuanatomy --branch main
    npm run indexnow   # tells Bing, Yandex and others which pages to read again

The sitemap finds new pages by itself. Google does not use IndexNow: it reads the sitemap named in `robots.txt`.

## Speed and security

- Fonts are downloaded at build time and served from the site, so a page loads nothing from other companies. The first build needs an internet connection.
- `astro.config.mjs` sets the content security policy. Inline `style="..."` attributes and outside scripts are blocked: put styles in `main.css`.
- `public/_headers` holds the headers a page cannot set for itself. `npm run dev` and `npm run preview` send them too. Netlify and Cloudflare Pages read this file; other hosts need the same values in their own settings.
- Pictures and data files may be used by other sites. Everything else stays same-origin.
- The 3D view starts on hover, tap or focus, and frees its graphics memory when the reader is more than a screen away or leaves the tab for a minute.

## Credits

Photographs are openly licensed. Author, licence and source page of each are in `src/data/photos.json` and on the page that shows it.
