// The preview, its tools and the adjustment controls (spec §8, §12, §16).

import { T } from "../i18n.js";
import { createSlot } from "../core/ticket.js";
import { ASPECTS, LIMITS, aspectRatio, clamp, deltaParts } from "../core/params.js";
import { drawCrop, overflowPct } from "../core/geometry.js";
import { drawCropMap } from "../core/crop-map.js";
import {
  state, histories, currentTicket, capsOf, isLocked, selectedParams, liveTicket, updateTicket,
} from "../state.js";
import { decoded, cropThumbnail } from "../images.js";
import { showImage } from "./dialogs.js";
import { exportImage, exportMap, enlargedMap } from "./output.js";
import { $, element } from "./common.js";

const NAVIGATOR_WIDTH = 880;
const KEYS = { zoom: "Zoom", rotate: "Rotate", x: "X", y: "Y" };
const DIGITS = { zoom: 2, rotate: 1, x: 2, y: 2 };
const STEP = { zoom: LIMITS.zoom.step, rotate: LIMITS.rotate.step, x: 0.01, y: 0.01 };

let pane = "image"; // "image" | "navigator"
let guide = false;
let image = null; // { blob, img }
let before = null; // the slot as it was at the start of an uncommitted change
let commitTimer = null;

const limit = (key, value) => (key === "zoom" || key === "rotate"
  ? clamp(value, LIMITS[key].min, LIMITS[key].max)
  : value);

/** A slot may be edited when the side may edit; only Production fills an empty one. */
function editable(ticket) {
  const caps = capsOf(ticket);
  return caps.edit && (!!ticket.slots[state.slot] || caps.manage);
}
const adjustable = (ticket) => editable(ticket) && !isLocked(ticket);

function withParams(ticket, params) {
  const slots = [...ticket.slots];
  const slot = slots[state.slot];
  slots[state.slot] = slot ? { ...slot, params } : createSlot(params);
  return { ...ticket, slots, lastAspect: params.aspect };
}

/** Apply a change in progress. `commit()` makes it one Undo step. */
function change(patch) {
  const ticket = currentTicket();
  const params = selectedParams(ticket);
  if (!before) {
    const { id, slots, lastAspect } = ticket;
    before = { id, slot: state.slot, params: { ...params }, saved: slots[state.slot], lastAspect };
  }
  const next = { ...params };
  for (const [key, value] of Object.entries(patch)) next[key] = limit(key, value);
  liveTicket(withParams(ticket, next));
  paintEditor();
}

export function commit() {
  clearTimeout(commitTimer);
  if (!before) return;
  const { id, slot, params } = before;
  before = null;
  const ticket = state.tickets.get(id);
  const now = ticket?.slots[slot];
  if (!now) return;
  histories.record(id, slot, params, now.params);
  updateTicket(ticket);
}

/** The browser took the touch over to scroll: nothing may have changed (§12.1). */
function revert() {
  clearTimeout(commitTimer);
  if (!before) return;
  const { id, slot, saved, lastAspect } = before;
  before = null;
  const ticket = state.tickets.get(id);
  if (!ticket) return;
  const slots = [...ticket.slots];
  slots[slot] = saved;
  updateTicket({ ...ticket, slots, lastAspect });
}

const commitSoon = () => {
  clearTimeout(commitTimer);
  commitTimer = setTimeout(commit, 450);
};

/** Flip, Reset, aspect: one change, committed at once. */
function apply(patch) {
  commit();
  change(patch);
  commit();
}

function undoRedo(direction) {
  commit();
  const ticket = currentTicket();
  if (!adjustable(ticket)) return;
  const params = histories.step(ticket.id, state.slot, direction);
  if (params) updateTicket(withParams(ticket, params));
}

const step = (key, direction) => {
  const ticket = currentTicket();
  if (!adjustable(ticket)) return;
  const value = selectedParams(ticket)[key] + direction * STEP[key];
  change({ [key]: Math.round(value * 1e6) / 1e6 });
};

/* ---------- painting ---------- */

const iconSize = (ratio) => {
  let width = 15 * ratio;
  let height = 15;
  if (width > 34) {
    width = 34;
    height = 34 / ratio;
  }
  return { width: `${Math.max(3, Math.round(width))}px`, height: `${Math.max(3, Math.round(height))}px` };
};

const lockIcon = (shackle) => `<svg class="ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="${shackle}"/></svg>`;

function paintTools(ticket, locked, caps) {
  $("editorCard").classList.toggle("is-locked", locked);
  $("editorCard").classList.toggle("is-map-off", !caps.map);

  const lock = $("lockBtn");
  lock.hidden = !caps.edit;
  const key = locked ? "Unlock" : "Lock";
  lock.innerHTML = lockIcon(locked ? "M8 11V7a4 4 0 0 1 8 0v4" : "M8 11V7a4 4 0 0 1 7.5-2");
  lock.append(T(`btn.${key.toLowerCase()}`));
  lock.setAttribute("aria-pressed", String(!locked));
  lock.setAttribute("aria-label", T(`lock.aria${key}`));
  lock.title = T(`lock.title${key}`);

  $("guideBtn").setAttribute("aria-pressed", String(guide && !locked));
  $("guideBtn").title = T("aria.guideTitle");
  $("guide").hidden = !guide || locked;
  const editNow = !locked && editable(ticket);
  $("undoBtn").disabled = !editNow || !histories.canUndo(ticket.id, state.slot);
  $("redoBtn").disabled = !editNow || !histories.canRedo(ticket.id, state.slot);

  document.querySelectorAll("#viewSeg .seg-btn").forEach((button) => {
    const on = button.dataset.view === pane;
    button.classList.toggle("is-selected", on);
    button.setAttribute("aria-pressed", String(on));
  });
  $("stage").hidden = pane !== "image";
  $("mapStage").hidden = pane !== "navigator";
  $("stageDownload").setAttribute("aria-label", T("btn.downloadImage", { slot: state.slot + 1, fmt: "JPEG / PNG / WebP" }));
  $("stageDownload").title = $("stageDownload").getAttribute("aria-label");

  const other = state.mode === "production" ? ticket.status === "proof" && "overlay.proofing"
    : ticket.status === "crop" && "overlay.production";
  $("blockOverlay").hidden = !other;
  $("blockLabel").textContent = other ? T(other) : "";
  $("cropActionRow").hidden = !(state.mode === "production" && ticket.status === "crop");
}

function paintControls(ticket, locked) {
  const params = selectedParams(ticket);
  const enabled = !locked && editable(ticket);
  for (const [key, name] of Object.entries(KEYS)) {
    const text = params[key].toFixed(DIGITS[key]);
    $(`val${name}`).textContent = text;
    const number = $(`num${name}`);
    if (document.activeElement !== number) number.value = text;
    $(`range${name}`).value = String(params[key]);
    number.disabled = $(`range${name}`).disabled = !enabled;
  }
  document.querySelectorAll(".step-btn").forEach((button) => { button.disabled = !enabled; });
  $("flipBtn").disabled = !enabled;
  $("flipBtn").setAttribute("aria-pressed", String(!!params.flip));
  const original = ticket.slots[state.slot]?.original;
  const differs = !!original && JSON.stringify(original) !== JSON.stringify(params);
  $("resetBtn").disabled = !enabled || !differs;
}

/**
 * ′ and the Δ summary of the selected slot (§8.3). Once a ticket has originals
 * the line keeps its height, so redlining never shifts the screen (§19).
 */
function paintDelta(ticket) {
  const line = $("deltaLine");
  const slot = ticket.slots[state.slot];
  const parts = deltaParts(slot?.params, slot?.original);
  line.hidden = ticket.status === "plan";
  line.textContent = parts.length ? `′ ${parts.join(", ")}` : "";
}

/** The aspect control lives in the Settings panel and works while locked. */
export function paintAspect(ticket) {
  const { aspect } = selectedParams(ticket);
  $("aspectCur").textContent = aspect;
  Object.assign($("aspectBox").style, iconSize(aspectRatio(aspect)));
  $("aspectBtn").disabled = !editable(ticket);
  if ($("aspectBtn").disabled) closeAspect();
  Array.from($("aspectList").children).forEach((row) => {
    row.setAttribute("aria-selected", String(row.dataset.value === aspect));
  });
}

function drawStage(ticket) {
  const img = image?.blob === ticket.image.blob ? image.img : null;
  const params = selectedParams(ticket);
  const ratio = aspectRatio(params.aspect);
  const area = $("stageArea");
  area.style.setProperty("--asp", ratio);
  $("stage").style.aspectRatio = String(ratio);
  const canvas = $("view");
  const width = area.clientWidth;
  const badge = $("overflowBadge");
  if (!width || !img) {
    canvas.width = canvas.height = 0;
    badge.hidden = true;
    return;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round((width / ratio) * dpr);
  drawCrop(canvas.getContext("2d"), img, img.naturalWidth, img.naturalHeight,
    canvas.width, canvas.height, params, state.settings.background);
  const pct = overflowPct(img.naturalWidth, img.naturalHeight, params);
  badge.hidden = pct < 0.05;
  badge.textContent = badge.hidden ? "" : T("overflow.badge", { pct: pct.toFixed(1) });

  if (pane === "navigator") {
    drawCropMap($("mapCanvas"), img, img.naturalWidth, img.naturalHeight, params, NAVIGATOR_WIDTH, null);
  }
}

function paintSelectedThumb(ticket) {
  const img = image?.blob === ticket.image.blob ? image.img : null;
  const slot = ticket.slots[state.slot];
  const box = $("slotBar").children[state.slot]?.querySelector(".slot-pick-thumb");
  if (!img || !slot || !box) return;
  const thumb = cropThumbnail(ticket.image.blob, img, slot.params, state.settings.background);
  box.classList.remove("is-empty");
  box.querySelector("img").src = thumb.url;
  box.style.aspectRatio = `${thumb.width} / ${thumb.height}`;
}

/** Everything the current values decide; cheap enough to run while dragging. */
export function paintEditor() {
  const ticket = currentTicket();
  if (state.view !== "item" || !ticket) return;
  const caps = capsOf(ticket);
  const locked = isLocked(ticket);
  paintTools(ticket, locked, caps);
  paintControls(ticket, locked);
  paintDelta(ticket);
  paintAspect(ticket);
  drawStage(ticket);
  if (before) paintSelectedThumb(ticket);
}

/** Decode the ticket's image if needed, then call back. */
export async function withImage(ticket, done) {
  const { blob } = ticket.image;
  let img = null;
  try {
    img = await decoded(blob);
  } catch {
    $("itemStatus").textContent = T("status.loadFailed");
  }
  // The user may have moved on while the image was decoding.
  if (state.view !== "item" || currentTicket()?.image.blob !== blob) return;
  image = img ? { blob, img } : null;
  done(img);
}

export function resetEditor() {
  commit();
  pane = "image";
  guide = false;
  closeAspect();
  $("itemStatus").textContent = "";
}

/* ---------- input wiring ---------- */

function wireSliders() {
  for (const [key, name] of Object.entries(KEYS)) {
    const range = $(`range${name}`);
    range.addEventListener("input", () => change({ [key]: Number(range.value) }));
    range.addEventListener("change", commit);
    range.addEventListener("pointerdown", commit); // this touch is its own step
    range.addEventListener("pointercancel", revert);
    // Left focused, a slider would take the arrow and Page keys meant for scrolling.
    range.addEventListener("pointerup", () => setTimeout(() => range.blur(), 0));

    const number = $(`num${name}`);
    const enter = () => {
      const value = parseFloat(number.value);
      const ticket = currentTicket();
      if (!ticket || !adjustable(ticket)) return;
      if (Number.isNaN(value) || number.value === selectedParams(ticket)[key].toFixed(DIGITS[key])) {
        number.value = selectedParams(ticket)[key].toFixed(DIGITS[key]);
        return;
      }
      apply({ [key]: value });
      number.value = selectedParams(currentTicket())[key].toFixed(DIGITS[key]);
    };
    number.addEventListener("change", enter);
    number.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        enter();
        number.blur();
      }
    });
    number.addEventListener("focus", () => number.select());
    // A focused number field would step with the wheel; let the page scroll instead.
    number.addEventListener("wheel", () => number.blur(), { passive: true });
  }
}

/** One press is one step; holding repeats and counts as one Undo step. */
function wireSteppers() {
  document.querySelectorAll(".step-btn").forEach((button) => {
    const { target, dir } = button.dataset;
    let hold = null;
    let repeat = null;
    let press = null; // { stepped } while a pointer is down
    let byPointer = false; // the click that follows a press is not another step
    const nudge = () => {
      if (press) press.stepped = true;
      step(target, Number(dir));
    };
    const stop = () => {
      clearTimeout(hold);
      clearInterval(repeat);
    };
    const finish = (tapped) => {
      if (!press) return;
      stop();
      if (tapped && !press.stepped) nudge();
      press = null;
      commit();
    };
    button.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      stop();
      commit();
      byPointer = true;
      press = { stepped: false };
      // A finger may be about to scroll the page, so a touch steps on release.
      if (e.pointerType !== "touch") nudge();
      hold = setTimeout(() => { repeat = setInterval(nudge, 70); }, 380);
    });
    button.addEventListener("pointerup", () => finish(true));
    button.addEventListener("pointerleave", () => finish(false));
    button.addEventListener("pointercancel", () => {
      stop();
      press = null;
      byPointer = false;
      revert();
    });
    button.addEventListener("click", () => {
      if (byPointer) {
        byPointer = false;
        return;
      }
      step(target, Number(dir)); // keyboard activation
      commit();
    });
    button.addEventListener("contextmenu", (e) => e.preventDefault());
  });
}

/** Drag moves, pinch zooms, twist rotates; [ ] nudge the angle. The wheel only scrolls. */
function wireGestures() {
  const canvas = $("view");
  const pointers = new Map();
  let drag = null;
  let pinch = null;

  const two = () => {
    const [a, b] = [...pointers.values()];
    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2,
    };
  };
  const active = () => {
    const ticket = currentTicket();
    return !!ticket && adjustable(ticket);
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (!active() || (e.pointerType === "mouse" && e.button !== 0)) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const params = selectedParams(currentTicket());
    // One finger drags in Production only; the unlocked review stage must scroll (§12.1).
    const oneFinger = e.pointerType === "mouse" || state.mode === "production";
    drag = pointers.size === 1 && oneFinger ? { x: e.clientX, y: e.clientY, params } : null;
    pinch = pointers.size === 2 ? { ...two(), params } : null;
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId) || !active()) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = canvas.getBoundingClientRect();
    if (pointers.size === 2 && pinch) {
      const now = two();
      const sign = pinch.params.flip ? -1 : 1;
      let turn = now.angle - pinch.angle;
      while (turn > 180) turn -= 360;
      while (turn < -180) turn += 360;
      change({
        zoom: pinch.distance > 0 ? pinch.params.zoom * (now.distance / pinch.distance) : pinch.params.zoom,
        rotate: pinch.params.rotate + sign * turn,
        x: pinch.params.x + sign * ((now.cx - pinch.cx) / rect.width),
        y: pinch.params.y + (now.cy - pinch.cy) / rect.height,
      });
    } else if (pointers.size === 1 && drag) {
      const sign = drag.params.flip ? -1 : 1;
      change({
        x: drag.params.x + sign * ((e.clientX - drag.x) / rect.width),
        y: drag.params.y + (e.clientY - drag.y) / rect.height,
      });
    }
  });

  const release = (e) => {
    if (!pointers.delete(e.pointerId)) return false;
    pinch = null;
    drag = null;
    return true;
  };
  canvas.addEventListener("pointerup", (e) => {
    if (release(e) && !pointers.size) commit();
  });
  canvas.addEventListener("pointercancel", (e) => {
    if (release(e)) revert();
  });
  // Two fingers on the stage belong to the image, not to the page.
  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length > 1 && active()) e.preventDefault();
  }, { passive: false });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "[" && e.key !== "]") return;
    if (state.view !== "item" || !active() || e.target.closest("input, textarea, select")) return;
    e.preventDefault();
    step("rotate", e.key === "[" ? -1 : 1);
    commitSoon();
  });
}

function closeAspect() {
  $("aspectList").hidden = true;
  $("aspectBtn").setAttribute("aria-expanded", "false");
}

function wireAspect() {
  for (const value of ASPECTS) {
    const row = element("button", "aspect-opt");
    row.type = "button";
    row.setAttribute("role", "option");
    row.dataset.value = value;
    const icon = element("span", "aspect-ico");
    icon.setAttribute("aria-hidden", "true");
    const box = element("span", "aspect-box");
    Object.assign(box.style, iconSize(aspectRatio(value)));
    icon.append(box);
    row.append(icon, element("span", "aspect-opt-label", value));
    row.addEventListener("click", () => {
      closeAspect();
      apply({ aspect: value });
    });
    $("aspectList").append(row);
  }
  $("aspectBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    if (!$("aspectList").hidden) return closeAspect();
    const rect = $("aspectBtn").getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    $("aspectMenu").classList.toggle("opens-up", below < 288 && rect.top > below);
    $("aspectList").hidden = false;
    $("aspectBtn").setAttribute("aria-expanded", "true");
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#aspectMenu")) closeAspect();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAspect();
  });
}

export function initEditor() {
  wireSliders();
  wireSteppers();
  wireGestures();
  wireAspect();

  $("flipBtn").addEventListener("click", () => apply({ flip: selectedParams(currentTicket()).flip ? 0 : 1 }));
  $("resetBtn").addEventListener("click", () => {
    const original = currentTicket().slots[state.slot]?.original;
    if (original) apply({ ...original });
  });
  $("undoBtn").addEventListener("click", () => undoRedo(-1));
  $("redoBtn").addEventListener("click", () => undoRedo(1));
  $("lockBtn").addEventListener("click", () => {
    const ticket = currentTicket();
    const locked = !isLocked(ticket);
    commit();
    state.locks.set(ticket.id, locked);
    if (locked) guide = false;
    else {
      const controls = $("controls");
      controls.classList.remove("expand-in");
      void controls.offsetWidth; // restart the animation
      controls.classList.add("expand-in");
    }
    paintEditor();
  });
  $("guideBtn").addEventListener("click", () => {
    guide = !guide;
    paintEditor();
  });
  document.querySelectorAll("#viewSeg .seg-btn").forEach((button) => {
    button.addEventListener("click", () => {
      pane = button.dataset.view;
      paintEditor();
    });
  });

  $("stageDownload").addEventListener("click", exportImage);
  $("cropImageBtn").addEventListener("click", exportImage);
  $("mapExportBtn").addEventListener("click", exportMap);
  $("mapCanvas").addEventListener("click", async () => {
    const map = await enlargedMap();
    if (map) showImage(map.src, T("nav.alt"), map.title);
  });

  let lastWidth = 0;
  new ResizeObserver(([entry]) => {
    const width = Math.round(entry.contentRect.width);
    if (width === lastWidth) return;
    lastWidth = width;
    paintEditor();
  }).observe($("stageArea"));
}
