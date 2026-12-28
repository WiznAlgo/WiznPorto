# WiznAlgo Portfolio

A responsive portfolio for WiznAlgo with an **Architectural Editorial Studio** visual direction inspired by the public reference [RyHarJr/portofoliov2](https://github.com/RyHarJr/portofoliov2). This is an independent implementation: no source code or assets are copied from the reference project.

## Features

- Responsive editorial layout with English / Indonesian copy toggle and light / dark theme.
- Hero portrait with animated technology/tool orbits. The profile photo is supplied by the owner.
- Magnetic buttons, card spotlight, subtle 3D card tilt, scroll reveal, sticky compact header, dropdown navigation, custom pointer cursor, smooth scrolling, and back-to-top control.
- Accessible project case-study dialog with high-level flow diagrams, stack labels, evidence notes, and scope limitations.
- Project filters and expandable project notes.
- Reduced-motion and touch-device fallbacks.

## Project documentation approach

The owner noted that project documentation was not consistently written at the time the work was built. To address that, this portfolio includes **editorial case notes** synthesized from accessible README files, package manifests, checked source files, and owner-provided context. The site states this boundary inside every dossier. It does not invent metrics, client results, production readiness, screenshots, testimonials, or undocumented functionality. The abstract project covers are illustrations, not screenshots of the real applications.

The complete notes are available at `case-studies/PROJECT-CASE-NOTES.md`.

## Visual assets

- `assets/wisnu-orbit.webp` — portrait supplied by the owner, cropped for the central orbital hero.
- Project covers use CSS-generated editorial artwork instead of invented product screenshots.

## Run locally

Open `index.html` in a browser, or use a local static server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`. No build process, backend, or API key is required.

## Deploy

Import the folder/repository into Vercel as a static site. No build command or environment variables are needed.

## Files

- `index.html` — page structure and content.
- `styles.css` — editorial design and animation layer.
- `script.js` — language/theme, project filters, interaction effects, and case-study dialog.
- `projects.json` — structured project catalogue.
- `case-studies/PROJECT-CASE-NOTES.md` — generated project documentation.
- `assets/wisnu-orbit.webp` — hero portrait.

## Interaction accessibility

- Keyboard navigation remains supported; focus outlines are preserved.
- Custom cursor and 3D tilt are limited to fine-pointer devices.
- Motion effects are reduced when `prefers-reduced-motion: reduce` is enabled.
- The orbit animation is disabled on touch and reduced-motion setups to keep the page comfortable and performant.
