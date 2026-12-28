# WiznAlgo — Dark Systems Portfolio

A responsive, static personal portfolio for WiznAlgo. The design brings back the dark navy / cyan identity and original brand mark from the older WiznAlgo portfolio, while keeping the project archive and evidence-led case dossiers from the newer version.

## What's included

- Dark-only visual system based on the older WiznAlgo site: midnight navy, cyan highlights, soft grid / glow layers, and the original logo.
- Hero portrait with a technology orbit (JavaScript, TypeScript, Kotlin, React, Node.js, Next.js, Vercel, AI coding tools, GitHub, Cloudflare, plus clearly-labelled tool exploration).
- Vanta.js `NET` background on desktop pointers, with a CSS fallback for mobile, reduced-motion preferences, or unavailable WebGL.
- Rough Notation marks on selected phrases.
- A small original Lottie orbit animation in `assets/orbit-lottie.json`, with an SVG fallback.
- Sticky header, responsive navigation dropdown, language switch, magnetic buttons, card spotlight / tilt, scroll reveal, custom cursor on mouse devices, smooth scrolling, reading-progress indicator, project filters, case-study dialogs, and back-to-top.
- 12 curated project entries with status labels and project dossiers. The retired AirBot iteration is not a separate card; older related iterations are consolidated under the CEIR Prime case study. The discontinued Raden Unlock business is excluded.
- Contact links retained from the previous portfolio (GitHub, email, WhatsApp), alongside the legacy Swing Breakout V2.0 TradingView link.

## Project documentation approach

Many projects did not have a formal case-study document. The included `PROJECT-CASE-NOTES.md` and on-page project dossiers are editorial summaries prepared from repository READMEs, inspected source structure, and project-owner context. They are not presented as original technical specifications, client testimonials, or production audits. Visual cards are abstract illustrations, not fabricated product screenshots. Where a project is experimental, private, or based on sample data, its status is explicitly labelled.

## Files

```text
wiznalgo-portfolio/
├── index.html
├── styles.css
├── script.js
├── projects.json
├── PROJECT-CASE-NOTES.md
├── case-studies/
│   └── PROJECT-CASE-NOTES.md
└── assets/
    ├── wisnu-orbit.webp
    └── orbit-lottie.json
```

The original logo is loaded from the public asset in the previous repository:
`WiznAlgo/Portofolio-WiznAlgo/public/wiznalgo-logo.png` via jsDelivr. If you later move the logo into this site's own `assets/` directory, update the logo URLs in `index.html` and remove the external dependency.

## Third-party visual libraries

These libraries are loaded from public CDNs in `index.html`:

- [Three.js](https://threejs.org/) + [Vanta.js](https://www.vantajs.com/) for the single hero background effect.
- [Rough Notation](https://roughnotation.com/) for hand-drawn annotations.
- [Lottie Web](https://github.com/airbnb/lottie-web) for the small orbit animation.

The page does not require a backend, private API key, or build step. The CSS fallback and static SVG orbit remain usable when a CDN or WebGL effect is unavailable. The animated libraries require an internet connection when the page is opened.

## Run locally

From this folder:

```bash
python -m http.server 5173
```

Then open `http://localhost:5173` in a browser. A local HTTP server is recommended so the Lottie JSON and assets load with normal web URL semantics.

## Deploy to Vercel

1. Put the contents of this folder in a GitHub repository.
2. Import that repository into Vercel.
3. Choose **Other** / static site if prompted.
4. Leave Build Command empty.
5. Set Output Directory to `.` (the repository root).
6. Deploy.

## Notes

- The design is intentionally dark-only; the language toggle remains available.
- Vanta is disabled on small/touch screens and when `prefers-reduced-motion` is enabled to reduce unnecessary GPU work.
- The old portfolio's percentage-based skill levels and age/experience counters were not carried forward because they are not supported by current, verifiable project evidence.
- The previous portfolio's brand tagline and contact channels were retained. Earlier listed technologies (Python, MQL4/MQL5, C++, Bash, Pine Script) are marked as prior exploration, not proficiency ratings.


## Legacy portfolio elements retained

This edition reuses the original WiznAlgo logo, dark navy/cyan visual direction, contact channels, and the tagline “Markets are driven by emotion. Code is driven by logic.” The published TradingView indicator **Swing Breakout V2.0** was also restored as a selected project because it is linked from the older public portfolio. Historic skill percentages and unverified experience metrics were not copied.
