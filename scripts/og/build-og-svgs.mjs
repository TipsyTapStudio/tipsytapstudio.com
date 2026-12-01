// build-og-svgs.mjs — generate the two OG/Twitter card SVG sources (1200×630).
//
// These SVGs are the *editable design sources*. They embed the brand fonts as
// base64 @font-face so they are self-contained and render identically anywhere
// (no network, no system-font dependency). Rasterization to PNG is done by a
// headless Chromium (see rasterize-og.mjs) because Fraunces' opsz/SOFT variable
// axes are only honored by a real browser engine, not librsvg/sharp.
//
// Values are designer-confirmed (see the engineer task brief). Do not change
// design tokens here without a designer sign-off.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..', '..');

const b64 = (p) => readFileSync(join(repoRoot, p)).toString('base64');
const fontFace = (family, file, extra = '') =>
  `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${b64(file)}) format('woff2');font-style:normal;${extra}}`;

// --- Fonts ---
// Fraunces "full" carries every axis (opsz, wght, SOFT, WONK) — browser-only.
const FR = 'node_modules/@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2';
const SG = 'node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2';
const JB = 'node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2';

const fraunces = fontFace('Fraunces Variable', FR, 'font-weight:100 900;');
const spaceGrotesk = fontFace('Space Grotesk Variable', SG, 'font-weight:300 700;');
const jetbrains = fontFace('JetBrains Mono Variable', JB, 'font-weight:100 800;');

const tiles = JSON.parse(
  readFileSync(join(repoRoot, 'apps/spv/src/data/logo-tiles.json'), 'utf8'),
);

const xmlEsc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ====================================================================
// Card 1 — hub (og-hub.svg) : warm Pilsner Brew + glass wordmark
// ====================================================================
function buildHub() {
  // Pilsner palette per HubBrewBackground (colA #0F0C05 → colB #92711B), with
  // the bright pole pulled to the lower-left so the wordmark column reads dark.
  const wordmark = ['Tipsy', 'Tap', 'Studio'];
  const baselines = [218, 386, 554];
  const wmLines = wordmark
    .map(
      (w, i) =>
        `<text x="80" y="${baselines[i]}" class="wm">${xmlEsc(w)}</text>`,
    )
    .join('\n      ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <style>
      ${fraunces}
      .wm {
        font-family: 'Fraunces Variable', serif;
        font-variation-settings: 'opsz' 144, 'SOFT' 50;
        font-weight: 600;
        font-size: 178px;
        letter-spacing: -0.035em;
        fill: #EFE7D6;
        fill-opacity: 0.62;
        filter: url(#wmShadow);
      }
      .tag {
        font-family: 'Fraunces Variable', serif;
        font-variation-settings: 'opsz' 72, 'SOFT' 40;
        font-weight: 500;
        fill: #EFE7D6;
      }
      .url {
        font-family: 'Fraunces Variable', serif;
        font-variation-settings: 'opsz' 72, 'SOFT' 40;
        font-weight: 500;
        fill: #D8CDB4;
      }
    </style>
    <radialGradient id="brew" cx="22%" cy="86%" r="115%">
      <stop offset="0%" stop-color="#92711B"/>
      <stop offset="42%" stop-color="#4a3a12"/>
      <stop offset="100%" stop-color="#0f0c05"/>
    </radialGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.34"/>
      <stop offset="34%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="74%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.40"/>
    </linearGradient>
    <filter id="wmShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="8" flood-color="#000000" flood-opacity="0.5"/>
    </filter>
  </defs>

  <rect width="1200" height="630" fill="url(#brew)"/>
  <rect width="1200" height="630" fill="url(#sheen)"/>

  ${wmLines}

  <!-- right column: tagline + url -->
  <text x="772" y="296" class="tag" font-size="50">Tap it, light it,</text>
  <text x="772" y="356" class="tag" font-size="50">let it tick.</text>
  <text x="772" y="430" class="url" font-size="33">tipsytapstudio.com</text>
</svg>`;
}

// ====================================================================
// Card 2 — spv (og-spv.svg) : deep-black neon console + real mosaic
// ====================================================================
function buildSpv() {
  // Real 280-tile SPV-2 mosaic, native 128 viewBox → translate(170,150) scale(2.21).
  const mosaic = tiles
    .map(
      (t) =>
        `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="${t.rx}" fill="rgb(${t.r},${t.g},${t.b})"/>`,
    )
    .join('');

  // Spectrum band — 34 bars across a #16161b track, neon gradient sweep,
  // smooth hill silhouette (echoes the product's spectrum).
  const bandX = 638;
  const bandY = 470;
  const bandW = 470;
  const bandH = 64;
  const bars = 34;
  const gap = 3;
  const bw = (bandW - gap * (bars - 1)) / bars;
  const hill = (i) => {
    const t = i / (bars - 1);
    // smooth asymmetric hill: rise on the left, gentle decay to the right
    const v = Math.sin(Math.pow(t, 0.78) * Math.PI);
    return 0.18 + 0.82 * Math.max(0, v);
  };
  let barRects = '';
  for (let i = 0; i < bars; i++) {
    const h = Math.round(bandH * hill(i));
    const x = bandX + i * (bw + gap);
    const y = bandY + bandH - h;
    barRects += `<rect x="${x.toFixed(2)}" y="${y}" width="${bw.toFixed(2)}" height="${h}" rx="1.5" fill="url(#spec)"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <style>
      ${spaceGrotesk}
      ${jetbrains}
      .eyebrow {
        font-family: 'JetBrains Mono Variable', monospace;
        font-weight: 500;
        font-size: 22px;
        letter-spacing: 0.22em;
        fill: #a7acb5;
      }
      .title {
        font-family: 'Space Grotesk Variable', sans-serif;
        font-weight: 600;
        font-size: 130px;
        letter-spacing: -0.03em;
        fill: #f2f3f5;
      }
      .tagline {
        font-family: 'Space Grotesk Variable', sans-serif;
        font-weight: 500;
        font-size: 40px;
        letter-spacing: -0.01em;
        fill: #3de8ff;
      }
      .note {
        font-family: 'JetBrains Mono Variable', monospace;
        font-weight: 400;
        font-size: 24px;
        letter-spacing: 0.02em;
        fill: #a7acb5;
      }
    </style>
    <radialGradient id="lift" cx="62%" cy="34%" r="80%">
      <stop offset="0%" stop-color="#16161b"/>
      <stop offset="60%" stop-color="#0d0d0f"/>
      <stop offset="100%" stop-color="#0a0a0a"/>
    </radialGradient>
    <radialGradient id="cyanGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="rgba(0,255,200,0.16)"/>
      <stop offset="55%" stop-color="rgba(0,255,200,0.06)"/>
      <stop offset="100%" stop-color="rgba(0,255,200,0)"/>
    </radialGradient>
    <linearGradient id="spec" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#3de8ff"/>
      <stop offset="38%" stop-color="#9b6bff"/>
      <stop offset="70%" stop-color="#ff4fc3"/>
      <stop offset="100%" stop-color="#ffb14e"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#lift)"/>

  <!-- cyan ambient glow behind the mosaic -->
  <ellipse cx="312" cy="315" rx="290" ry="290" fill="url(#cyanGlow)"/>

  <!-- real SPV-2 mosaic: native 128 viewBox scaled 2.21, vertically centered -->
  <g transform="translate(170,150) scale(2.21)">
    ${mosaic}
  </g>

  <!-- right column -->
  <text x="638" y="196" class="eyebrow">SIDE PANEL VISUALIZER</text>
  <text x="636" y="316" class="title">SPV-2</text>
  <text x="638" y="384" class="tagline">Studio-grade meters,</text>
  <text x="638" y="430" class="tagline">in your sidebar.</text>

  <!-- spectrum band -->
  <rect x="${bandX}" y="${bandY}" width="${bandW}" height="${bandH}" rx="6" fill="#16161b"/>
  ${barRects}

  <!-- CTA note with green dot -->
  <circle cx="650" cy="585" r="8" fill="#00ff88"/>
  <text x="672" y="593" class="note">Free · Open source · No tracking</text>

  <!-- 1px hairline frame -->
  <rect x="0.5" y="0.5" width="1199" height="629" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>
</svg>`;
}

const outDir = join(repoRoot, 'scripts', 'og', 'out');
mkdirSync(outDir, { recursive: true });

const hubSvg = buildHub();
const spvSvg = buildSpv();

// Editable SVG sources live OUTSIDE public/ (not served).
writeFileSync(join(repoRoot, 'apps/hub/og-hub.svg'), hubSvg);
writeFileSync(join(repoRoot, 'apps/spv/og-spv.svg'), spvSvg);

// Self-contained HTML harness for the browser rasterizer (one per card).
const harness = (svg, id) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:#000;}
#stage{width:1200px;height:630px;}
#stage svg{display:block;width:1200px;height:630px;}
</style></head><body><div id="stage" data-card="${id}">${svg}</div></body></html>`;

writeFileSync(join(outDir, 'hub.html'), harness(hubSvg, 'hub'));
writeFileSync(join(outDir, 'spv.html'), harness(spvSvg, 'spv'));

console.log('wrote og-hub.svg, og-spv.svg, out/hub.html, out/spv.html');
console.log('hub svg bytes:', hubSvg.length, '| spv svg bytes:', spvSvg.length);
