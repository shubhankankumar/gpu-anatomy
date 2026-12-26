# GPU Anatomy

**[gpuanatomy.pages.dev](https://gpuanatomy.pages.dev)**: NVIDIA GPUs, taken apart.

![RTX 5090 pulled apart, with its memory, CUDA cores and power](public/og/rtx-5090.jpg)

A static catalog of 48 NVIDIA products, from GeForce cards to data center racks. Each page has the
specifications with a source for every figure, a 3D model that comes apart, and a teardown from the whole machine to one
transistor. An independent educational project, not affiliated with NVIDIA.

| Page | What it is |
|---|---|
| [`/gpu/<slug>/`](https://gpuanatomy.pages.dev/gpu/rtx-5090/) | One product: summary, 3D model, specifications, teardown, common questions |
| [`/compare/`](https://gpuanatomy.pages.dev/compare/) | 57 chosen pairs, with what actually differs |
| [`/guides/`](https://gpuanatomy.pages.dev/guides/) | How GPUs work, with tables calculated from the data |
| [`/series/<id>/`](https://gpuanatomy.pages.dev/series/geforce-50/) | One product family in a table, with its comparisons |
| [`/specs/`](https://gpuanatomy.pages.dev/specs/) | Everything in one table |
| [`/about/`](https://gpuanatomy.pages.dev/about/) | Where the figures come from and how they are checked |
| [`/updates/`](https://gpuanatomy.pages.dev/updates/) | What is new, also as [RSS](https://gpuanatomy.pages.dev/feed.xml) |
| [`/legacy/`](https://gpuanatomy.pages.dev/legacy/) | Older and niche GPUs, key facts only |

## Open data

[`gpus.json`](https://gpuanatomy.pages.dev/gpus.json) and [`gpus.csv`](https://gpuanatomy.pages.dev/gpus.csv) hold one record for each
product, under CC BY-SA 4.0 because some figures come from Wikipedia tables. Any product page is also Markdown: `/gpu/rtx-5090.md`.
[`llms.txt`](https://gpuanatomy.pages.dev/llms.txt) lists it all for AI tools.

## All products

Memory and power are the main figures of each page. Other versions, sources and units are in the data files.

<!-- gpus -->
| GPU | Chip | Year | Memory | Bandwidth | Power |
|---|---|---|---|---|---|
| [GeForce RTX 5090](https://gpuanatomy.pages.dev/gpu/rtx-5090/) | GB202 | 2025 | 32 GB GDDR7 | 1,792 GB/s | 575 W |
| [GeForce RTX 5080](https://gpuanatomy.pages.dev/gpu/rtx-5080/) | GB203 | 2025 | 16 GB GDDR7 | 960 GB/s | 360 W |
| [GeForce RTX 5070 Ti](https://gpuanatomy.pages.dev/gpu/rtx-5070-ti/) | GB203 | 2025 | 16 GB GDDR7 | 896 GB/s | 300 W |
| [GeForce RTX 5070](https://gpuanatomy.pages.dev/gpu/rtx-5070/) | GB205 | 2025 | 12 GB GDDR7 | 672 GB/s | 250 W |
| [GeForce RTX 5060 Ti](https://gpuanatomy.pages.dev/gpu/rtx-5060-ti/) | GB206 | 2025 | 8 GB GDDR7 | 448 GB/s | 180 W |
| [GeForce RTX 5060](https://gpuanatomy.pages.dev/gpu/rtx-5060/) | GB206 | 2025 | 8 GB GDDR7 | 448 GB/s | 145 W |
| [GeForce RTX 5050](https://gpuanatomy.pages.dev/gpu/rtx-5050/) | GB207 | 2025 | 8 GB GDDR6 | 320 GB/s | 130 W |
| [GeForce RTX 5090 Laptop GPU](https://gpuanatomy.pages.dev/gpu/rtx-5090-laptop/) | GB203 | 2025 | 24 GB GDDR7 | 896 GB/s | 150 W |
| [GeForce RTX 5080 Laptop GPU](https://gpuanatomy.pages.dev/gpu/rtx-5080-laptop/) | GB203 | 2025 | 16 GB GDDR7 | 896 GB/s | 150 W |
| [GeForce RTX 5070 Ti Laptop GPU](https://gpuanatomy.pages.dev/gpu/rtx-5070-ti-laptop/) | GB205 | 2025 | 12 GB GDDR7 | 672 GB/s | 115 W |
| [GeForce RTX 5070 Laptop GPU](https://gpuanatomy.pages.dev/gpu/rtx-5070-laptop/) | GB206 | 2025 | 8 GB GDDR7 | 384 GB/s | 100 W |
| [GeForce RTX 5060 Laptop GPU](https://gpuanatomy.pages.dev/gpu/rtx-5060-laptop/) | GB206 | 2025 | 8 GB GDDR7 | 384 GB/s | 100 W |
| [GeForce RTX 5050 Laptop GPU](https://gpuanatomy.pages.dev/gpu/rtx-5050-laptop/) | GB207 | 2025 | 8 GB GDDR7 | 384 GB/s | 100 W |
| [GeForce RTX 4090](https://gpuanatomy.pages.dev/gpu/rtx-4090/) | AD102 | 2022 | 24 GB GDDR6X | 1,008 GB/s | 450 W |
| [GeForce RTX 4080 SUPER](https://gpuanatomy.pages.dev/gpu/rtx-4080-super/) | AD103 | 2024 | 16 GB GDDR6X | 736 GB/s | 320 W |
| [GeForce RTX 4080](https://gpuanatomy.pages.dev/gpu/rtx-4080/) | AD103 | 2022 | 16 GB GDDR6X | 717 GB/s | 320 W |
| [GeForce RTX 4070 Ti SUPER](https://gpuanatomy.pages.dev/gpu/rtx-4070-ti-super/) | AD103 | 2024 | 16 GB GDDR6X | 672 GB/s | 285 W |
| [GeForce RTX 4070 Ti](https://gpuanatomy.pages.dev/gpu/rtx-4070-ti/) | AD104 | 2023 | 12 GB GDDR6X | 504 GB/s | 285 W |
| [GeForce RTX 4070 SUPER](https://gpuanatomy.pages.dev/gpu/rtx-4070-super/) | AD104 | 2024 | 12 GB GDDR6X | 504 GB/s | 220 W |
| [GeForce RTX 4070](https://gpuanatomy.pages.dev/gpu/rtx-4070/) | AD104 | 2023 | 12 GB GDDR6X | 504 GB/s | 200 W |
| [GeForce RTX 4060 Ti](https://gpuanatomy.pages.dev/gpu/rtx-4060-ti/) | AD106 | 2023 | 8 GB GDDR6 | 288 GB/s | 160 W |
| [GeForce RTX 4060](https://gpuanatomy.pages.dev/gpu/rtx-4060/) | AD107 | 2023 | 8 GB GDDR6 | 272 GB/s | 115 W |
| [GeForce RTX 3090](https://gpuanatomy.pages.dev/gpu/rtx-3090/) | GA102 | 2020 | 24 GB GDDR6X | 936 GB/s | 350 W |
| [GeForce RTX 3080](https://gpuanatomy.pages.dev/gpu/rtx-3080/) | GA102 | 2020 | 10 GB GDDR6X | 760 GB/s | 320 W |
| [GeForce RTX 3070](https://gpuanatomy.pages.dev/gpu/rtx-3070/) | GA104 | 2020 | 8 GB GDDR6 | 448 GB/s | 220 W |
| [GeForce RTX 3060](https://gpuanatomy.pages.dev/gpu/rtx-3060/) | GA106 | 2021 | 12 GB GDDR6 | 360 GB/s | 170 W |
| [RTX PRO 6000 Blackwell](https://gpuanatomy.pages.dev/gpu/rtx-pro-6000-blackwell/) | GB202 | 2025 | 96 GB GDDR7 | 1,792 GB/s | 600 W |
| [RTX PRO 5000 Blackwell](https://gpuanatomy.pages.dev/gpu/rtx-pro-5000-blackwell/) | GB202 | 2025 | 48 GB GDDR7 | 1,344 GB/s | 300 W |
| [RTX PRO 4500 Blackwell](https://gpuanatomy.pages.dev/gpu/rtx-pro-4500-blackwell/) | GB203 | 2025 | 32 GB GDDR7 | 896 GB/s | 200 W |
| [RTX PRO 4000 Blackwell](https://gpuanatomy.pages.dev/gpu/rtx-pro-4000-blackwell/) | GB203 | 2025 | 24 GB GDDR7 | 672 GB/s | 140 W |
| [RTX PRO 2000 Blackwell](https://gpuanatomy.pages.dev/gpu/rtx-pro-2000-blackwell/) | GB206 | 2025 | 16 GB GDDR7 | 288 GB/s | 70 W |
| [RTX 6000 Ada Generation](https://gpuanatomy.pages.dev/gpu/rtx-6000-ada/) | AD102 | 2022 | 48 GB GDDR6 | 960 GB/s | 300 W |
| [RTX 5000 Ada Generation](https://gpuanatomy.pages.dev/gpu/rtx-5000-ada/) | AD102 | 2023 | 32 GB GDDR6 | 576 GB/s | 250 W |
| [RTX 4500 Ada Generation](https://gpuanatomy.pages.dev/gpu/rtx-4500-ada/) | AD103 | 2023 | 24 GB GDDR6 | 432 GB/s | 210 W |
| [RTX 4000 Ada Generation](https://gpuanatomy.pages.dev/gpu/rtx-4000-ada/) | AD104 | 2023 | 20 GB GDDR6 | 360 GB/s | 130 W |
| [RTX 2000 Ada Generation](https://gpuanatomy.pages.dev/gpu/rtx-2000-ada/) | AD107 | 2024 | 16 GB GDDR6 | 224 GB/s | 70 W |
| [Rubin GPU](https://gpuanatomy.pages.dev/gpu/rubin/) | Rubin | 2026 | 288 GB HBM4 | 22,000 GB/s | Not listed |
| [GB200 NVL72](https://gpuanatomy.pages.dev/gpu/gb200-nvl72/) | Grace + 2 × Blackwell | 2024 | 13,400 GB HBM3E | 576,000 GB/s | Not listed |
| [B300 Blackwell Ultra](https://gpuanatomy.pages.dev/gpu/b300/) | GB110 | 2025 | 288 GB HBM3E | 8,000 GB/s | 1,400 W |
| [B200 Tensor Core GPU](https://gpuanatomy.pages.dev/gpu/b200/) | GB100 | 2024 | 180 GB HBM3E | 8,000 GB/s | 1,000 W |
| [H200 Tensor Core GPU](https://gpuanatomy.pages.dev/gpu/h200/) | GH100 | 2024 | 141 GB HBM3E | 4,800 GB/s | 700 W |
| [H100 Tensor Core GPU](https://gpuanatomy.pages.dev/gpu/h100/) | GH100 | 2022 | 80 GB HBM3 | 3,350 GB/s | 700 W |
| [A100 Tensor Core GPU](https://gpuanatomy.pages.dev/gpu/a100/) | GA100 | 2020 | 80 GB HBM2E | 2,039 GB/s | 400 W |
| [L40S](https://gpuanatomy.pages.dev/gpu/l40s/) | AD102 | 2023 | 48 GB GDDR6 | 864 GB/s | 350 W |
| [L4](https://gpuanatomy.pages.dev/gpu/l4/) | AD104 | 2023 | 24 GB GDDR6 | 300 GB/s | 72 W |
| [DGX Spark](https://gpuanatomy.pages.dev/gpu/dgx-spark/) | GB10 | 2025 | 128 GB LPDDR5X | 273 GB/s | 140 W |
| [Jetson AGX Thor (T5000)](https://gpuanatomy.pages.dev/gpu/jetson-thor/) | Thor | 2025 | 128 GB LPDDR5X | 273 GB/s | 130 W |
| [Jetson AGX Orin 64GB](https://gpuanatomy.pages.dev/gpu/jetson-orin/) | Orin | 2022 | 64 GB LPDDR5 | 204.8 GB/s | 60 W |
<!-- /gpus -->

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

A new product, comparison or guide also needs a social picture: `npm run og -- <name>` for one, or `npm run og` for all. Run `npm run readme` to update the table above, and add a line to `UPDATES` in `src/data/site.js` when readers would notice the change. When you change one page, add its path and the date to `CHANGED` in the same file as `UPDATED`: the sitemap reads it. When facts change, update `UPDATED` in `src/data/site.js`: it is the date shown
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
