# SAR Processing Explained

A small, single-page educational website that presents how a Synthetic Aperture Radar (SAR) raw echo matrix is converted into a focused image, using the five-stage range-Doppler processing chain. Fully static: no backend, no build step, no framework.

## What's inside

- `index.html` — the single page
- `css/styles.css` — all styling (responsive from 360 px mobile to desktop)
- `js/content.js` — all text content, LaTeX source strings, and reference URLs (content is data, not markup)
- `js/animations.js` — the six HTML5 Canvas 2D animations (hero, echo matrix, chirp/matched filter, RCMC, synthetic aperture, speckle/multilook)
- `js/main.js` — page bootstrap, step navigation, progress bar, scroll reveals, KaTeX rendering
- `.github/workflows/pages.yml` — optional artifact-based GitHub Pages deployment

Formulas are rendered with [KaTeX](https://katex.org/) loaded from the jsDelivr CDN. Animations respect `prefers-reduced-motion` by rendering a static end state. All asset paths are relative, so the site works under a GitHub Pages project subpath.

## Run locally

Any static file server works:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Deploy on GitHub Pages

### Option 1: Deploy from a branch

1. Push this repository to GitHub.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose the `main` branch and the `/ (root)` folder.
4. Wait a minute, then open the site at `https://<username>.github.io/<repo-name>/`.

### Option 2: Deploy with GitHub Actions

The included workflow `.github/workflows/pages.yml` deploys the repository contents as a Pages artifact on every push to `main`.

1. Push this repository to GitHub.
2. In **Settings → Pages**, under **Build and deployment**, select **GitHub Actions**.
3. Push to `main` (or re-run the "Deploy to GitHub Pages" workflow from the **Actions** tab). The site appears at `https://<username>.github.io/<repo-name>/`.

## Editing content

Edit `js/content.js`: every heading, paragraph, analogy, LaTeX string, table row, and reference link lives there. No other file needs to change for content edits.
