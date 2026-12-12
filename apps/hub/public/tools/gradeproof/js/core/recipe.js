// The grading parameters (spec §5). This table is the only place their ranges,
// units and order are written down.

const param = (key, fold, unit, min, max, step, identity, digits) => (
  Object.freeze({ key, fold, unit, min, max, step, identity, digits })
);

/** In display order: Basics, then Extras. Δ lines and JSON use the same order. */
export const PARAMS = Object.freeze([
  param("temp", "basics", "K", 4500, 8500, 50, 6500, 0),
  param("sat", "basics", "×", 0, 2, 0.01, 1, 2),
  param("bri", "basics", "EV", -1, 1, 0.01, 0, 2),
  param("con", "basics", "×", 0, 2, 0.01, 1, 2),
  param("tin", "extras", "", -50, 50, 1, 0, 0),
  param("vib", "extras", "×", 0, 2, 0.01, 1, 2),
  param("hi", "extras", "EV", -1, 1, 0.01, 0, 2),
  param("sh", "extras", "EV", -1, 1, 0.01, 0, 2),
  param("glo", "extras", "%", 0, 100, 1, 0, 0),
  param("gth", "extras", "%", 0, 100, 1, 0, 0),
  param("vig", "extras", "%", -100, 100, 1, 0, 0),
]);

export const KEYS = PARAMS.map((p) => p.key);
export const BY_KEY = Object.freeze(Object.fromEntries(PARAMS.map((p) => [p.key, p])));

/** The original image, unchanged. */
export const IDENTITY = Object.freeze(Object.fromEntries(PARAMS.map((p) => [p.key, p.identity])));

export const clampParam = (key, value) => Math.min(BY_KEY[key].max, Math.max(BY_KEY[key].min, value));

/** All 11 keys: missing ones are identity, the rest stay inside their ranges. */
export function completeRecipe(partial = {}) {
  return Object.fromEntries(PARAMS.map(({ key, identity }) => (
    [key, clampParam(key, Number(partial[key] ?? identity))]
  )));
}

export const sameRecipe = (a, b) => KEYS.every((k) => a[k] === b[k]);

/** Drops floating point noise only; values given at intake keep their digits. */
const tidy = (v) => {
  const r = Number(v.toFixed(4));
  return r === 0 ? 0 : r; // never -0
};

/** The JSON form. */
export const roundedRecipe = (r) => Object.fromEntries(KEYS.map((k) => [k, tidy(r[k])]));

/** The number as typed into a field. */
export function plainValue(key, value) {
  const { digits } = BY_KEY[key];
  return digits ? value.toFixed(digits) : String(tidy(value));
}

/** The readout next to a slider (the unit is shown separately). */
export function readout(key, value) {
  const text = plainValue(key, value);
  return BY_KEY[key].unit === "EV" && value > 0 ? `+${text}` : text;
}

const EPS = 1e-9;

/**
 * Changes beyond half a step, in display order (spec §8). Exactly half a step
 * is unchanged; EPS keeps floating point noise from deciding the boundary.
 */
export function deltaParts(current, original) {
  if (!current || !original) return [];
  return PARAMS.flatMap(({ key, unit, step }) => {
    const d = current[key] - original[key];
    if (Math.abs(d) <= step / 2 + EPS) return [];
    const sign = d < 0 ? "−" : "+";
    return [`Δ${key} ${sign}${plainValue(key, Math.abs(d))}${unit ? ` ${unit}` : ""}`];
  });
}

export const isModified = (slot) => !!slot && deltaParts(slot.recipe, slot.original).length > 0;
