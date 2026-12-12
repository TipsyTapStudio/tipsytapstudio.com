// The grading calculation (spec §5, steps 1–5, and the glow source of step 6).
// Pure: pixel arrays in, pixel arrays out. The operation order is the one the
// reference prototype uses, so results match it to the pixel.

const GLOW_SOURCE_WIDTH = 160;

/** Tanner Helland's approximation of the Planckian locus, as 0–1 RGB. */
function kelvinRGB(kelvin) {
  const t = kelvin / 100;
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const unit = (v) => Math.min(255, Math.max(0, v)) / 255;
  return [unit(r), unit(g), unit(b)];
}

/** Step 1: per-channel gains for temperature and tint. */
function gains(temp, tint) {
  const base = kelvinRGB(6500);
  const target = kelvinRGB(temp);
  const green = base[1] / target[1];
  const t = tint / 50;
  return [
    ((base[0] / target[0]) / green) * (1 + t * 0.06),
    1 - t * 0.06,
    ((base[2] / target[2]) / green) * (1 + t * 0.06),
  ];
}

/**
 * Steps 1–5 on RGBA data of a w×h image. Nothing is clamped or rounded until
 * the result is written; alpha is copied unchanged.
 */
export function gradePixels(data, w, h, recipe) {
  const out = new Uint8ClampedArray(data);
  const [gainR, gainG, gainB] = gains(recipe.temp, recipe.tin);
  const { sat, vib, hi, sh, con, vig } = recipe;
  const exposure = Math.pow(2, recipe.bri);
  const strength = (Math.abs(vig) / 100) * 0.6;
  const brighten = vig > 0;
  // Terms that are exactly neutral are skipped, for speed only.
  const vibrance = vib !== 1;
  const toned = hi !== 0 || sh !== 0;

  const columns = new Float64Array(w);
  for (let x = 0; x < w; x++) {
    const dx = (x - w / 2) / (w / 2);
    columns[x] = dx * dx;
  }

  for (let y = 0, i = 0; y < h; y++) {
    const dy = (y - h / 2) / (h / 2);
    const row = dy * dy;
    for (let x = 0; x < w; x++, i += 4) {
      const r = out[i] * gainR;
      const g = out[i + 1] * gainG;
      const b = out[i + 2] * gainB;

      // 2: saturation, with vibrance acting more on muted pixels
      let s = sat;
      if (vibrance) {
        const max = Math.max(r, g, b);
        const satPx = max > 0 ? (max - Math.min(r, g, b)) / max : 0;
        s = sat + (vib - 1) * (1 - satPx);
      }
      const sr = (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b;
      const sg = (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b;
      const sb = (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b;

      // 3 and 4: contrast, then the tonal gain
      let tone = 1;
      if (toned) {
        const lum = (0.299 * sr + 0.587 * sg + 0.114 * sb) / 255;
        tone = Math.pow(2, hi * lum * lum * lum + sh * (1 - lum) * (1 - lum) * (1 - lum));
      }
      const fr = ((sr / 255 - 0.5) * con + 0.5) * 255 * exposure * tone;
      const fg = ((sg / 255 - 0.5) * con + 0.5) * 255 * exposure * tone;
      const fb = ((sb / 255 - 0.5) * con + 0.5) * 255 * exposure * tone;

      // 5: vignette
      const k = strength && strength * Math.fround(Math.max(0, Math.min(1, (columns[x] + row - 0.35) / 1.1)));
      if (brighten) {
        out[i] = fr + (255 - fr) * k;
        out[i + 1] = fg + (255 - fg) * k;
        out[i + 2] = fb + (255 - fb) * k;
      } else {
        out[i] = fr * (1 - k);
        out[i + 1] = fg * (1 - k);
        out[i + 2] = fb * (1 - k);
      }
    }
  }
  return out;
}

/** A fixed width keeps the glow's spread relative to the image. */
export function glowSize(w, h) {
  const width = Math.min(GLOW_SOURCE_WIDTH, w);
  return { width, height: Math.max(1, Math.round((h * width) / w)) };
}

/** Keep only the light above the threshold in the glow source (in place). */
export function applyGlowThreshold(data, threshold) {
  const from = threshold / 100;
  for (let i = 0; i < data.length; i += 4) {
    const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
    let t = (lum - from) / 0.2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const weight = t * t * (3 - 2 * t);
    data[i] *= weight;
    data[i + 1] *= weight;
    data[i + 2] *= weight;
  }
}
