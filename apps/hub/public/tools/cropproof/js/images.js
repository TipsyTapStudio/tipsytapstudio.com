// Source images: one object URL and one decoded element per stored blob.
// <img> applies the EXIF orientation, and so does drawing it onto a canvas.

import { drawCrop, frameHeight } from "./core/geometry.js";

const THUMB_WIDTH = 320;
const urls = new WeakMap();
const decodes = new WeakMap();
const thumbs = new WeakMap();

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

export function cropThumbnail(blob, img, params, background) {
  if (!thumbs.has(blob)) thumbs.set(blob, new Map());
  const cache = thumbs.get(blob);
  const key = JSON.stringify([params, background]);
  if (!cache.has(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = THUMB_WIDTH;
    canvas.height = frameHeight(THUMB_WIDTH, params.aspect);
    drawCrop(canvas.getContext("2d"), img, img.naturalWidth, img.naturalHeight, canvas.width, canvas.height, params, background);
    if (cache.size > 12) cache.clear();
    cache.set(key, { url: canvas.toDataURL("image/jpeg", 0.85), width: canvas.width, height: canvas.height });
  }
  return cache.get(key);
}
