// Pieces shared by the queue and the item screen.

import { T } from "../i18n.js";
import { STATUSES } from "../core/ticket.js";

export const $ = (id) => document.getElementById(id);

export function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

/** The four stage pills (spec §15); the current stage is filled. */
export function paintSteps(container, status) {
  container.replaceChildren(...STATUSES.map((step) => {
    const el = element("span", "wf-step", T(`wf.short.${step}`));
    el.dataset.step = step;
    el.classList.toggle("is-current", step === status);
    return el;
  }));
  container.setAttribute("aria-label", T(`wf.${status}`));
}

function textColorOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? "#1c1d22" : "#ffffff";
}

/** The workspace Stage chip (spec §14): only shown when set. */
export function paintStageChip(chip, settings) {
  const text = settings.stageText.trim();
  chip.hidden = !text;
  chip.textContent = text;
  chip.style.background = settings.stageColor;
  chip.style.borderColor = settings.stageColor;
  chip.style.color = textColorOn(settings.stageColor);
}
