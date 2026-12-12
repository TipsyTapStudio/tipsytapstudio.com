// Draws a graded picture onto a canvas (spec §5): steps 1–5 in engine.js, then
// the glow. The canvas calls match the reference prototype, so the same browser
// produces the same pixels.

import { gradePixels, glowSize, applyGlowThreshold } from "./core/engine.js";

// Reused: iOS limits how much canvas memory a page may hold.
let work = null;
let glow = null;

/** @param source { pixels: ImageData, translucent: boolean } */
export function renderGraded(canvas, source, recipe) {
  const { width: w, height: h, data } = source.pixels;
  work ??= document.createElement("canvas");
  work.width = w;
  work.height = h;
  work.getContext("2d").putImageData(new ImageData(gradePixels(data, w, h, recipe), w, h), 0, 0);

  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(work, 0, 0);
  if (recipe.glo <= 0) return;

  const size = glowSize(w, h);
  glow ??= document.createElement("canvas");
  glow.width = size.width;
  glow.height = size.height;
  const small = glow.getContext("2d");
  small.drawImage(work, 0, 0, size.width, size.height);
  if (recipe.gth > 0) {
    const light = small.getImageData(0, 0, size.width, size.height);
    applyGlowThreshold(light.data, recipe.gth);
    small.putImageData(light, 0, 0);
  }
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = recipe.glo / 100;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(glow, 0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;

  // The glow must not make transparent areas opaque (spec §9).
  if (source.translucent) {
    const result = ctx.getImageData(0, 0, w, h);
    for (let i = 3; i < data.length; i += 4) result.data[i] = data[i];
    ctx.putImageData(result, 0, 0);
  }
}
