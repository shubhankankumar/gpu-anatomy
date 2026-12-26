# GPU Anatomy

A static catalog of NVIDIA GPUs: photos, sourced specifications, a 3D model that comes apart, and a
teardown from the whole machine to one transistor. Older and niche GPUs are in a short table at `/legacy/`.

    npm install
    npm run dev      # http://localhost:4321
    npm test         # checks figures, die maps, 3D scenes, sources and photos
    npm run build    # writes dist/

To add a graphics card, add a row to `src/data/cards.js` (chips are in `chips.js`). For a server or module, add an entry to
`src/data/systems.js`. An older GPU is one row in `src/data/legacy.js`. List photos in `src/data/galleries.js` and put them in
`public/photos/` (`name.avif` up to 1600 px wide, `name-m.avif` at 900 and `name-t.avif` at 480) with author, licence and page in `src/data/photos.json`.
Every fact needs a `src` key from `src/data/sources.js`, or a `kind` when it is calculated, seen in a photo or an estimate.
The 3D models are plain data in `src/three/scenes.js`, drawn by `src/three/viewer.js`. Each product also needs a picture of its
model at `public/models/<slug>.avif` (960 x 600, pulled apart) and `<slug>-t.avif` (600 x 375, put together), both with a
transparent background; a screenshot of the viewer is enough. Set `modelCover` when a photo should not be the catalog picture.
Layers that are the same on every chip live in `src/data/shared-layers.js`.

## Speed and security

- Fonts are downloaded at build time and served from the site, so a page loads nothing from other companies. The first build needs an internet connection.
- `astro.config.mjs` sets the content security policy. Inline `style="..."` attributes and outside scripts are blocked: put styles in `main.css`.
- `public/_headers` holds the headers a page cannot set for itself. `npm run dev` and `npm run preview` send them too. Netlify and Cloudflare Pages read this file; other hosts need the same values in their own settings.
- The 3D view starts on hover, tap or focus, and frees its graphics memory when the reader is more than a screen away or leaves the tab for a minute.
