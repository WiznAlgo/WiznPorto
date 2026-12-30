import { cp, mkdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'dist');

const staticEntries = [
  'index.html',
  'styles.css',
  'script.js',
  'data.js',
  'stack-orbit.js',
  'projects.json',
  'assets',
  'src/assets/images',
];

const threeRoot = path.join(root, 'node_modules', 'three');
const vendorRoot = path.join(output, 'vendor', 'three');
const requiredThreeFiles = [
  ['build', 'build'],
  ['examples/jsm/controls/OrbitControls.js', 'examples/jsm/controls/OrbitControls.js'],
  ['examples/jsm/environments/RoomEnvironment.js', 'examples/jsm/environments/RoomEnvironment.js'],
];

async function requirePath(target, description) {
  try {
    await stat(target);
  } catch {
    throw new Error(description);
  }
}

// Validate every build input before touching an existing dist folder.
for (const entry of staticEntries) {
  await requirePath(path.join(root, entry), `Required build input is missing: ${entry}`);
}

for (const [sourceRelative] of requiredThreeFiles) {
  await requirePath(
    path.join(threeRoot, sourceRelative),
    `Three.js dependency file is missing: ${sourceRelative}. Run the package install command first.`,
  );
}

await rm(output, { recursive: true, force: true });

try {
  await mkdir(output, { recursive: true });

  for (const entry of staticEntries) {
    await cp(path.join(root, entry), path.join(output, entry), { recursive: true });
  }

  // stack-orbit.js imports Three.js through the import map in index.html.
  // Copy only the runtime build and the two addons used by this project.
  for (const [sourceRelative, outputRelative] of requiredThreeFiles) {
    await cp(
      path.join(threeRoot, sourceRelative),
      path.join(vendorRoot, outputRelative),
      { recursive: true },
    );
  }

  console.log(`Static production site prepared in ${path.relative(root, output)}.`);
} catch (error) {
  await rm(output, { recursive: true, force: true });
  throw error;
}
