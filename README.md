# EVER website preview

EVER is the Luxury Escapes of diving. Divers book a ready-made, high-end dive trip in one go, with or without flights, with no waiting for a quote.

*Live it, love it, dive it.*

This repository is a read-only preview of the EVER website, published with GitHub Pages so it can be viewed in any browser:

- **Live site:** https://rachel28042000.github.io/ever-preview/
- **Every earlier version:** https://rachel28042000.github.io/ever-preview/designs/
- **Spatial and motion system:** [docs/spatial-system.md](docs/spatial-system.md), a study of how the site uses space, type, shape and motion, with links to every version and to the two benchmark sites

The site is the latest working design, not a final look. The design direction for the brand world is not set yet and is still very much a work in progress.

It holds the site files and the spatial and motion study. Plans and notes live in the private EVER repository.

## What's here

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/` | The current website (v2.9) |
| `img/`, `fonts/` | Photos and fonts, shared by the site and the earlier designs |
| `src/globe.js` | Source for the 3D globe |
| `designs/` | Every earlier version and direction, one folder each, listed with dates on `designs/index.html` |
| `docs/spatial-system.md` | The spatial and motion system |

## Rebuilding the globe

The globe is three.js, bundled into `js/globe.bundle.js` from `src/globe.js`:

```
npx esbuild src/globe.js --bundle --format=iife --minify --outfile=js/globe.bundle.js
```

It needs `three@0.170.0` and `esbuild` installed.

## Licence

All rights reserved. See [LICENSE](LICENSE).
