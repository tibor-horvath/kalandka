// After `vite build`: the third-party notices exist, and they cover every Workbox module the generated service
// worker ships. vite-plugin-pwa writes that runtime after the bundle, so scripts/third-party-notices.mjs lists it
// by hand; a Workbox config change that pulls in another module (expiration, say) would otherwise ship unlisted.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { NOTICES_FILE, NOTICES_DATA } from './third-party-notices.mjs';

const dist = process.argv[2] ?? 'dist';
const fail = (msg) => {
  console.error(`✗ Notices check: ${msg}`);
  process.exitCode = 1;
};

const noticesPath = join(dist, NOTICES_FILE);
if (!existsSync(noticesPath)) {
  fail(`${noticesPath} not found; is the third-party-notices plugin in vite.config.ts?`);
  process.exit();
}
const notices = readFileSync(noticesPath, 'utf8');
if (!existsSync(join(dist, NOTICES_DATA))) fail(`${join(dist, NOTICES_DATA)} not found; the licenses page would be empty.`);

// Every Workbox module marks itself in the runtime with self["workbox:<module>:<version>"].
const runtime = readdirSync(dist).filter((f) => /^(sw|workbox-[\w-]+)\.js$/.test(f)).map((f) => readFileSync(join(dist, f), 'utf8')).join('\n');
const modules = new Set([...runtime.matchAll(/workbox:([a-z-]+):\d/g)].map((m) => `workbox-${m[1]}`));
if (modules.size === 0) fail('no Workbox modules found in the service worker (has its output format changed?).');
for (const mod of modules) {
  if (!notices.includes(`\n  ${mod}@`)) fail(`the service worker ships ${mod}, which is not in ${NOTICES_FILE}. Add it to NOT_BUNDLED in scripts/third-party-notices.mjs.`);
}

if (!process.exitCode) console.log(`✓ Notices check: ${NOTICES_FILE} covers the bundle and all ${modules.size} Workbox modules.`);
