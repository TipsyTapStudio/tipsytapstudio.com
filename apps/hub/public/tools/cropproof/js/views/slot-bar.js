// The three slot thumbnails: selection, badges and drag-to-reorder (spec §2).

import { T } from "../i18n.js";
import { SLOT_COUNT } from "../core/ticket.js";
import { isModified } from "../core/params.js";
import { swapSlots } from "../core/workflow.js";
import { state, histories, currentTicket, capsOf, updateTicket } from "../state.js";
import { cropThumbnail } from "../images.js";
import { commit } from "./editor.js";
import { $, element } from "./common.js";

/** Grade, ′ for a redline and the Conditional mark (spec §8.3). */
function paintBadge(badge, slot) {
  const mod = isModified(slot);
  const grade = slot?.grade;
  badge.hidden = !grade && !slot?.conditional && !mod;
  let text = grade ? T(`verdict.${grade}`) + (mod ? " ′" : "") : mod ? "′" : "";
  if (slot?.conditional) text = text ? text + T("badge.condSuffixMark") : T("badge.condMark");
  badge.textContent = text;
  badge.className = `slot-verdict-badge is-${grade ?? "cond"}`;
}

export function paintSlotBar(img) {
  const ticket = currentTicket();
  $("slotBar").classList.toggle("can-reorder", capsOf(ticket).manage);
  Array.from($("slotBar").children).forEach((button, i) => {
    const selected = i === state.slot;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
    button.setAttribute("aria-label", T("aria.slotPick", { n: i + 1 }));
    const box = button.querySelector(".slot-pick-thumb");
    const picture = box.querySelector("img");
    const label = box.querySelector("span");
    picture.alt = T("aria.slotThumb", { name: ticket.title, n: i + 1 });
    const slot = ticket.slots[i];
    box.classList.toggle("is-empty", !slot);
    label.textContent = slot ? "" : T("slot.empty");
    if (slot && img) {
      const thumb = cropThumbnail(ticket.image.blob, img, slot.params, state.settings.background);
      picture.src = thumb.url;
      box.style.aspectRatio = `${thumb.width} / ${thumb.height}`;
    } else {
      picture.removeAttribute("src");
      box.style.aspectRatio = "";
    }
    paintBadge(button.querySelector(".slot-verdict-badge"), slot);
  });
}

export function initSlotBar({ onSelect }) {
  let drag = null; // { from, x, y, moved }
  let swallowClick = false;
  const buttons = Array.from({ length: SLOT_COUNT }, (_, i) => {
    const button = element("button", "slot-pick");
    button.type = "button";
    button.dataset.index = String(i);
    const box = element("span", "slot-pick-thumb");
    box.append(element("img"), element("span"));
    const badge = element("span", "slot-verdict-badge");
    badge.hidden = true;
    button.append(box, badge);
    return button;
  });
  $("slotBar").replaceChildren(...buttons);

  const over = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest(".slot-pick");
  const clear = () => {
    buttons.forEach((b) => b.classList.remove("is-drag-source", "is-drop-target"));
    drag = null;
  };

  buttons.forEach((button, i) => {
    button.addEventListener("click", () => {
      if (swallowClick) {
        swallowClick = false;
        return;
      }
      commit();
      state.slot = i;
      onSelect();
    });
    button.addEventListener("pointerdown", (e) => {
      swallowClick = false;
      if (e.button !== 0 || !capsOf(currentTicket()).manage) return;
      try { button.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
      drag = { from: i, x: e.clientX, y: e.clientY, moved: false };
    });
    button.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.moved = true;
      const target = over(e);
      buttons.forEach((b) => b.classList.toggle("is-drop-target", b === target && b !== buttons[drag.from]));
      buttons[drag.from].classList.add("is-drag-source");
    });
    button.addEventListener("pointerup", (e) => {
      if (!drag) return;
      const { from, moved } = drag;
      const target = moved ? over(e) : null;
      clear();
      if (!moved) return;
      swallowClick = true;
      if (!target || Number(target.dataset.index) === from) return;
      const to = Number(target.dataset.index);
      commit();
      const ticket = currentTicket();
      histories.swap(ticket.id, from, to);
      if (state.slot === from) state.slot = to;
      else if (state.slot === to) state.slot = from;
      updateTicket(swapSlots(ticket, from, to));
    });
    button.addEventListener("pointercancel", clear);
  });
}
