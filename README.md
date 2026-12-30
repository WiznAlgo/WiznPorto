# WiznAlgo Portfolio

A responsive personal portfolio for **WiznAlgo**. The site is built with HTML, CSS, and vanilla JavaScript, with a small Three.js scene for the interactive technology-orbit section.

## Project structure

```text
.
├── index.html                  Main page
├── styles.css                  Design system and responsive styles
├── script.js                   Interactions and page behavior
├── data.js                     Bilingual content and project dossiers
├── stack-orbit.js              Three.js technology-orbit scene
├── projects.json               Curated project catalog data
├── assets/
│   └── orbit-lottie.json       Hero animation data
├── src/assets/images/          Local portrait/image assets
├── scripts/build.mjs           Static production build script
├── server.js                   Local Express development server
├── vercel.json                 Vercel static deployment configuration
└── PROJECT-CASE-NOTES.md       Project research notes and limitations
```

## Requirements

- Node.js 20 or newer
- Bun (recommended, because `bun.lock` is included), or npm

## Run locally

Recommended — installs the exact versions recorded in `bun.lock`:

```bash
bun install
bun run dev
```

Alternative — npm resolves the version ranges in `package.json`:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Checks and production build

```bash
npm run check
npm run build
```

The build command creates a `dist/` folder containing only the deployable website files. It also copies the required Three.js runtime files and the two addons used by `stack-orbit.js` into `dist/vendor/three/`. This keeps the 3D scene working on static hosting without relying on the local Express server.

The `dist/` folder is generated output and is intentionally excluded from Git. Vercel creates it during deployment by running the configured build command. `vercel.json` pins the Framework Preset to “Other” (`framework: null`) because `server.js` and Express are only used for local preview; production is a static HTML/CSS/JavaScript deployment.

## Upload to GitHub

1. Create a new repository on GitHub (or choose the destination repository you own).
2. Upload the contents of this project folder, including `.gitignore`, `package.json`, `bun.lock`, and `vercel.json`.
3. Do not upload `node_modules/` or `dist/`.
4. Keep the repository public only if you are comfortable making the portfolio source public.

## Deploy to Vercel

1. Import the GitHub repository into Vercel.
2. Vercel will detect the included Bun lockfile for dependency installation, then use the build command in `vercel.json` (`npm run build`).
3. Keep **Root Directory** at the repository root (`./`).
4. The included `vercel.json` explicitly sets `framework` to `null` (Vercel “Other”) so Vercel does not mistake the local Express preview server for a production Express application. The build command is `npm run build` and the output directory is `dist`. These values in `vercel.json` override the matching project dashboard settings.
5. Deploy. No environment variables are required by this static portfolio.

If you previously deployed the earlier ZIP and still see the old error, push this corrected `vercel.json` to the same GitHub repository and create a **new deployment**. Do not set the Framework Preset to Express; use **Other** if you need to set it manually.

## Dependencies and external services

- **Express** is used only for the local development server.
- **Three.js** powers the technology-orbit visualization. Its runtime and required addons are copied into the production output during the build.
- Google Fonts, Rough Notation, and Lottie Web are loaded from public CDNs in `index.html`; those enhancements require an internet connection. The page includes visual fallbacks where implemented.
- The favicon and social preview image currently reference the existing public WiznAlgo logo through jsDelivr. This does not modify or depend on a GitHub write operation.

## Source cleanup

The export's `.aistudio/` workspace cache and unreferenced `public/assets/aistudio/` recordings were removed from this GitHub-ready source package. They were not used by the website and included large duplicated recordings. The portrait selected by the page and the other provided portrait source images remain under `src/assets/images/`.

## Project integrity notes

The project catalog and dossiers distinguish deployed work, business systems, collaborative work, private prototypes, experiments, and sample-data prototypes. No private repository source, access token, environment secret, or fabricated performance metric is included in the public portfolio package.
