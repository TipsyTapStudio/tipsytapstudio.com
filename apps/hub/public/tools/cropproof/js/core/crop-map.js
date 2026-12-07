// The original image with the crop frame drawn on it (spec §10.3, §12.3).
// The original is never mirrored; a flipped crop is shown by a dashed frame.

import { cropQuad } from "./geometry.js";
import { aspectRatio } from "./params.js";

const RED = "#ff2d3c";

export function paramsLabel(p) {
  return `zoom ${p.zoom.toFixed(2)}x / rot ${p.rotate.toFixed(1)}deg / x ${p.x.toFixed(2)}`
    + ` / y ${p.y.toFixed(2)} / flip=${p.flip ? 1 : 0}`;
}

function path(ctx, points) {
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.closePath();
}

/**
 * Size `canvas` to `width` and draw the map.
 * @param label text for the strip along the bottom, or null for none
 */
export function drawCropMap(canvas, img, iw, ih, params, width, label) {
  const scale = width / iw;
  canvas.width = width;
  canvas.height = Math.round(ih * scale);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const frameWidth = 1000;
  const quad = cropQuad(iw, ih, frameWidth, frameWidth / aspectRatio(params.aspect), params)
    .map((p) => ({ x: p.x * scale, y: p.y * scale }));

  ctx.beginPath();
  ctx.rect(0, 0, canvas.width, canvas.height);
  path(ctx, quad);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fill("evenodd");

  ctx.beginPath();
  path(ctx, quad);
  ctx.fillStyle = "rgba(255,45,60,0.10)";
  ctx.fill();
  const line = Math.max(2, Math.round(canvas.width / 400));
  ctx.strokeStyle = RED;
  ctx.lineWidth = line;
  ctx.lineJoin = "round";
  ctx.setLineDash(params.flip ? [line * 3.2, line * 2.2] : []);
  ctx.stroke();
  ctx.setLineDash([]);

  if (label) {
    let size = Math.max(12, Math.round(canvas.width * 0.02));
    const pad = Math.round(size * 0.5);
    ctx.font = `700 ${size}px sans-serif`;
    const room = canvas.width - pad * 2;
    const measured = ctx.measureText(label).width;
    if (measured > room) {
      size = Math.max(8, Math.floor((size * room) / measured));
      ctx.font = `700 ${size}px sans-serif`;
    }
    const height = size + pad * 2;
    ctx.fillStyle = "rgba(10,10,14,0.78)";
    ctx.fillRect(0, canvas.height - height, canvas.width, height);
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.fillText(label, pad, canvas.height - height / 2);
  }
}
