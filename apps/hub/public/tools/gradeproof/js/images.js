// Source images: one object URL and one decoded element per stored blob.
// <img> applies the EXIF orientation, and so does drawing it onto a canvas.

import { renderGraded } from "./render.js";

const THUMB_WIDTH = 320;
const urls = new WeakMap();
const decodes = new WeakMap();
const smalls = new WeakMap();
const thumbs = new WeakMap();
let full = null; // { blob, source }: only the last one, it is large

export function sourceURL(blob) {
  if (!urls.has(blob)) urls.set(blob, URL.createObjectURL(blob));
  return urls.get(blob);
}

/** Resolves to a loaded <img>; rejects when the browser cannot decode the blob. */
export function decoded(blob) {
  if (!decodes.has(blob)) {
    decodes.set(blob, new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => (img.naturalWidth && img.naturalHeight ? resolve(img) : reject(new Error("no size")));
      img.onerror = () => reject(new Error("decode failed"));
      img.src = sourceURL(blob);
    }));
  }
  return decodes.get(blob);
}

function read(img, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  canvas.width = canvas.height = 0; // release the memory now
  let translucent = false;
  for (let i = 3; i < pixels.data.length && !translucent; i += 4) translucent = pixels.data[i] !== 255;
  return { pixels, translucent };
}

/** The image's pixels at its own resolution; grading starts from these. */
export function sourcePixels(blob, img) {
  if (full?.blob !== blob) {
    full = null;
    full = { blob, source: read(img, img.naturalWidth, img.naturalHeight) };
  }
  return full.source;
}

export function gradedThumbnail(blob, img, recipe) {
  if (!thumbs.has(blob)) thumbs.set(blob, new Map());
  const cache = thumbs.get(blob);
  const key = JSON.stringify(recipe);
  if (!cache.has(key)) {
    if (!smalls.has(blob)) {
      const height = Math.max(2, Math.round((THUMB_WIDTH * img.naturalHeight) / img.naturalWidth));
      smalls.set(blob, read(img, THUMB_WIDTH, height));
    }
    const small = smalls.get(blob);
    const canvas = document.createElement("canvas");
    renderGraded(canvas, small, recipe);
    if (cache.size > 12) cache.clear();
    cache.set(key, {
      url: canvas.toDataURL(small.translucent ? "image/png" : "image/jpeg", 0.85),
      width: canvas.width,
      height: canvas.height,
    });
  }
  return cache.get(key);
}
