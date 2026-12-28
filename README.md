# WiznAlgo Portfolio

An independently implemented static portfolio website for WiznAlgo. The visual direction takes inspiration from the **Architectural Editorial Studio** approach in [RyHarJr/portofoliov2](https://github.com/RyHarJr/portofoliov2): large condensed display type, mono metadata rails, restrained accent color, a light editorial gallery, and a dark studio band. No source code or assets from that repository are copied into this project.

## Included

- Responsive one-page portfolio (desktop, tablet, mobile)
- English / Indonesian copy toggle
- Light / dark theme toggle (saved locally in the browser)
- Project filters
- Expandable project notes
- Scroll reveal, reading progress, back-to-top control
- Project status and private/public source distinctions

## Project curation

The portfolio contains 11 selected entries. CEIR Prime is the flagship business case study; legacy panel and bot work is consolidated into this case study rather than presented as separate entries.

Private repositories are not linked. The WhatsApp AI Assistant prototype is described only at a high level, with personal prompt material omitted. Prototype, blueprint, experimental, deployed, and active-business statuses are kept distinct.

## Run locally

This is a static site. Open `index.html` in a browser, or serve the directory with any static web server.

For example:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy

Import this folder/repository into Vercel as a static site. No build command or environment variables are required.

## Files

- `index.html` — content and structure
- `styles.css` — responsive visual system
- `script.js` — language/theme toggles, filters, and small interactions

## Content accuracy

Descriptions are based on the accessible repository files and information supplied by the owner. Some private projects are intentionally summarized without source links or operational details. A public live URL is only shown where one was supplied and confirmed.
