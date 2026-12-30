# Source Package QA

## Passed

- JavaScript syntax checks passed for `server.js`, `scripts/build.mjs`, `data.js`, `script.js`, and `stack-orbit.js` using Node.js 22.
- All local `src` and `href` references parsed from `index.html` resolve to files in the project source.
- The selected hero portrait referenced by `index.html` exists in `src/assets/images/`.
- The initial project catalog contains 12 entries.
- AI Studio cache/workspace files and unused exported screen-recording media were excluded from the source ZIP.
- No `.env`, `node_modules`, `dist`, `.git`, or generated archive is included.

## Not run in this environment

- `npm install` / `bun install` and the actual production build were not run because dependencies are not installed in this isolated workspace and the package registry could not be reached during inspection.
- `npm run build` must be run after installing dependencies. It checks for the installed Three.js runtime and creates the Vercel-ready `dist/` output.
- A live Vercel deployment and cross-browser visual test were not performed.

Do not treat the not-run checks as successful. Run the commands in `README.md` after extracting the project and installing dependencies.

## Vercel build error follow-up

The supplied deployment screenshot showed that the build command completed and generated `dist`, but Vercel then attempted to resolve a Node/Express application entrypoint inside that static output folder. The root `server.js` and Express dependency exist only for local preview. The corrected `vercel.json` now explicitly sets `"framework": null` (Vercel **Other**) while retaining `"buildCommand": "npm run build"` and `"outputDirectory": "dist"`. This is the intended static deployment mode.

The corrected configuration has been checked as valid JSON and its expected values have been asserted locally. A new hosted Vercel deployment has not been run from this environment.
