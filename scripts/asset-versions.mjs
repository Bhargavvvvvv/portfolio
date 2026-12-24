// Keep the static HTML usable as-is on Pages, local servers and other hosts.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const versions = new Map();
for (const asset of ['style.css', 'builds/demos.css', 'assets/sprites.svg']) {
  const file = resolve('docs', asset);
  versions.set(file, createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 12));
}

for (const name of readdirSync('docs', { recursive: true })) {
  if (!name.endsWith('.html')) continue;
  const file = join('docs', name);
  const html = readFileSync(file, 'utf8');
  // Keep the SVG fragment after the cache key so each icon uses the same download.
  const updated = html.replace(/href="([^"?#]+\.(?:css|svg))(?:\?v=[\da-f]+)?(?=["#])/g, (match, path) => {
    const version = versions.get(resolve(dirname(file), path));
    return version ? 'href="' + path + '?v=' + version : match;
  });
  if (updated === html) continue;
  if (process.argv.includes('--check')) throw Error('Stale asset links in ' + file + '. Run node scripts/asset-versions.mjs');
  writeFileSync(file, updated);
}
