#!/usr/bin/env node
/**
 * Import a built Wall Clock into apps/hub/public/tools/wall-clock/.
 *
 * Usage: node scripts/import-wall-clock.mjs <wall-clock checkout>
 *
 * The checkout must be cloned with `-c core.autocrlf=false` (so the bytes match
 * the Linux build), be at the pinned commit and already built with
 *   npm ci && npm run build -- --base=/tools/wall-clock/
 *
 * The only changes to the build output are the <head> metadata below, plus
 * two added files (LICENSE, og.png). The record is written to
 * apps/hub/imports/wall-clock.md (not served).
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const COMMIT = 'd45097dd1e44fdc410505c6c6d88f4f8af0a2213';
const URL_ = 'https://tipsytapstudio.com/tools/wall-clock/';
const TITLE = 'Wall Clock | Tipsy Tap Studio';
const DESCRIPTION =
  'A browser-based digital wall clock for TVs and always-on displays. Pixel shifting helps reduce OLED burn-in, and colors follow your circadian rhythm. No install.';

const source = process.argv[2];
if (!source) throw new Error('Pass the path of the built wall-clock checkout.');
const head = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (head !== COMMIT) throw new Error(`Checkout is at ${head}, expected ${COMMIT}.`);

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dest = join(root, 'apps/hub/public/tools/wall-clock');
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const list = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)).replaceAll('\\', '/'))
    .sort();

const dist = join(source, 'dist');
if (readFileSync(join(dist, 'favicon.svg'), 'utf8').includes('\r')) {
  throw new Error('Checkout has CRLF line endings; clone with -c core.autocrlf=false.');
}
if (!readFileSync(join(dist, 'index.html'), 'utf8').includes('src="/tools/wall-clock/assets/')) {
  // Git Bash rewrites a leading-slash argument; build with MSYS_NO_PATHCONV=1.
  throw new Error('dist was not built with --base=/tools/wall-clock/.');
}
const built = Object.fromEntries(list(dist).map((f) => [f, sha(readFileSync(join(dist, f)))]));

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(dist, dest, { recursive: true });
cpSync(join(source, 'LICENSE'), join(dest, 'LICENSE'));
await sharp(join(source, 'docs/screenshot.png'))
  .resize(1200, 630, { fit: 'cover', position: 'centre' })
  .png({ palette: true })
  .toFile(join(dest, 'og.png'));

// --- <head> metadata ---
const indexPath = join(dest, 'index.html');
let html = readFileSync(indexPath, 'utf8');
const changes = [];
const replaceOnce = (pattern, next) => {
  const before = html.match(pattern)?.[0];
  if (!before) throw new Error(`Not found in index.html: ${pattern}`);
  html = html.replace(pattern, () => next);
  changes.push([before, next]);
};

replaceOnce(/<title>[^<]*<\/title>/, `<title>${TITLE}</title>`);
replaceOnce(
  /<meta name="description" content="[^"]*" \/>/,
  [
    `<meta name="description" content="${DESCRIPTION}" />`,
    `<link rel="canonical" href="${URL_}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${TITLE}" />`,
    `<meta property="og:description" content="${DESCRIPTION}" />`,
    `<meta property="og:url" content="${URL_}" />`,
    `<meta property="og:image" content="${URL_}og.png" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join('\n    '),
);
writeFileSync(indexPath, html);

const rows = list(dest)
  .map((f) => {
    const hash = sha(readFileSync(join(dest, f)));
    const origin = !(f in built) ? 'added' : built[f] === hash ? 'same as build' : 'head edited';
    return `| ${f} | ${hash} | ${origin} |`;
  })
  .join('\n');

mkdirSync(join(root, 'apps/hub/imports'), { recursive: true });
writeFileSync(
  join(root, 'apps/hub/imports/wall-clock.md'),
  `# Wall Clock import record

- Source: https://github.com/TipsyTapStudio/wall-clock
- Commit: ${COMMIT}
- Build: \`npm ci && npm run build -- --base=/tools/wall-clock/\` (Node ${process.version})
- Import: \`node scripts/import-wall-clock.mjs <checkout>\`
- The original GitHub Pages build uses \`base: '/wall-clock/'\` and Node 20.
- In production Cloudflare Web Analytics adds one script tag to index.html.

## Files in apps/hub/public/tools/wall-clock/

| File | SHA-256 | Origin |
|---|---|---|
${rows}

index.html as built, before the head edit: \`${built['index.html']}\`

## Differences from the source

1. Vite \`base\` is \`/tools/wall-clock/\` (build argument, source untouched).
2. Added files: \`LICENSE\` (copy of the source licence), \`og.png\` (docs/screenshot.png at 1200x630).
3. index.html head:

${changes.map(([a, b]) => `\`\`\`diff\n- ${a}\n${b.split('\n').map((l) => `+ ${l.trim()}`).join('\n')}\n\`\`\``).join('\n\n')}
`,
);
console.log(rows);
