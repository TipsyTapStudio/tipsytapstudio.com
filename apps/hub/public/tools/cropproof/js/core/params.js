// Crop parameters (spec §8.1). x / y are ratios of the frame width / height.

export const ASPECTS = ["16:9", "9:16", "4:3", "3:4", "1:1", "3:2", "2:3", "21:9"];
export const DEFAULT_ASPECT = "16:9";

export const LIMITS = {
  zoom: { min: 1, max: 4, step: 0.01 },
  rotate: { min: -45, max: 45, step: 0.1 },
  offsetSlider: { min: -0.5, max: 0.5, step: 0.01 },
};

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Width / height for an aspect label. Labels outside the menu (intake only) work too. */
export function aspectRatio(label) {
  const m = /^\s*(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)\s*$/.exec(String(label));
  if (m && +m[1] > 0 && +m[2] > 0) return +m[1] / +m[2];
  const n = Number(label);
  return Number.isFinite(n) && n > 0 ? n : 16 / 9;
}

/** The stored label for whatever an intake document carries. */
export function normalizeAspect(value) {
  if (value === null || value === undefined || value === "") return DEFAULT_ASPECT;
  const s = String(value).trim();
  if (ASPECTS.includes(s)) return s;
  const m = /^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)$/.exec(s);
  const n = m ? +m[1] / +m[2] : Number(s);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_ASPECT;
  return ASPECTS.find((a) => Math.abs(aspectRatio(a) - n) < 0.001) ?? s;
}

export function defaultParams(aspect = DEFAULT_ASPECT) {
  return { zoom: 1, rotate: 0, x: 0, y: 0, flip: 0, aspect };
}

const round = (v, digits) => {
  const r = Number(v.toFixed(digits));
  return r === 0 ? 0 : r; // never -0
};

/** The JSON form (spec §8.1 rounding, §11.1 key order). */
export function roundedParams(p) {
  return {
    zoom: round(p.zoom, 3),
    rotate: round(p.rotate, 2),
    x: round(p.x, 4),
    y: round(p.y, 4),
    flip: p.flip ? 1 : 0,
    aspect: p.aspect,
  };
}

const EPS = 1e-9;
const signed = (v, digits) => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(digits);

/** Differences above the thresholds of spec §8.3, in display order. */
export function deltaParts(current, original) {
  if (!current || !original) return [];
  const parts = [];
  const dz = current.zoom - original.zoom;
  const dr = current.rotate - original.rotate;
  const dx = current.x - original.x;
  const dy = current.y - original.y;
  if (Math.abs(dz) >= 0.02 - EPS) parts.push(`Δzoom ${signed(dz, 2)}`);
  if (Math.abs(dr) >= 0.5 - EPS) parts.push(`Δrot ${signed(dr, 1)}°`);
  if (Math.abs(dx) >= 0.01 - EPS) parts.push(`Δx ${signed(dx, 2)}`);
  if (Math.abs(dy) >= 0.01 - EPS) parts.push(`Δy ${signed(dy, 2)}`);
  if (!!current.flip !== !!original.flip) parts.push(`flip ${original.flip ? 1 : 0}→${current.flip ? 1 : 0}`);
  if (current.aspect !== original.aspect) parts.push(`aspect ${original.aspect}→${current.aspect}`);
  return parts;
}

export const isModified = (slot) => !!slot && deltaParts(slot.params, slot.original).length > 0;
