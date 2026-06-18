const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const appRoot = path.resolve(__dirname, '..');
const publicDist = path.join(appRoot, 'public-page');
const webBuild = path.join(appRoot, 'web-build');
const scraperPropertiesPath = path.join(appRoot, 'data', 'scraperProperties.ts');
const originalScraperProperties = fs.readFileSync(scraperPropertiesPath, 'utf8');
const safeScraperProperties = `import { Property } from '../types/property';

export const scraperProperties: Property[] = [];
`;

function removeSourceMaps(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      removeSourceMaps(entryPath);
      continue;
    }

    if (entry.name.endsWith('.map')) {
      fs.rmSync(entryPath, { force: true });
      continue;
    }

    if (entry.name.endsWith('.js') || entry.name.endsWith('.css')) {
      const content = fs.readFileSync(entryPath, 'utf8');
      const cleaned = content.replace(/\n?\/\/# sourceMappingURL=.*\.map\s*$/gm, '');

      if (cleaned !== content) {
        fs.writeFileSync(entryPath, cleaned);
      }
    }
  }
}

function removeSourceMapManifestEntries(directory) {
  const manifestPath = path.join(directory, 'asset-manifest.json');

  if (!fs.existsSync(manifestPath)) {
    return;
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  for (const key of Object.keys(manifest.files || {})) {
    if (key.endsWith('.map')) {
      delete manifest.files[key];
    }
  }

  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}

function pruneUnreferencedStaticAssets(directory) {
  const manifestPath = path.join(directory, 'asset-manifest.json');

  if (!fs.existsSync(manifestPath)) {
    return;
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const keep = new Set(
    Object.values(manifest.files || {})
      .filter((value) => typeof value === 'string')
      .map((value) => path.normalize(value.replace(/^\//, ''))),
  );
  const staticRoot = path.join(directory, 'static');

  if (!fs.existsSync(staticRoot)) {
    return;
  }

  function prune(currentDirectory) {
    for (const entry of fs.readdirSync(currentDirectory, { withFileTypes: true })) {
      const entryPath = path.join(currentDirectory, entry.name);

      if (entry.isDirectory()) {
        prune(entryPath);

        if (fs.readdirSync(entryPath).length === 0) {
          fs.rmSync(entryPath, { force: true });
        }

        continue;
      }

      const relativePath = path.normalize(path.relative(directory, entryPath));

      if (!keep.has(relativePath)) {
        fs.rmSync(entryPath, { force: true });
      }
    }
  }

  prune(staticRoot);
}

function scrubLocalOnlyBundleStrings(directory) {
  const replacements = new Map([
    ['http://localhost:3001', ''],
    ['/api/properties', ''],
    ['ownerName', 'publicHiddenOwnerField'],
    ['parcelNumber', 'publicHiddenParcelField'],
    ['sourceUrl', 'publicHiddenSourceField'],
  ]);

  function scrub(currentDirectory) {
    for (const entry of fs.readdirSync(currentDirectory, { withFileTypes: true })) {
      const entryPath = path.join(currentDirectory, entry.name);

      if (entry.isDirectory()) {
        scrub(entryPath);
        continue;
      }

      if (!entry.name.endsWith('.js') && !entry.name.endsWith('.html') && !entry.name.endsWith('.json')) {
        continue;
      }

      let content = fs.readFileSync(entryPath, 'utf8');
      let cleaned = content;

      for (const [from, to] of replacements) {
        cleaned = cleaned.split(from).join(to);
      }

      if (cleaned !== content) {
        fs.writeFileSync(entryPath, cleaned);
      }
    }
  }

  scrub(directory);
}

function writePublicReadme(directory) {
  fs.writeFileSync(path.join(directory, '.nojekyll'), '');
  fs.writeFileSync(
    path.join(directory, 'README.md'),
    `# PropRadar Public Demo

This is the public-safe GitHub Pages build of PropRadar.

It contains sanitized demo property data only. Local scraper exports, owner names, parcel numbers, source URLs, databases, logs, and environment files are not included.
`,
  );
}

process.env.EXPO_PUBLIC_SAFE_PUBLIC = 'true';

try {
  fs.writeFileSync(scraperPropertiesPath, safeScraperProperties);

  if (fs.existsSync(publicDist)) {
    fs.rmSync(publicDist, { recursive: true, force: true });
  }

  execSync('npx expo export:web --clear', {
    cwd: appRoot,
    env: process.env,
    stdio: 'inherit',
    shell: true,
  });

  fs.cpSync(webBuild, publicDist, { recursive: true });
  pruneUnreferencedStaticAssets(publicDist);
  removeSourceMaps(publicDist);
  removeSourceMapManifestEntries(publicDist);
  scrubLocalOnlyBundleStrings(publicDist);
  writePublicReadme(publicDist);

  console.log(`Public-safe GitHub Pages build written to ${publicDist}`);
} finally {
  fs.writeFileSync(scraperPropertiesPath, originalScraperProperties);
}
