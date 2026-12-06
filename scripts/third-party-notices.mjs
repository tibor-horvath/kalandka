// Third-party notices: the MIT, Apache-2.0 and OFL licenses of the code and fonts the app ships ask for their
// copyright and license text to travel with every copy. The minified bundle keeps none of that (bar React's
// one-line headers), so the build writes them all out twice: /third-party-notices.json for the in-app licenses
// page, and /third-party-notices.txt, the same as plain text to download.
//
// The list builds itself from what Rollup actually bundled, so a new dependency is picked up and a dropped one
// leaves. Two kinds of shipped code never pass through Rollup and are listed by hand below:
// - the fonts, which fonts.css pulls in by url() (and src/assets/fonts holds our Hungarian subsets of them);
// - the Workbox runtime in sw.js / workbox-*.js, which vite-plugin-pwa writes after the bundle is done.
//   scripts/check-notices.mjs fails the build if that file ever holds a Workbox module missing here.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const NOTICES_FILE = 'third-party-notices.txt';
export const NOTICES_DATA = 'third-party-notices.json';

/** Shipped, but not through the module graph (see above). */
export const NOT_BUNDLED = [
  '@fontsource/baloo-2',
  '@fontsource/nunito',
  'workbox-core',
  'workbox-routing',
  'workbox-strategies',
  'workbox-precaching'
];

const MIT = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

/** The package directory a bundled module belongs to: the innermost node_modules/<name> (or <@scope/name>). */
function packageDir(id) {
  const m = id.replaceAll('\\', '/').match(/^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//);
  return m?.[1];
}

/** The package's own license file, or (for a package that ships none) its license built from the copyright in its source. */
function licenseText(dir, pkg) {
  const file = readdirSync(dir).find((f) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(f));
  if (file) return readFileSync(join(dir, file), 'utf8').trim();
  const main = join(dir, pkg.main ?? 'index.js');
  const copyright = existsSync(main) ? readFileSync(main, 'utf8').match(/Copyright[^\n]*/)?.[0].trim() : undefined;
  if (pkg.license === 'MIT' && copyright) return `${copyright}\n\n${MIT}`;
  throw new Error(`third-party notices: ${pkg.name} ships no license file and no MIT copyright line to build one from.`);
}

/** One entry per package, sorted by name. */
function collect(dirs) {
  const byName = new Map();
  for (const dir of dirs) {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    byName.set(`${pkg.name}@${pkg.version}`, { pkg, text: licenseText(dir, pkg) });
  }
  return [...byName.entries()].sort(([a], [b]) => a.localeCompare(b));
}

/** The same list for the licenses page (src/screens/parents/LicensesPage.tsx), which shows it grouped and readable. */
function renderJson(entries) {
  return JSON.stringify(
    entries.map(([, { pkg, text }]) => ({
      name: pkg.name,
      version: pkg.version,
      license: pkg.license,
      homepage: pkg.homepage ?? null,
      copyright: text.match(/^.*Copyright (?:\(c\)|©|\d).*$/im)?.[0].trim() ?? null,
      text
    }))
  );
}

/** The notices file for these package directories, with a BOM: static hosts serve .txt as text/plain with no
 * charset, and the BOM makes browsers read it as UTF-8. */
function render(entries) {

  const rule = '='.repeat(80);
  const body = [
    'Kalandka – third-party notices',
    '',
    'Kalandka itself is licensed under the GNU Affero General Public License 3.0.',
    'It includes the following open-source components, each under its own license.',
    'The Baloo 2 and Nunito fonts are shipped in part as subsets (Hungarian letters only) made from these packages.',
    '',
    ...entries.map(([id, { pkg }]) => `  ${id}  (${pkg.license})`),
    '',
    ...entries.flatMap(([id, { pkg, text }]) => [rule, `${id}  (${pkg.license})`, ...(pkg.homepage ? [pkg.homepage] : []), rule, '', text, ''])
  ].join('\n');
  return String.fromCharCode(0xfeff) + body;
}

/** The dev server has no bundle to read, so it lists the runtime dependencies and theirs instead: near enough to
 * check the page, while the build's list is the one that ships. */
function devDirs(root) {
  const dirs = new Set(NOT_BUNDLED.map((name) => join(root, 'node_modules', name)));
  const queue = Object.keys(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).dependencies ?? {});
  for (const name of queue) {
    const dir = join(root, 'node_modules', name);
    if (dirs.has(dir) && !NOT_BUNDLED.includes(name)) continue;
    if (!existsSync(join(dir, 'package.json'))) continue;
    dirs.add(dir);
    queue.push(...Object.keys(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).dependencies ?? {}));
  }
  return dirs;
}

export function thirdPartyNotices() {
  const root = process.cwd();
  return {
    name: 'third-party-notices',
    // `npm run dev` serves both too, so the licenses page and the download work while developing.
    configureServer(server) {
      server.middlewares.use(`/${NOTICES_FILE}`, (_req, res) => {
        res.setHeader('content-type', 'text/plain; charset=utf-8');
        res.end(render(collect(devDirs(root))));
      });
      server.middlewares.use(`/${NOTICES_DATA}`, (_req, res) => {
        res.setHeader('content-type', 'application/json');
        res.end(renderJson(collect(devDirs(root))));
      });
    },
    generateBundle(_options, bundle) {
      const dirs = new Set();
      // Only modules that left code in a chunk: a tree-shaken import ships nothing.
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        for (const [id, mod] of Object.entries(chunk.modules)) {
          const dir = packageDir(id);
          // \0 ids are plugin wrappers (CommonJS proxies); the module they wrap is listed under its real path.
          if (dir && !id.startsWith('\0') && mod.renderedLength > 0) dirs.add(dir);
        }
      }
      for (const name of NOT_BUNDLED) dirs.add(join(root, 'node_modules', name));
      const entries = collect(dirs);
      this.emitFile({ type: 'asset', fileName: NOTICES_FILE, source: render(entries) });
      this.emitFile({ type: 'asset', fileName: NOTICES_DATA, source: renderJson(entries) });
    }
  };
}
