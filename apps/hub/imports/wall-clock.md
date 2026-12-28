# Wall Clock import record

- Source: https://github.com/TipsyTapStudio/wall-clock
- Commit: d45097dd1e44fdc410505c6c6d88f4f8af0a2213
- Build: `npm ci && npm run build -- --base=/tools/wall-clock/` (Node v24.13.0)
- Import: `node scripts/import-wall-clock.mjs <checkout>`
- The original GitHub Pages build uses `base: '/wall-clock/'` and Node 20.
- In production Cloudflare Web Analytics adds one script tag to index.html.

## Files in apps/hub/public/tools/wall-clock/

| File | SHA-256 | Origin |
|---|---|---|
| LICENSE | 53227f3d90340e3b1babe87175fc9294ae549b2c5085226e4ddfb35b19d40af6 | added |
| assets/index-C28zByIb.css | b101adf8507697a0efc6851f7a50d085022e481f61af54cbc2214d8877234df3 | same as build |
| assets/index-Cb5LWO1m.js | 302d65228aa3b3c9dc0be782c7562fa20bc61ff4e49efb137f91bdc059d09027 | same as build |
| favicon.svg | 5054af1fa4b7e2e874d8332aea3f6c71574afb7dc34d86888e55c5edef8a9897 | same as build |
| index.html | 850c94308cd5b22edfdb327f50ce864987ec061f5f1ed451e3c738a31a9f03f4 | head edited |
| og.png | 1ac6503b1382ab0653e155f8d5ca57e2859891b914a6b90d29e3f163f4e53873 | added |

index.html as built, before the head edit: `0486e9d2028ba62822c37907c0d1cc7e87aa9ad226772e6071d908c03c229d95`

## Differences from the source

1. Vite `base` is `/tools/wall-clock/` (build argument, source untouched).
2. Added files: `LICENSE` (copy of the source licence), `og.png` (docs/screenshot.png at 1200x630).
3. index.html head:

```diff
- <title>WALL-CLOCK</title>
+ <title>Wall Clock | Tipsy Tap Studio</title>
```

```diff
- <meta name="description" content="The Digital Gear — A browser-based wall clock built for display longevity and circadian care." />
+ <meta name="description" content="A browser-based digital wall clock for TVs and always-on displays. Pixel shifting helps reduce OLED burn-in, and colors follow your circadian rhythm. No install." />
+ <link rel="canonical" href="https://tipsytapstudio.com/tools/wall-clock/" />
+ <meta property="og:type" content="website" />
+ <meta property="og:title" content="Wall Clock | Tipsy Tap Studio" />
+ <meta property="og:description" content="A browser-based digital wall clock for TVs and always-on displays. Pixel shifting helps reduce OLED burn-in, and colors follow your circadian rhythm. No install." />
+ <meta property="og:url" content="https://tipsytapstudio.com/tools/wall-clock/" />
+ <meta property="og:image" content="https://tipsytapstudio.com/tools/wall-clock/og.png" />
+ <meta name="twitter:card" content="summary_large_image" />
```
