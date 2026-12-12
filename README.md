# EVER website preview

EVER is the Luxury Escapes of diving. Divers book a ready-made, high-end dive trip in one go, flights included, with no waiting for a quote.

This repository is a read-only preview of the EVER website, published with GitHub Pages so it can be viewed in any browser:

- **Live site:** https://rachel28042000.github.io/ever-preview/
- **Earlier designs:** https://rachel28042000.github.io/ever-preview/designs/

It holds only the site files. Source code, plans and notes live in the private EVER repository.

## What's here

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/` | The current website (v2.9) |
| `img/`, `fonts/` | Photos and fonts, shared by the site and the earlier designs |
| `src/globe.js` | Source for the 3D globe |
| `designs/` | Earlier designs, one folder each, linked from `designs/index.html` |

## Rebuilding the globe

The globe is three.js, bundled into `js/globe.bundle.js` from `src/globe.js`:

```
npx esbuild src/globe.js --bundle --format=iife --minify --outfile=js/globe.bundle.js
```

It needs `three@0.170.0` and `esbuild` installed.

## Licence

All rights reserved. See [LICENSE](LICENSE).
