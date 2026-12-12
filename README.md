# EVER website preview

A read-only copy of the EVER website, published with GitHub Pages so it can be checked in a real browser before changes go further. It holds only the site files (HTML, CSS, JavaScript, fonts and images). Source code, notes and plans live in the private EVER repository.

## Rebuilding the globe

The globe is three.js, bundled into `js/globe.bundle.js` from `src/globe.js`:

```
npx esbuild src/globe.js --bundle --format=iife --minify --outfile=js/globe.bundle.js
```

It needs `three@0.170.0` and `esbuild` installed.

## Design previews

Earlier EVER designs live in `designs/`, one folder each, with `designs/index.html` linking them all. They share the images, fonts and scripts at the root, and are kept as they were saved, apart from leaving out personal details.
