// The one drawing transform (spec §8.2). Preview, thumbnails and exports all use it.

import { aspectRatio } from "./params.js";

export function rotatedBox(iw, ih, deg) {
  const r = (deg * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const s = Math.abs(Math.sin(r));
  return { w: iw * c + ih * s, h: iw * s + ih * c };
}

/** Where and how the image sits in a W×H frame. */
export function placement(iw, ih, W, H, p) {
  const box = rotatedBox(iw, ih, p.rotate);
  const scale = Math.max(W / box.w, H / box.h) * p.zoom;
  const fx = p.flip ? -1 : 1;
  return {
    fx,
    scale,
    cx: W / 2 + fx * p.x * W,
    cy: H / 2 + p.y * H,
    angle: (fx * p.rotate * Math.PI) / 180,
  };
}

export function drawCrop(ctx, img, iw, ih, W, H, p, background) {
  const t = placement(iw, ih, W, H, p);
  ctx.save();
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, W, H);
  ctx.translate(t.cx, t.cy);
  ctx.rotate(t.angle);
  ctx.scale(t.fx * t.scale, t.scale);
  ctx.drawImage(img, -iw / 2, -ih / 2);
  ctx.restore();
}

export const frameHeight = (width, aspect) => Math.round(width / aspectRatio(aspect));

/** The original image's corners in frame coordinates. */
export function imageQuad(iw, ih, W, H, p) {
  const t = placement(iw, ih, W, H, p);
  const cos = Math.cos(t.angle);
  const sin = Math.sin(t.angle);
  return [[0, 0], [iw, 0], [iw, ih], [0, ih]].map(([px, py]) => {
    const x = (px - iw / 2) * t.fx * t.scale;
    const y = (py - ih / 2) * t.scale;
    return { x: x * cos - y * sin + t.cx, y: x * sin + y * cos + t.cy };
  });
}

/** The frame's corners in original-image pixels (inverse of the transform). */
export function cropQuad(iw, ih, W, H, p) {
  const t = placement(iw, ih, W, H, p);
  const cos = Math.cos(-t.angle);
  const sin = Math.sin(-t.angle);
  return [[0, 0], [W, 0], [W, H], [0, H]].map(([px, py]) => {
    const dx = px - t.cx;
    const dy = py - t.cy;
    return {
      x: (dx * cos - dy * sin) / (t.fx * t.scale) + iw / 2,
      y: (dx * sin + dy * cos) / t.scale + ih / 2,
    };
  });
}

function polygonArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    a += poly[i].x * poly[j].y - poly[j].x * poly[i].y;
  }
  return Math.abs(a / 2);
}

function clipEdge(points, inside, intersect) {
  const out = [];
  points.forEach((cur, i) => {
    const prev = points[(i + points.length - 1) % points.length];
    if (inside(cur)) {
      if (!inside(prev)) out.push(intersect(prev, cur));
      out.push(cur);
    } else if (inside(prev)) {
      out.push(intersect(prev, cur));
    }
  });
  return out;
}

function clipToRect(poly, W, H) {
  const atX = (x) => (a, b) => ({ x, y: a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y) });
  const atY = (y) => (a, b) => ({ x: a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x), y });
  let out = clipEdge(poly, (p) => p.x >= 0, atX(0));
  out = clipEdge(out, (p) => p.x <= W, atX(W));
  out = clipEdge(out, (p) => p.y >= 0, atY(0));
  return clipEdge(out, (p) => p.y <= H, atY(H));
}

/** Share of the frame (percent) not covered by the original (spec §13). */
export function overflowPct(iw, ih, p) {
  const W = 1000;
  const H = W / aspectRatio(p.aspect);
  const covered = polygonArea(clipToRect(imageQuad(iw, ih, W, H, p), W, H));
  return Math.min(100, Math.max(0, (1 - covered / (W * H)) * 100));
}
