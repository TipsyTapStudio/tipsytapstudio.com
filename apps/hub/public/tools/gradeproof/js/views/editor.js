// The preview with Blink, its tools and the grading controls (spec §6, §7).

import { T } from "../i18n.js";
import { createSlot } from "../core/ticket.js";
import { PARAMS, BY_KEY, IDENTITY, clampParam, sameRecipe, deltaParts, readout, plainValue } from "../core/recipe.js";
import {
  state, histories, currentTicket, capsOf, isLocked, selectedRecipe, liveTicket, updateTicket,
} from "../state.js";
import { decoded, sourcePixels, gradedThumbnail } from "../images.js";
import { renderGraded } from "../render.js";
import { exportImage } from "./output.js";
import { paintBadge } from "./slot-bar.js";
import { $, element } from "./common.js";

const BLINK_MS = 600;

let image = null; // { blob, img }
let drawn = null; // what the stage canvas shows
let before = null; // the slot as it was at the start of an uncommitted change
let blink = null; // { timer, original } while Blink runs
let frame = 0;
const controls = {}; // key -> the elements of one parameter

/** A slot may be edited when the side may edit; only Production fills an empty one. */
function editable(ticket) {
  const caps = capsOf(ticket);
  return caps.edit && (!!ticket.slots[state.slot] || caps.manage);
}
const adjustable = (ticket) => editable(ticket) && !isLocked(ticket);

/** During Blink's original phase the screen shows the identity values. */
const showingOriginal = () => !!blink?.original;
const shownRecipe = (ticket) => (showingOriginal() ? IDENTITY : selectedRecipe(ticket));

function withRecipe(ticket, recipe) {
  const slots = [...ticket.slots];
  const slot = slots[state.slot];
  slots[state.slot] = slot ? { ...slot, recipe } : createSlot(recipe);
  return { ...ticket, slots };
}

/** Apply a change in progress. `commit()` makes it one Undo step. */
function change(key, value) {
  const ticket = currentTicket();
  const recipe = selectedRecipe(ticket);
  if (!before) before = { id: ticket.id, slot: state.slot, recipe: { ...recipe }, saved: ticket.slots[state.slot] };
  liveTicket(withRecipe(ticket, { ...recipe, [key]: clampParam(key, value) }));
  paintEditor();
}

export function commit() {
  if (!before) return;
  const { id, slot, recipe } = before;
  before = null;
  const ticket = state.tickets.get(id);
  const now = ticket?.slots[slot];
  if (!now) return;
  histories.record(id, slot, recipe, now.recipe);
  updateTicket(ticket);
}

/** The browser took the touch over to scroll: nothing may have changed. */
function revert() {
  if (!before) return;
  const { id, slot, saved } = before;
  before = null;
  const ticket = state.tickets.get(id);
  if (!ticket) return;
  const slots = [...ticket.slots];
  slots[slot] = saved;
  updateTicket({ ...ticket, slots });
}

/** Several keys at once (Reset): one change, committed at once. */
function replaceRecipe(recipe) {
  commit();
  const ticket = currentTicket();
  const previous = selectedRecipe(ticket);
  histories.record(ticket.id, state.slot, previous, recipe);
  updateTicket(withRecipe(ticket, { ...recipe }));
}

function undoRedo(direction) {
  stopBlink();
  commit();
  const ticket = currentTicket();
  if (!adjustable(ticket)) return;
  const recipe = histories.step(ticket.id, state.slot, direction);
  if (recipe) updateTicket(withRecipe(ticket, recipe));
}

function step(key, direction) {
  const ticket = currentTicket();
  if (!adjustable(ticket)) return;
  const value = selectedRecipe(ticket)[key] + direction * BY_KEY[key].step;
  change(key, Math.round(value * 1e6) / 1e6);
}

/* ---------- Blink ---------- */

export function stopBlink({ repaint = true } = {}) {
  if (!blink) return;
  clearInterval(blink.timer);
  blink = null;
  if (repaint) paintEditor();
}

function toggleBlink() {
  if (blink) return stopBlink();
  commit();
  blink = {
    original: false,
    timer: setInterval(() => {
      blink.original = !blink.original;
      paintEditor();
    }, BLINK_MS),
  };
  paintEditor();
}

/* ---------- painting ---------- */

const lockIcon = (shackle) => `<svg class="ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="${shackle}"/></svg>`;

function paintTools(ticket, locked, caps) {
  $("editorCard").classList.toggle("is-locked", locked);

  const lock = $("lockBtn");
  lock.hidden = !caps.edit;
  const key = locked ? "Unlock" : "Lock";
  lock.innerHTML = lockIcon(locked ? "M8 11V7a4 4 0 0 1 8 0v4" : "M8 11V7a4 4 0 0 1 7.5-2");
  lock.append(T(`btn.${key.toLowerCase()}`));
  lock.setAttribute("aria-pressed", String(!locked));
  lock.setAttribute("aria-label", T(`lock.aria${key}`));
  lock.title = T(`lock.title${key}`);

  const editNow = !locked && editable(ticket);
  $("undoBtn").disabled = !editNow || !histories.canUndo(ticket.id, state.slot);
  $("redoBtn").disabled = !editNow || !histories.canRedo(ticket.id, state.slot);

  for (const [id, on] of [["imageSegBtn", !blink], ["blinkSegBtn", !!blink]]) {
    $(id).classList.toggle("is-selected", on);
    $(id).setAttribute("aria-pressed", String(on));
  }
  $("stageDownload").setAttribute("aria-label", T("btn.downloadImage", { slot: state.slot + 1, fmt: "JPEG / PNG / WebP" }));
  $("stageDownload").title = $("stageDownload").getAttribute("aria-label");

  const other = state.mode === "production" ? ticket.status === "proof" && "overlay.proofing"
    : ticket.status === "output" && "overlay.production";
  $("blockOverlay").hidden = !other;
  $("blockLabel").textContent = other ? T(other) : "";
  $("outputActionRow").hidden = !(state.mode === "production" && ticket.status === "output");
}

function paintControls(ticket, locked) {
  const recipe = shownRecipe(ticket);
  const enabled = !locked && editable(ticket);
  for (const { key, step: size, identity } of PARAMS) {
    const c = controls[key];
    const name = T(`param.${key}`);
    c.label.textContent = name;
    c.display.textContent = readout(key, recipe[key]);
    if (document.activeElement !== c.number) c.number.value = plainValue(key, recipe[key]);
    c.range.value = String(recipe[key]);
    c.root.classList.toggle("is-identity", recipe[key] === identity);
    c.range.disabled = c.number.disabled = c.dec.disabled = c.inc.disabled = !enabled;
    c.range.setAttribute("aria-label", name);
    c.number.setAttribute("aria-label", T("aria.paramValue", { name }));
    c.dec.setAttribute("aria-label", T("aria.paramDec", { name, step: size }));
    c.inc.setAttribute("aria-label", T("aria.paramInc", { name, step: size }));
  }
  $("basicsTitle").textContent = T("fold.basics");
  $("extrasTitle").textContent = T("fold.extras");
  const slot = ticket.slots[state.slot];
  $("resetBtn").textContent = T("btn.resetOriginal");
  $("resetBtn").disabled = !enabled || !slot?.original || sameRecipe(slot.original, slot.recipe);
}

/**
 * ′ and the Δ summary of the selected slot (spec §8). Once a ticket has
 * originals the line keeps its height, so redlining never shifts the screen.
 */
function paintDelta(ticket) {
  const line = $("deltaLine");
  const slot = ticket.slots[state.slot];
  const parts = deltaParts(slot?.recipe, slot?.original);
  line.hidden = ticket.status === "plan";
  line.textContent = parts.length ? `′ ${parts.join(", ")}` : "";
}

function drawStage() {
  frame = 0;
  const ticket = currentTicket();
  if (state.view !== "item" || !ticket) return;
  const { blob, width, height } = ticket.image;
  const area = $("stageArea");
  area.style.setProperty("--asp", width / height);
  $("stage").style.aspectRatio = `${width} / ${height}`;

  const canvas = $("view");
  const img = image?.blob === blob ? image.img : null;
  if (!img) {
    canvas.width = canvas.height = 0;
    drawn = null;
    return;
  }
  const original = showingOriginal();
  const key = original ? "original" : JSON.stringify(selectedRecipe(ticket));
  if (drawn?.blob === blob && drawn.key === key) return; // grading is not free
  try {
    const source = sourcePixels(blob, img);
    if (original) {
      canvas.width = source.pixels.width;
      canvas.height = source.pixels.height;
      canvas.getContext("2d").putImageData(source.pixels, 0, 0);
    } else {
      renderGraded(canvas, source, selectedRecipe(ticket));
    }
    drawn = { blob, key };
  } catch (error) {
    console.error("GradeProof: preview failed", error);
    drawn = null;
    $("itemStatus").textContent = T("status.renderFailed");
  }
}

function paintSelectedThumb(ticket) {
  const img = image?.blob === ticket.image.blob ? image.img : null;
  const slot = ticket.slots[state.slot];
  const button = $("slotBar").children[state.slot];
  if (!img || !slot || !button) return;
  const box = button.querySelector(".slot-pick-thumb");
  const thumb = gradedThumbnail(ticket.image.blob, img, slot.recipe);
  box.classList.remove("is-empty");
  box.querySelector("img").src = thumb.url;
  box.querySelector("span").textContent = "";
  box.style.aspectRatio = `${thumb.width} / ${thumb.height}`;
  paintBadge(button.querySelector(".slot-verdict-badge"), slot);
}

/** While a value is being dragged, render once per frame. */
function renderChange() {
  const ticket = currentTicket();
  if (!ticket) return;
  drawStage();
  if (before) paintSelectedThumb(ticket);
}

export function paintEditor() {
  const ticket = currentTicket();
  if (state.view !== "item" || !ticket) return;
  const caps = capsOf(ticket);
  const locked = isLocked(ticket);
  paintTools(ticket, locked, caps);
  paintControls(ticket, locked);
  paintDelta(ticket);
  if (!before) drawStage();
  else if (!frame) {
    frame = requestAnimationFrame(() => {
      frame = 0;
      renderChange();
    });
  }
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

/** Opening a ticket: Basics open, Extras closed (spec §6). */
export function resetEditor() {
  commit();
  stopBlink({ repaint: false });
  $("basicsFold").open = true;
  $("extrasFold").open = false;
  $("itemStatus").textContent = "";
}

/* ---------- building the controls ---------- */

function button(className, text) {
  const el = element("button", className, text);
  el.type = "button";
  return el;
}

function buildControl({ key, unit, min, max, step: size }) {
  const root = element("div", "ctl");
  const head = element("div", "ctl-head");
  const label = element("span");
  const wrap = element("span", "num-wrap");
  const display = element("span", "num-display");
  const number = element("input");
  Object.assign(number, { type: "number", min, max, step: size, inputMode: "decimal" });
  wrap.append(display, number);
  if (unit) wrap.append(element("span", "num-unit", unit));
  head.append(label, wrap);

  const row = element("div", "slider-row");
  const dec = button("step-btn step-dec", "−");
  const range = element("input");
  Object.assign(range, { type: "range", min, max, step: size });
  const inc = button("step-btn step-inc", "+");
  row.append(dec, range, inc);
  root.append(head, row);
  controls[key] = { root, label, display, number, range, dec, inc };
  return root;
}

function buildFold(name, open) {
  const fold = element("details", "gp-fold");
  fold.id = `${name}Fold`;
  fold.open = open;
  const summary = element("summary");
  summary.id = `${name}Title`;
  const grid = element("div", "gp-grid");
  grid.append(...PARAMS.filter((p) => p.fold === name).map(buildControl));
  fold.append(summary, grid);
  return fold;
}

function buildControls() {
  const row = element("div", "ctl flip-ctl gp-reset-row");
  const pair = element("div", "flip-reset-pair");
  const reset = button("btn origResetBtn");
  reset.id = "resetBtn";
  pair.append(element("span"), reset);
  row.append(pair);
  $("controls").replaceChildren(buildFold("basics", true), buildFold("extras", false), row);
}

/* ---------- input wiring ---------- */

function wireSlider(key) {
  const { range, number } = controls[key];
  // Stop Blink before the browser moves the thumb, so the move starts from the recipe.
  range.addEventListener("keydown", () => stopBlink());
  range.addEventListener("pointerdown", () => {
    stopBlink();
    commit(); // this touch is its own step
  });
  range.addEventListener("input", () => {
    const value = Number(range.value);
    stopBlink();
    change(key, value);
  });
  range.addEventListener("change", commit);
  range.addEventListener("pointercancel", revert);
  // Left focused, a slider would take the arrow and Page keys meant for scrolling.
  range.addEventListener("pointerup", () => setTimeout(() => range.blur(), 0));

  const enter = () => {
    const value = parseFloat(number.value);
    stopBlink();
    const ticket = currentTicket();
    if (!ticket || !adjustable(ticket)) return;
    const shown = plainValue(key, selectedRecipe(ticket)[key]);
    if (!Number.isNaN(value) && number.value !== shown) {
      commit();
      change(key, value);
      commit();
    }
    number.value = plainValue(key, selectedRecipe(currentTicket())[key]);
  };
  number.addEventListener("change", enter);
  number.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      enter();
      number.blur();
    }
  });
  number.addEventListener("focus", () => {
    stopBlink();
    number.select();
  });
  // A focused number field would step with the wheel; let the page scroll instead.
  number.addEventListener("wheel", () => number.blur(), { passive: true });
}

/** One press is one step; holding repeats and counts as one Undo step. */
function wireStepper(el, key, direction) {
  let hold = null;
  let repeat = null;
  let press = null; // { stepped } while a pointer is down
  let byPointer = false; // the click that follows a press is not another step
  const nudge = () => {
    if (press) press.stepped = true;
    step(key, direction);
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
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    stop();
    stopBlink();
    commit();
    byPointer = true;
    press = { stepped: false };
    // A finger may be about to scroll the page, so a touch steps on release.
    if (e.pointerType !== "touch") nudge();
    hold = setTimeout(() => { repeat = setInterval(nudge, 70); }, 380);
  });
  el.addEventListener("pointerup", () => finish(true));
  el.addEventListener("pointerleave", () => finish(false));
  el.addEventListener("pointercancel", () => {
    stop();
    press = null;
    byPointer = false;
    revert();
  });
  el.addEventListener("click", () => {
    if (byPointer) {
      byPointer = false;
      return;
    }
    stopBlink();
    step(key, direction); // keyboard activation
    commit();
  });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
}

export function initEditor() {
  buildControls();
  for (const { key } of PARAMS) {
    wireSlider(key);
    wireStepper(controls[key].dec, key, -1);
    wireStepper(controls[key].inc, key, 1);
  }

  $("resetBtn").addEventListener("click", () => {
    stopBlink();
    const original = currentTicket().slots[state.slot]?.original;
    if (original) replaceRecipe(original);
  });
  $("undoBtn").addEventListener("click", () => undoRedo(-1));
  $("redoBtn").addEventListener("click", () => undoRedo(1));
  $("lockBtn").addEventListener("click", () => {
    const ticket = currentTicket();
    const locked = !isLocked(ticket);
    commit();
    state.locks.set(ticket.id, locked);
    if (!locked) {
      const box = $("controls");
      box.classList.remove("expand-in");
      void box.offsetWidth; // restart the animation
      box.classList.add("expand-in");
    }
    paintEditor();
  });
  $("imageSegBtn").addEventListener("click", () => stopBlink());
  $("blinkSegBtn").addEventListener("click", toggleBlink);

  $("stageDownload").addEventListener("click", exportImage);
  $("outputImageBtn").addEventListener("click", exportImage);
}
